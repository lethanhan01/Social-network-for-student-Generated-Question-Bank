import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'jest-axe'
import { render, screen, userEvent, waitFor } from '@test-utils'
import { ReportPostModal } from './ReportPostModal'
import { utilityService } from '@/services/utility.service'
import i18n from '@/lib/i18n'

vi.mock('@/lib/toast', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

function createFile(name: string, type: string, sizeBytes = 1024): File {
  const file = new File(['x'], name, { type })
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

describe('ReportPostModal evidence upload', () => {
  const originalCreateObjectURL = URL.createObjectURL
  const originalRevokeObjectURL = URL.revokeObjectURL

  beforeEach(async () => {
    vi.restoreAllMocks()
    await i18n.changeLanguage('vi')
    URL.createObjectURL = vi.fn((file: Blob) => `blob:preview-${(file as File).name ?? 'file'}`)
    URL.revokeObjectURL = vi.fn()
  })

  afterEach(() => {
    URL.createObjectURL = originalCreateObjectURL
    URL.revokeObjectURL = originalRevokeObjectURL
  })

  it('uploads a valid image immediately and submits its key in evidence_urls', async () => {
    const user = userEvent.setup()
    const uploadSpy = vi
      .spyOn(utilityService, 'uploadReportEvidence')
      .mockResolvedValueOnce({ key: 'ev-key-1' })
    const createReportSpy = vi
      .spyOn(utilityService, 'createReport')
      .mockResolvedValueOnce({ report_id: 101 })
    const onClose = vi.fn()

    render(<ReportPostModal isOpen targetType="POST" targetId={55} onClose={onClose} />)

    const file = createFile('evidence-1.png', 'image/png', 2048)
    await user.upload(getFileInput(), file)

    await waitFor(() => {
      expect(uploadSpy).toHaveBeenCalledTimes(1)
      expect(uploadSpy).toHaveBeenCalledWith(file)
    })

    expect(await screen.findByText('evidence-1.png')).toBeInTheDocument()
    expect(screen.getByAltText('evidence-1.png')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Gửi báo cáo' }))

    await waitFor(() => {
      expect(createReportSpy).toHaveBeenCalledWith({
        target_type: 'POST',
        target_id: 55,
        violation_type: 'SPAM',
        description: undefined,
        evidence_urls: ['ev-key-1'],
      })
      expect(onClose).toHaveBeenCalledTimes(1)
    })
  })

  it('omits removed evidence keys when submitting the report', async () => {
    const user = userEvent.setup()
    vi.spyOn(utilityService, 'uploadReportEvidence')
      .mockResolvedValueOnce({ key: 'ev-key-1' })
      .mockResolvedValueOnce({ key: 'ev-key-2' })
    const createReportSpy = vi
      .spyOn(utilityService, 'createReport')
      .mockResolvedValueOnce({ report_id: 102 })
    const onClose = vi.fn()

    render(<ReportPostModal isOpen targetType="POST" targetId={77} onClose={onClose} />)

    const first = createFile('first.png', 'image/png', 1024)
    const second = createFile('second.webp', 'image/webp', 1024)
    await user.upload(getFileInput(), [first, second])

    expect(await screen.findByText('first.png')).toBeInTheDocument()
    expect(await screen.findByText('second.webp')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Xóa ảnh minh chứng first.png' }))

    expect(screen.queryByText('first.png')).not.toBeInTheDocument()
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview-first.png')

    await user.click(screen.getByRole('button', { name: 'Gửi báo cáo' }))

    await waitFor(() => {
      expect(createReportSpy).toHaveBeenCalledWith({
        target_type: 'POST',
        target_id: 77,
        violation_type: 'SPAM',
        description: undefined,
        evidence_urls: ['ev-key-2'],
      })
    })
  })

  it('rejects oversized files, non-image MIME types, and more than 3 files without uploading', async () => {
    const user = userEvent.setup({ applyAccept: false })
    const uploadSpy = vi.spyOn(utilityService, 'uploadReportEvidence')

    render(<ReportPostModal isOpen targetType="POST" targetId={88} onClose={vi.fn()} />)

    const oversized = createFile('too-big.png', 'image/png', 5 * 1024 * 1024 + 1)
    await user.upload(getFileInput(), oversized)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Chỉ hỗ trợ ảnh PNG, JPG hoặc WebP dung lượng tối đa 5 MB.'
    )
    expect(uploadSpy).not.toHaveBeenCalled()

    const invalidMime = createFile('notes.pdf', 'application/pdf', 1024)
    await user.upload(getFileInput(), invalidMime)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Chỉ hỗ trợ ảnh PNG, JPG hoặc WebP dung lượng tối đa 5 MB.'
    )
    expect(uploadSpy).not.toHaveBeenCalled()

    const fourImages = [
      createFile('1.png', 'image/png'),
      createFile('2.jpg', 'image/jpeg'),
      createFile('3.webp', 'image/webp'),
      createFile('4.png', 'image/png'),
    ]
    await user.upload(getFileInput(), fourImages)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Chỉ được đính kèm tối đa 3 ảnh minh chứng.'
    )
    expect(uploadSpy).not.toHaveBeenCalled()
  })

  it('has no accessibility violations', async () => {
    const { container } = render(
      <ReportPostModal isOpen targetType="POST" targetId={99} onClose={vi.fn()} />
    )

    expect(await axe(container)).toHaveNoViolations()
  })
})
