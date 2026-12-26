import { beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'jest-axe'
import { render, screen, userEvent, waitFor } from '@test-utils'
import { CreatePostModal } from './CreatePostModal'
import { lectureUploadService } from '@/services/lecture-upload.service'
import * as mediaUploadService from '@/services/media-upload.service'
import { toast } from '@/lib/toast'
import i18n from '@/lib/i18n'
import type { MediaItem, SubjectResponse } from '@/types'

vi.mock('@/lib/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  },
}))

const mockSubjects: SubjectResponse[] = [
  { subject_id: 1, code: 'IT4409', name: 'Công nghệ Web' },
  { subject_id: 2, code: 'MI1110', name: 'Giải tích 1' },
]

const mockVideoMedia: MediaItem = {
  key: 'lectures/it4409/week-1.mp4',
  url: 'https://cdn.sqb.hust.edu.vn/lectures/it4409/week-1.mp4',
  type: 'VIDEO',
  size: 1024 * 1024,
  name: 'week-1.mp4',
}

function createMockFile(name: string, type: string, sizeBytes = 1024 * 1024): File {
  const file = new File(['video-bytes'], name, { type, lastModified: 1700000000000 })
  Object.defineProperty(file, 'size', { value: sizeBytes })
  return file
}

function getFileInput(): HTMLInputElement {
  const input = document.querySelector<HTMLInputElement>('input[type="file"]')
  if (!input) {
    throw new Error('File input not found')
  }
  return input
}

async function selectLearningVideoAndSubject(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('combobox', { name: 'Loại bài viết' }))
  await user.click(await screen.findByRole('option', { name: 'Video bài giảng' }))

  await user.click(screen.getByRole('combobox', { name: 'Chọn học phần (Tùy chọn)' }))
  await user.click(await screen.findByRole('option', { name: 'IT4409 · Công nghệ Web' }))
}

describe('CreatePostModal chunked lecture video upload', () => {
  beforeEach(async () => {
    vi.restoreAllMocks()
    vi.clearAllMocks()
    await i18n.changeLanguage('vi')
  })

  it('uploads MP4 lecture video via lectureUploadService instead of uploadMultipleMedia', async () => {
    const user = userEvent.setup()
    const uploadLectureSpy = vi
      .spyOn(lectureUploadService, 'uploadLectureVideo')
      .mockResolvedValueOnce(mockVideoMedia)
    const uploadMultipleSpy = vi
      .spyOn(mediaUploadService, 'uploadMultipleMedia')
      .mockResolvedValue([])
    const onSubmit = vi.fn().mockResolvedValue({})
    const onClose = vi.fn()

    render(
      <CreatePostModal
        isOpen
        onClose={onClose}
        onSubmit={onSubmit}
        subjects={mockSubjects}
        authorRole="LECTURER"
      />
    )

    await selectLearningVideoAndSubject(user)
    await user.type(screen.getByLabelText('Nội dung bài viết'), 'Bài giảng tuần 1')

    const mp4File = createMockFile('week-1.mp4', 'video/mp4')
    await user.upload(getFileInput(), mp4File)

    await user.click(screen.getByRole('button', { name: 'Đăng bài viết' }))

    await waitFor(() => {
      expect(uploadLectureSpy).toHaveBeenCalledTimes(1)
      expect(uploadLectureSpy).toHaveBeenCalledWith(
        mp4File,
        expect.objectContaining({
          uploadId: expect.any(String),
          signal: expect.any(AbortSignal),
          onProgress: expect.any(Function),
        })
      )
      expect(uploadMultipleSpy).not.toHaveBeenCalled()
      expect(onSubmit).toHaveBeenCalledWith({
        content: 'Bài giảng tuần 1',
        visibility: 'PUBLIC',
        post_type: 'LEARNING_VIDEO',
        subject_id: 1,
        media_urls: [mockVideoMedia],
      })
      expect(onClose).toHaveBeenCalledTimes(1)
    })
  })

  it('rejects non-MP4/WebM lecture video MIME type with validation error', async () => {
    const user = userEvent.setup({ applyAccept: false })
    const uploadLectureSpy = vi.spyOn(lectureUploadService, 'uploadLectureVideo')
    const uploadMultipleSpy = vi.spyOn(mediaUploadService, 'uploadMultipleMedia')
    const onSubmit = vi.fn()

    render(
      <CreatePostModal
        isOpen
        onClose={vi.fn()}
        onSubmit={onSubmit}
        subjects={mockSubjects}
        authorRole="LECTURER"
      />
    )

    await selectLearningVideoAndSubject(user)
    const movFile = createMockFile('lecture.mov', 'video/quicktime')
    await user.upload(getFileInput(), movFile)

    await user.click(screen.getByRole('button', { name: 'Đăng bài viết' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Video bài giảng chỉ hỗ trợ định dạng MP4 hoặc WebM.'
    )
    expect(uploadLectureSpy).not.toHaveBeenCalled()
    expect(uploadMultipleSpy).not.toHaveBeenCalled()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('preserves uploadId after network failure, queries status, and resumes with the same uploadId', async () => {
    const user = userEvent.setup()
    const capturedUploadIds: string[] = []
    const uploadLectureSpy = vi
      .spyOn(lectureUploadService, 'uploadLectureVideo')
      .mockImplementationOnce(async (_file, options) => {
        if (options?.uploadId) capturedUploadIds.push(options.uploadId)
        throw new Error('Network connection lost')
      })
      .mockImplementationOnce(async (_file, options) => {
        if (options?.uploadId) capturedUploadIds.push(options.uploadId)
        return mockVideoMedia
      })

    const statusSpy = vi.spyOn(lectureUploadService, 'getUploadStatus').mockResolvedValue({
      id: 'resumed-id',
      part_size: 16 * 1024 * 1024,
      uploaded_parts: [1, 2],
    })

    const onSubmit = vi.fn().mockResolvedValue({})
    const onClose = vi.fn()

    render(
      <CreatePostModal
        isOpen
        onClose={onClose}
        onSubmit={onSubmit}
        subjects={mockSubjects}
        authorRole="LECTURER"
      />
    )

    await selectLearningVideoAndSubject(user)
    const mp4File = createMockFile('week-2.mp4', 'video/mp4')
    await user.upload(getFileInput(), mp4File)

    await user.click(screen.getByRole('button', { name: 'Đăng bài viết' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Network connection lost')
    expect(capturedUploadIds).toHaveLength(1)

    await waitFor(() => {
      expect(statusSpy).toHaveBeenCalledWith(capturedUploadIds[0], {
        signal: expect.any(AbortSignal),
      })
    })

    expect(
      await screen.findByText('Đã lưu tiến trình (2 phần). Bấm Đăng bài viết để tiếp tục tải lên.')
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Đăng bài viết' }))

    await waitFor(() => {
      expect(uploadLectureSpy).toHaveBeenCalledTimes(2)
      expect(capturedUploadIds[1]).toBe(capturedUploadIds[0])
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          post_type: 'LEARNING_VIDEO',
          subject_id: 1,
          media_urls: [mockVideoMedia],
        })
      )
      expect(onClose).toHaveBeenCalledTimes(1)
    })
  })

  it('aborts in-flight upload and calls cancelUpload without submitting when clicking cancel upload', async () => {
    const user = userEvent.setup()
    let capturedSignal: AbortSignal | undefined
    let capturedUploadId: string | undefined

    vi.spyOn(lectureUploadService, 'uploadLectureVideo').mockImplementation(
      (_file, options) =>
        new Promise((_resolve, reject) => {
          capturedSignal = options?.signal
          capturedUploadId = options?.uploadId
          options?.onProgress?.({
            uploadId: options.uploadId ?? 'id-1',
            uploadedParts: 1,
            totalParts: 2,
            uploadedBytes: 512 * 1024,
            totalBytes: 1024 * 1024,
          })
          options?.signal?.addEventListener('abort', () => {
            reject(new DOMException('Upload aborted', 'AbortError'))
          })
        })
    )
    const cancelSpy = vi.spyOn(lectureUploadService, 'cancelUpload').mockResolvedValue(undefined)
    const onSubmit = vi.fn()

    render(
      <CreatePostModal
        isOpen
        onClose={vi.fn()}
        onSubmit={onSubmit}
        subjects={mockSubjects}
        authorRole="LECTURER"
      />
    )

    await selectLearningVideoAndSubject(user)
    const webmFile = createMockFile('demo.webm', 'video/webm')
    await user.upload(getFileInput(), webmFile)

    await user.click(screen.getByRole('button', { name: 'Đăng bài viết' }))

    expect(await screen.findByText('Đang tải video bài giảng: 50%')).toBeInTheDocument()
    expect(screen.getByText('Đã tải 1/2 phần')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Hủy tải lên' }))

    await waitFor(() => {
      expect(capturedSignal?.aborted).toBe(true)
      expect(cancelSpy).toHaveBeenCalledWith(capturedUploadId)
      expect(toast.success).toHaveBeenCalledWith('Đã hủy tải video bài giảng.')
    })

    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Hủy tải lên' })).not.toBeInTheDocument()
  })

  it('keeps uploadMultipleMedia flow unchanged for SOCIAL_POST', async () => {
    const user = userEvent.setup()
    const uploadedImage: MediaItem = {
      key: 'posts/img-1.png',
      url: 'https://cdn.sqb.hust.edu.vn/posts/img-1.png',
      type: 'IMAGE',
      name: 'img-1.png',
    }
    const uploadMultipleSpy = vi
      .spyOn(mediaUploadService, 'uploadMultipleMedia')
      .mockResolvedValueOnce([uploadedImage])
    const uploadLectureSpy = vi.spyOn(lectureUploadService, 'uploadLectureVideo')
    const onSubmit = vi.fn().mockResolvedValue({})
    const onClose = vi.fn()

    render(
      <CreatePostModal
        isOpen
        onClose={onClose}
        onSubmit={onSubmit}
        subjects={mockSubjects}
        authorRole="LECTURER"
      />
    )

    const imgFile = createMockFile('img-1.png', 'image/png', 2048)
    await user.upload(getFileInput(), imgFile)
    await user.type(screen.getByLabelText('Nội dung bài viết'), 'Ảnh bài tập')

    await user.click(screen.getByRole('button', { name: 'Đăng bài viết' }))

    await waitFor(() => {
      expect(uploadMultipleSpy).toHaveBeenCalledWith([imgFile], 'POST')
      expect(uploadLectureSpy).not.toHaveBeenCalled()
      expect(onSubmit).toHaveBeenCalledWith({
        content: 'Ảnh bài tập',
        visibility: 'PUBLIC',
        post_type: 'SOCIAL_POST',
        subject_id: undefined,
        media_urls: [uploadedImage],
      })
      expect(onClose).toHaveBeenCalledTimes(1)
    })
  })

  it('has no accessibility violations', async () => {
    const { container } = render(
      <CreatePostModal
        isOpen
        onClose={vi.fn()}
        onSubmit={vi.fn()}
        subjects={mockSubjects}
        authorRole="LECTURER"
      />
    )

    expect(await axe(container)).toHaveNoViolations()
  })
})
