import { beforeEach, describe, expect, it, vi } from 'vitest'
import axios from 'axios'
import { utilityService } from './utility.service'
import { uploadMultipleMedia } from './media-upload.service'

describe('uploadMultipleMedia batching', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('batches presign and verify into 1 call each for multiple files and falls back only missing files', async () => {
    const presignSpy = vi.spyOn(utilityService, 'getPresignedUrls').mockResolvedValue({
      presigned_urls: [
        { upload_url: 'https://r2.test/put/1', public_url: 'https://cdn.test/1.png', object_key: 'k1' },
        { upload_url: 'https://r2.test/put/2', public_url: 'https://cdn.test/2.png', object_key: 'k2' },
        { upload_url: 'https://r2.test/put/3', public_url: 'https://cdn.test/3.png', object_key: 'k3' },
      ],
    })
    const putSpy = vi.spyOn(axios, 'put').mockResolvedValue({ status: 200 })
    const verifySpy = vi.spyOn(utilityService, 'verifyMedias').mockResolvedValue({
      missing_urls: ['https://cdn.test/2.png'],
    })
    const directSpy = vi.spyOn(utilityService, 'uploadDirectMedia').mockResolvedValue({
      url: 'https://cdn.test/direct-2.png',
      object_key: 'dk2',
      file_size: 4,
      media_type: 'IMAGE',
    })

    const files = [
      new File(['aaaa'], '1.png', { type: 'image/png' }),
      new File(['bbbb'], '2.png', { type: 'image/png' }),
      new File(['cccc'], '3.png', { type: 'image/png' }),
    ]

    const result = await uploadMultipleMedia(files, 'POST')

    expect(presignSpy).toHaveBeenCalledTimes(1)
    expect(putSpy).toHaveBeenCalledTimes(3)
    expect(verifySpy).toHaveBeenCalledTimes(1)
    expect(verifySpy).toHaveBeenCalledWith({
      urls: ['https://cdn.test/1.png', 'https://cdn.test/2.png', 'https://cdn.test/3.png'],
    })
    expect(directSpy).toHaveBeenCalledTimes(1)
    expect(result.map((item) => item.url)).toEqual([
      'https://cdn.test/1.png',
      'https://cdn.test/direct-2.png',
      'https://cdn.test/3.png',
    ])
  })
})
