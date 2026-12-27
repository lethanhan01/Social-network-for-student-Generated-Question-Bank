import { describe, it, expect, vi, beforeEach } from 'vitest'
import axios from 'axios'
import api from './api'
import { lectureUploadService } from './lecture-upload.service'

vi.mock('./api', async () => {
  const actual = await vi.importActual<typeof import('./api')>('./api')
  return {
    ...actual,
    default: {
      get: vi.fn(),
      put: vi.fn(),
      post: vi.fn(),
      delete: vi.fn(),
    },
  }
})

describe('lectureUploadService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('resumes multipart upload by skipping already uploaded parts and completing', async () => {
    const putSpy = vi.spyOn(axios, 'put').mockResolvedValue({ status: 200 })

    vi.mocked(api.put).mockResolvedValueOnce({
      data: {
        code: '1000',
        message: 'ok',
        data: {
          id: 'upload-1',
          part_size: 4,
          uploaded_parts: [1],
        },
      },
    })

    vi.mocked(api.post)
      .mockResolvedValueOnce({
        data: { code: '1000', message: 'ok', data: { upload_url: 'https://r2.test/part-2' } },
      })
      .mockResolvedValueOnce({
        data: { code: '1000', message: 'ok', data: { upload_url: 'https://r2.test/part-3' } },
      })
      .mockResolvedValueOnce({
        data: {
          code: '1000',
          message: 'ok',
          data: { media_id: 77, url: 'https://cdn.test/video.mp4' },
        },
      })

    const file = new File(['0123456789'], 'lecture.mp4', { type: 'video/mp4' })
    const progressCalls: number[] = []

    const media = await lectureUploadService.uploadLectureVideo(file, {
      uploadId: 'upload-1',
      onProgress: (p) => progressCalls.push(p.uploadedParts),
    })

    expect(api.put).toHaveBeenCalledWith(
      '/lecturer/medias/lecture-uploads/upload-1',
      { file_name: 'lecture.mp4', content_type: 'video/mp4', file_size: 10 },
      { signal: undefined }
    )
    expect(api.post).toHaveBeenNthCalledWith(
      1,
      '/lecturer/medias/lecture-uploads/upload-1/parts/2',
      null,
      { signal: undefined }
    )
    expect(api.post).toHaveBeenNthCalledWith(
      2,
      '/lecturer/medias/lecture-uploads/upload-1/parts/3',
      null,
      { signal: undefined }
    )
    expect(putSpy).toHaveBeenCalledTimes(2)
    expect(putSpy.mock.calls[0][0]).toBe('https://r2.test/part-2')
    expect(putSpy.mock.calls[1][0]).toBe('https://r2.test/part-3')
    expect(api.post).toHaveBeenNthCalledWith(
      3,
      '/lecturer/medias/lecture-uploads/upload-1/complete',
      null,
      { signal: undefined }
    )
    expect(media).toEqual({ media_id: 77, url: 'https://cdn.test/video.mp4' })
    expect(progressCalls).toEqual([2, 3])
  })

  it('returns media immediately when upload session is already completed', async () => {
    vi.mocked(api.put).mockResolvedValueOnce({
      data: {
        code: '1000',
        message: 'ok',
        data: {
          id: 'upload-done',
          part_size: 1024,
          uploaded_parts: [1],
          media: { media_id: 99, url: 'https://cdn.test/done.mp4' },
        },
      },
    })

    const file = new File(['abc'], 'done.mp4', { type: 'video/mp4' })
    const media = await lectureUploadService.uploadLectureVideo(file, { uploadId: 'upload-done' })

    expect(media).toEqual({ media_id: 99, url: 'https://cdn.test/done.mp4' })
    expect(api.post).not.toHaveBeenCalled()
  })

  it('uploads parts concurrently with bounded concurrency <= 3 and monotonic progress bytes', async () => {
    let active = 0
    let maxActive = 0

    vi.spyOn(axios, 'put').mockImplementation(async (_url, data, config) => {
      active += 1
      maxActive = Math.max(maxActive, active)
      await new Promise((r) => setTimeout(r, 15))
      const size = (data as Blob).size
      config?.onUploadProgress?.({ loaded: size, total: size } as never)
      active -= 1
      return { status: 200 }
    })

    vi.mocked(api.put).mockResolvedValueOnce({
      data: {
        code: '1000',
        message: 'ok',
        data: { id: 'upload-par', part_size: 2, uploaded_parts: [] },
      },
    })

    vi.mocked(api.post).mockImplementation(async (url) => {
      if (url.endsWith('/complete')) {
        return {
          data: {
            code: '1000',
            message: 'ok',
            data: { media_id: 88, url: 'https://cdn.test/par.mp4' },
          },
        }
      }
      return {
        data: { code: '1000', message: 'ok', data: { upload_url: `https://r2.test${url}` } },
      }
    })

    const file = new File(['0123456789'], 'parallel.mp4', { type: 'video/mp4' })
    const reportedBytes: number[] = []
    const media = await lectureUploadService.uploadLectureVideo(file, {
      uploadId: 'upload-par',
      onProgress: (p) => reportedBytes.push(p.uploadedBytes),
    })

    expect(media).toEqual({ media_id: 88, url: 'https://cdn.test/par.mp4' })
    expect(maxActive).toBeGreaterThan(1)
    expect(maxActive).toBeLessThanOrEqual(3)
    for (let i = 1; i < reportedBytes.length; i++) {
      expect(reportedBytes[i]).toBeGreaterThanOrEqual(reportedBytes[i - 1])
    }
    expect(reportedBytes.at(-1)).toBe(10)
  })
})
