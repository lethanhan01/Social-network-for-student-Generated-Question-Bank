import axios from 'axios'
import api, { requestData, type GlobalResponse } from './api'
import type {
  LectureUploadStartRequest,
  LectureUploadStatus,
  LectureUploadPartUrl,
  MediaItem,
} from '@/types/utility.types'

const DEFAULT_PART_SIZE_BYTES = 16 * 1024 * 1024

export interface LectureVideoUploadProgress {
  uploadId: string
  uploadedParts: number
  totalParts: number
  uploadedBytes: number
  totalBytes: number
}

export interface UploadLectureVideoOptions {
  uploadId?: string
  signal?: AbortSignal
  onProgress?: (progress: LectureVideoUploadProgress) => void
}

export const lectureUploadService = {
  async getUploadStatus(
    uploadId: string,
    options?: { signal?: AbortSignal }
  ): Promise<LectureUploadStatus> {
    return requestData<LectureUploadStatus>(
      api.get<GlobalResponse<LectureUploadStatus>>(`/lecturer/medias/lecture-uploads/${uploadId}`, {
        signal: options?.signal,
      })
    )
  },

  async startOrResumeUpload(
    uploadId: string,
    payload: LectureUploadStartRequest,
    options?: { signal?: AbortSignal }
  ): Promise<LectureUploadStatus> {
    return requestData<LectureUploadStatus>(
      api.put<GlobalResponse<LectureUploadStatus>>(
        `/lecturer/medias/lecture-uploads/${uploadId}`,
        payload,
        { signal: options?.signal }
      )
    )
  },

  async cancelUpload(uploadId: string): Promise<void> {
    await api.delete(`/lecturer/medias/lecture-uploads/${uploadId}`)
  },

  async getPartUploadUrl(
    uploadId: string,
    partNumber: number,
    options?: { signal?: AbortSignal }
  ): Promise<LectureUploadPartUrl> {
    return requestData<LectureUploadPartUrl>(
      api.post<GlobalResponse<LectureUploadPartUrl>>(
        `/lecturer/medias/lecture-uploads/${uploadId}/parts/${partNumber}`,
        null,
        { signal: options?.signal }
      )
    )
  },

  async completeUpload(
    uploadId: string,
    options?: { signal?: AbortSignal }
  ): Promise<MediaItem> {
    return requestData<MediaItem>(
      api.post<GlobalResponse<MediaItem>>(
        `/lecturer/medias/lecture-uploads/${uploadId}/complete`,
        null,
        { signal: options?.signal }
      )
    )
  },

  // Presigned R2 PUT URLs must not receive SQB Bearer auth headers.
  async uploadPartBinary(
    uploadUrl: string,
    chunk: Blob,
    options?: { signal?: AbortSignal; onUploadProgress?: (loadedBytes: number) => void }
  ): Promise<void> {
    await axios.put(uploadUrl, chunk, {
      signal: options?.signal,
      onUploadProgress: (event) => {
        if (options?.onUploadProgress && typeof event.loaded === 'number') {
          options.onUploadProgress(event.loaded)
        }
      },
    })
  },

  async uploadLectureVideo(
    file: File,
    options?: UploadLectureVideoOptions
  ): Promise<MediaItem> {
    const uploadId = options?.uploadId ?? crypto.randomUUID()
    const status = await this.startOrResumeUpload(
      uploadId,
      {
        file_name: file.name,
        content_type: file.type || 'video/mp4',
        file_size: file.size,
      },
      { signal: options?.signal }
    )

    if (status.media) {
      return status.media
    }

    const partSize = status.part_size && status.part_size > 0 ? status.part_size : DEFAULT_PART_SIZE_BYTES
    const totalParts = Math.max(1, Math.ceil(file.size / partSize))
    const uploadedSet = new Set(status.uploaded_parts ?? [])

    let completedBytes = 0
    for (const partNo of uploadedSet) {
      const start = (partNo - 1) * partSize
      const end = Math.min(file.size, start + partSize)
      if (end > start) completedBytes += end - start
    }

    const pendingParts: number[] = []
    for (let partNumber = 1; partNumber <= totalParts; partNumber++) {
      if (!uploadedSet.has(partNumber)) pendingParts.push(partNumber)
    }

    const PART_UPLOAD_CONCURRENCY = 3
    const inFlightBytes = new Map<number, number>()
    let maxReportedBytes = completedBytes
    let nextIndex = 0

    const emitProgress = () => {
      let activeBytes = 0
      inFlightBytes.forEach((bytes) => {
        activeBytes += bytes
      })
      const currentBytes = Math.min(file.size, completedBytes + activeBytes)
      if (currentBytes > maxReportedBytes) maxReportedBytes = currentBytes
      options?.onProgress?.({
        uploadId,
        uploadedParts: uploadedSet.size,
        totalParts,
        uploadedBytes: maxReportedBytes,
        totalBytes: file.size,
      })
    }

    const worker = async () => {
      while (nextIndex < pendingParts.length) {
        if (options?.signal?.aborted) {
          throw new DOMException('Upload aborted', 'AbortError')
        }
        const partNumber = pendingParts[nextIndex++]
        const start = (partNumber - 1) * partSize
        const end = Math.min(file.size, start + partSize)
        const chunk = file.slice(start, end)
        const { upload_url } = await this.getPartUploadUrl(uploadId, partNumber, {
          signal: options?.signal,
        })

        if (!upload_url) {
          throw new Error(`Missing presigned upload URL for part ${partNumber}`)
        }

        await this.uploadPartBinary(upload_url, chunk, {
          signal: options?.signal,
          onUploadProgress: (loadedBytes) => {
            inFlightBytes.set(partNumber, Math.min(chunk.size, loadedBytes))
            emitProgress()
          },
        })

        inFlightBytes.delete(partNumber)
        uploadedSet.add(partNumber)
        completedBytes += chunk.size
        emitProgress()
      }
    }

    const workerCount = Math.min(PART_UPLOAD_CONCURRENCY, pendingParts.length)
    await Promise.all(Array.from({ length: workerCount }, () => worker()))

    return this.completeUpload(uploadId, { signal: options?.signal })
  },
}
