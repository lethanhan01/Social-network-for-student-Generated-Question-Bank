import axios from 'axios'
import { utilityService } from './utility.service'
import type { MediaItem, PresignFileItem } from '@/types'
import i18n from '@/lib/i18n'

export type UploadPurpose =
  'AVATAR' | 'COVER' | 'QUESTION' | 'POST' | 'COMMENT' | 'CHAT' | 'DOCUMENT'

function detectMediaType(file: File): 'IMAGE' | 'VIDEO' | 'DOCUMENT' {
  if (file.type.startsWith('image/')) return 'IMAGE'
  if (file.type.startsWith('video/')) return 'VIDEO'
  return 'DOCUMENT'
}

function validateUploadFile(file: File, purpose: UploadPurpose): void {
  if (
    !file.size ||
    file.size > 15 * 1024 * 1024 ||
    (['AVATAR', 'COVER', 'COMMENT'].includes(purpose) && !file.type.startsWith('image/'))
  ) {
    throw new Error(i18n.t('social.fileError'))
  }
}

async function uploadDirectFallback(file: File, purpose: UploadPurpose): Promise<MediaItem> {
  const mediaType = detectMediaType(file)
  const directRes = await utilityService.uploadDirectMedia(file, purpose)
  if (!directRes.url) throw new Error(i18n.t('social.fileError'))
  return {
    url: directRes.url,
    key: directRes.object_key,
    name: file.name,
    size: directRes.file_size ?? file.size,
    type: directRes.media_type ?? mediaType,
    width: directRes.width,
    height: directRes.height,
  }
}

/**
 * Upload single media item compliant with UC32 (Cloudflare R2 Media).
 * 1. Tries presigned URL workflow: POST /medias/presign -> PUT binary -> POST /medias/verify
 * 2. If presign workflow fails (e.g. backend CORS or missing R2 config), fallbacks to direct POST /medias/upload
 */
export async function uploadSingleMedia(
  file: File,
  purpose: UploadPurpose = 'POST'
): Promise<MediaItem> {
  validateUploadFile(file, purpose)
  const mediaType = detectMediaType(file)

  try {
    const presignReqItem: PresignFileItem = {
      file_name: file.name,
      file_size: file.size,
      content_type: file.type || 'application/octet-stream',
      purpose,
    }

    const presignRes = await utilityService.getPresignedUrls({
      files: [presignReqItem],
    })

    const targetUrlItem = presignRes?.presigned_urls?.[0]
    if (targetUrlItem?.upload_url && targetUrlItem.public_url) {
      // Direct binary PUT to Cloudflare R2 presigned URL (bypassing authorization header)
      await axios.put(targetUrlItem.upload_url, file, {
        headers: {
          'Content-Type': file.type || 'application/octet-stream',
        },
        withCredentials: false,
      })

      // Verify step required by UC32
      const verifyRes = await utilityService.verifyMedias({
        urls: [targetUrlItem.public_url],
      })

      const isMissing = verifyRes?.missing_urls?.includes(targetUrlItem.public_url)
      if (isMissing) {
        throw new Error('VERIFY_FAILED: File uploaded but failed verification on server')
      }

      return {
        url: targetUrlItem.public_url,
        key: targetUrlItem.object_key,
        name: file.name,
        size: file.size,
        type: mediaType,
      }
    }
  } catch {
    // If presign flow failed with network / CORS / 404, fallback to direct multipart upload
    return uploadDirectFallback(file, purpose)
  }

  // Fallback direct upload if presign returned empty urls
  return uploadDirectFallback(file, purpose)
}

export async function uploadMultipleMedia(
  files: File[],
  purpose: UploadPurpose = 'POST'
): Promise<MediaItem[]> {
  if (files.length === 0) return []
  if (files.length === 1) return [await uploadSingleMedia(files[0], purpose)]

  for (const file of files) {
    validateUploadFile(file, purpose)
  }

  let presignedUrls: Array<{ upload_url?: string; public_url?: string; object_key?: string }> = []
  try {
    const presignRes = await utilityService.getPresignedUrls({
      files: files.map((file) => ({
        file_name: file.name,
        file_size: file.size,
        content_type: file.type || 'application/octet-stream',
        purpose,
      })),
    })
    presignedUrls = presignRes?.presigned_urls ?? []
  } catch {
    return Promise.all(files.map((file) => uploadDirectFallback(file, purpose)))
  }

  const putResults = await Promise.allSettled(
    files.map(async (file, index) => {
      const target = presignedUrls[index]
      if (!target?.upload_url || !target.public_url) return null
      await axios.put(target.upload_url, file, {
        headers: {
          'Content-Type': file.type || 'application/octet-stream',
        },
        withCredentials: false,
      })
      return {
        url: target.public_url,
        key: target.object_key,
        name: file.name,
        size: file.size,
        type: detectMediaType(file),
      } satisfies MediaItem
    })
  )

  const candidates = putResults.map((res) => (res.status === 'fulfilled' ? res.value : null))
  const urlsToVerify = candidates
    .map((item) => item?.url)
    .filter((url): url is string => Boolean(url))

  let missingSet = new Set<string>()
  if (urlsToVerify.length > 0) {
    try {
      const verifyRes = await utilityService.verifyMedias({ urls: urlsToVerify })
      missingSet = new Set(verifyRes?.missing_urls ?? [])
    } catch {
      missingSet = new Set(urlsToVerify)
    }
  }

  return Promise.all(
    files.map((file, index) => {
      const candidate = candidates[index]
      if (candidate && !missingSet.has(candidate.url)) {
        return Promise.resolve(candidate)
      }
      return uploadDirectFallback(file, purpose)
    })
  )
}
