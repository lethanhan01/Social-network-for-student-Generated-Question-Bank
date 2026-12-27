import { useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Box,
  Button,
  Group,
  Modal,
  Paper,
  Progress,
  Select,
  Stack,
  Text,
  Textarea,
} from '@mantine/core'
import { schemaResolver, useForm } from '@mantine/form'
import { z } from 'zod'
import { uploadMultipleMedia } from '@/services/media-upload.service'
import {
  useCancelLectureUploadMutation,
  useLectureUploadStatusQuery,
  useLectureVideoUpload,
} from '@/queries/useLectureUploadQuery'
import { toast } from '@/lib/toast'
import { getApiError } from '@/lib/api-error'
import { PostAttachments } from './PostAttachments'
import surfaces from '@/styles/surfaces.module.css'
import type { CreatePostRequest, PostVisibility, SubjectResponse } from '@/types'

const LECTURE_VIDEO_MIME_TYPES = new Set(['video/mp4', 'video/webm'])

function getFileFingerprint(file: File): string {
  return `${file.name}:${file.size}:${file.lastModified}`
}

function isAbortError(cause: unknown): boolean {
  if (cause instanceof DOMException && cause.name === 'AbortError') return true
  if (cause instanceof Error && (cause.name === 'AbortError' || cause.name === 'CanceledError')) {
    return true
  }
  return (
    typeof cause === 'object' &&
    cause !== null &&
    'code' in cause &&
    (cause as { code?: string }).code === 'ERR_CANCELED'
  )
}

interface ResumableLectureUpload {
  fingerprint: string
  uploadId: string
}

function validateLectureVideoSelection(
  subjectId: string | null,
  files: File[]
):
  | { videoFile: File; otherFiles: File[]; errorKey?: undefined }
  | { errorKey: 'social.videoRequired' | 'feed.createPost.lectureVideoFormat' } {
  const videoFiles = files.filter((file) => file.type.startsWith('video/'))
  const otherFiles = files.filter((file) => !file.type.startsWith('video/'))

  if (!subjectId || videoFiles.length === 0) {
    return { errorKey: 'social.videoRequired' }
  }

  const videoFile = videoFiles[0]
  if (!LECTURE_VIDEO_MIME_TYPES.has(videoFile.type)) {
    return { errorKey: 'feed.createPost.lectureVideoFormat' }
  }

  return { videoFile, otherFiles }
}

function resolveResumableUpload(
  existing: ResumableLectureUpload | null,
  videoFile: File
): ResumableLectureUpload {
  const fingerprint = getFileFingerprint(videoFile)
  const uploadId =
    existing?.fingerprint === fingerprint ? existing.uploadId : crypto.randomUUID()
  return { fingerprint, uploadId }
}

interface CreatePostModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (payload: CreatePostRequest) => Promise<unknown>
  subjects?: SubjectResponse[]
  authorRole?: string
}

interface CreatePostFormValues {
  content: string
  subjectId: string | null
  visibility: PostVisibility
  postType: 'SOCIAL_POST' | 'LEARNING_VIDEO'
}

export function CreatePostModal({
  isOpen,
  onClose,
  onSubmit,
  subjects = [],
  authorRole,
}: Readonly<CreatePostModalProps>) {
  const { t } = useTranslation()
  const [files, setFiles] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [selectedPostType, setSelectedPostType] =
    useState<CreatePostFormValues['postType']>('SOCIAL_POST')
  const [resumable, setResumable] = useState<ResumableLectureUpload | null>(null)
  const resumableRef = useRef<ResumableLectureUpload | null>(null)
  const uploadAttemptRef = useRef(0)

  const canPostLectureVideo = authorRole === 'LECTURER' || authorRole === 'ADMIN'

  const lectureUpload = useLectureVideoUpload()
  const cancelLectureUpload = useCancelLectureUploadMutation()
  const uploadStatusQuery = useLectureUploadStatusQuery(
    resumable?.uploadId,
    Boolean(resumable && !lectureUpload.uploading && !busy)
  )

  const isBusy = busy || lectureUpload.uploading

  const schema = useMemo(
    () =>
      z.object({
        content: z.string().max(2000),
        subjectId: z.string().nullable(),
        visibility: z.enum(['PUBLIC', 'FRIENDS', 'ONLY_ME']),
        postType: z.enum(['SOCIAL_POST', 'LEARNING_VIDEO']),
      }),
    []
  )

  const form = useForm<CreatePostFormValues>({
    mode: 'uncontrolled',
    initialValues: {
      content: '',
      subjectId: null,
      visibility: 'PUBLIC',
      postType: 'SOCIAL_POST',
    },
    validate: schemaResolver(schema, { sync: true }),
  })

  form.watch('postType', ({ value }) => {
    setSelectedPostType(value)
    if (value !== 'LEARNING_VIDEO') {
      form.setFieldValue('subjectId', null)
    }
  })

  async function handleCancelLectureUpload() {
    if (cancelLectureUpload.isPending) return
    const currentUploadId = resumableRef.current?.uploadId
    uploadAttemptRef.current += 1
    lectureUpload.abort()

    if (currentUploadId) {
      try {
        await cancelLectureUpload.mutateAsync(currentUploadId)
      } catch {
        // Ignore 404 or network errors when cancelling an upload session
      }
    }

    resumableRef.current = null
    setResumable(null)
    setBusy(false)
    form.clearFieldError('content')
    toast.success(t('feed.createPost.uploadCancelled'))
  }

  async function submitLectureVideoPost(values: CreatePostFormValues) {
    const validation = validateLectureVideoSelection(values.subjectId, files)
    if (validation.errorKey) {
      form.setFieldError('content', t(validation.errorKey))
      return
    }

    const nextResumable = resolveResumableUpload(resumableRef.current, validation.videoFile)
    resumableRef.current = nextResumable
    setResumable(nextResumable)

    const attemptId = ++uploadAttemptRef.current
    setBusy(true)
    try {
      const videoMedia = await lectureUpload.upload(
        validation.videoFile,
        nextResumable.uploadId
      )
      if (uploadAttemptRef.current !== attemptId) return

      resumableRef.current = null
      setResumable(null)

      const otherMedia =
        validation.otherFiles.length > 0
          ? await uploadMultipleMedia(validation.otherFiles, 'POST')
          : []
      if (uploadAttemptRef.current !== attemptId) return

      await onSubmit({
        content: values.content.trim(),
        visibility: values.visibility,
        post_type: 'LEARNING_VIDEO',
        subject_id: Number(values.subjectId),
        media_urls: [videoMedia, ...otherMedia],
      })
      toast.success(t('social.postCreated'))
      onClose()
    } catch (cause) {
      if (uploadAttemptRef.current !== attemptId || isAbortError(cause)) {
        return
      }
      form.setFieldError('content', getApiError(cause, t('feed.createPost.uploadFailed')))
    } finally {
      if (uploadAttemptRef.current === attemptId) {
        setBusy(false)
      }
    }
  }

  async function submitSocialPost(values: CreatePostFormValues) {
    setBusy(true)
    try {
      const media_urls = files.length > 0 ? await uploadMultipleMedia(files, 'POST') : undefined
      const payload: CreatePostRequest = {
        content: values.content.trim(),
        visibility: values.visibility,
        post_type: 'SOCIAL_POST',
        ...(media_urls ? { media_urls } : {}),
      }
      await onSubmit(payload)
      toast.success(t('social.postCreated'))
      onClose()
    } catch (cause) {
      form.setFieldError('content', getApiError(cause, t('feed.createPost.uploadFailed')))
    } finally {
      setBusy(false)
    }
  }

  async function handleSubmit(values: CreatePostFormValues) {
    if (isBusy) return
    if (!values.content.trim() && files.length === 0) {
      form.setFieldError('content', t('feed.createPost.contentRequired'))
      return
    }

    if (values.postType === 'LEARNING_VIDEO') {
      await submitLectureVideoPost(values)
      return
    }

    await submitSocialPost(values)
  }

  const subjectOptions = subjects
    .filter((subject) => subject.subject_id)
    .map((subject) => ({
      value: String(subject.subject_id),
      label: `${subject.code} · ${subject.name}`,
    }))

  const contentError = form.errors.content
  const percent =
    lectureUpload.progress && lectureUpload.progress.totalBytes > 0
      ? Math.round((lectureUpload.progress.uploadedBytes / lectureUpload.progress.totalBytes) * 100)
      : 0

  return (
    <Modal
      opened={isOpen}
      onClose={() => {
        if (!isBusy) onClose()
      }}
      title={t('feed.createPost.title')}
      size="xl"
      centered
      closeButtonProps={{ 'aria-label': t('button.close') }}
    >
      <Box
        component="form"
        noValidate
        onSubmit={form.onSubmit((values) => void handleSubmit(values))}
      >
        <Stack gap="md">
          {canPostLectureVideo ? (
            <Select
              label={t('social.postType')}
              aria-label={t('social.postType')}
              allowDeselect={false}
              disabled={isBusy}
              data={[
                { value: 'SOCIAL_POST', label: t('social.discussion') },
                { value: 'LEARNING_VIDEO', label: t('social.lectureVideo') },
              ]}
              key={form.key('postType')}
              {...form.getInputProps('postType')}
            />
          ) : null}

          {canPostLectureVideo && selectedPostType === 'LEARNING_VIDEO' ? (
            <Select
              label={t('feed.createPost.subject')}
              aria-label={t('feed.createPost.selectSubject')}
              placeholder={t('feed.createPost.selectSubject')}
              clearable
              disabled={isBusy}
              data={subjectOptions}
              key={form.key('subjectId')}
              {...form.getInputProps('subjectId')}
            />
          ) : null}

          <Select
            label={t('feed.createPost.visibility')}
            aria-label={t('feed.createPost.selectVisibility')}
            allowDeselect={false}
            disabled={isBusy}
            data={(['PUBLIC', 'FRIENDS', 'ONLY_ME'] as const).map((value) => ({
              value,
              label: t(`social.visibility.${value}`),
            }))}
            key={form.key('visibility')}
            {...form.getInputProps('visibility')}
          />

          <Textarea
            label={t('feed.createPost.contentLabel')}
            aria-label={t('social.postContentInput')}
            placeholder={t('feed.createPost.placeholder')}
            disabled={isBusy}
            rows={5}
            maxLength={2000}
            key={form.key('content')}
            {...form.getInputProps('content')}
            error={
              contentError ? (
                <Text component="span" role="alert" size="xs" c="danger">
                  {contentError}
                </Text>
              ) : undefined
            }
          />

          <PostAttachments
            files={files}
            disabled={isBusy}
            onChange={(next) => {
              setFiles(next)
              form.clearFieldError('content')
              const currentResumable = resumableRef.current
              if (
                currentResumable &&
                !next.some((file) => getFileFingerprint(file) === currentResumable.fingerprint)
              ) {
                resumableRef.current = null
                setResumable(null)
              }
            }}
          />

          {lectureUpload.uploading || resumable ? (
            <Paper withBorder p="sm" className={surfaces.subtleSurface}>
              <Stack gap="xs">
                {lectureUpload.uploading ? (
                  <>
                    <Group justify="space-between" gap="xs" wrap="nowrap">
                      <Text size="sm" fw={500}>
                        {t('feed.createPost.lectureUploadProgress', { percent })}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {t('feed.createPost.lectureUploadParts', {
                          uploaded: lectureUpload.progress?.uploadedParts ?? 0,
                          total: lectureUpload.progress?.totalParts ?? 1,
                        })}
                      </Text>
                    </Group>
                    <Progress
                      value={percent}
                      color="brand"
                      animated
                      aria-label={t('feed.createPost.lectureUploadProgress', { percent })}
                    />
                  </>
                ) : (
                  <Text size="sm" c="dimmed">
                    {t('feed.createPost.resumeHint', {
                      uploaded: uploadStatusQuery.data?.uploaded_parts?.length ?? 0,
                    })}
                  </Text>
                )}

                <Group justify="flex-end">
                  <Button
                    type="button"
                    variant="light"
                    color="danger"
                    size="xs"
                    loading={cancelLectureUpload.isPending}
                    onClick={() => void handleCancelLectureUpload()}
                  >
                    {t('feed.createPost.cancelUpload')}
                  </Button>
                </Group>
              </Stack>
            </Paper>
          ) : null}

          <Group
            component="footer"
            justify="flex-end"
            gap="sm"
            pt="md"
            className={surfaces.borderedTop}
          >
            <Button
              type="button"
              variant="outline"
              color="neutral"
              disabled={isBusy}
              onClick={onClose}
            >
              {t('button.cancel')}
            </Button>
            <Button type="submit" color="brand" loading={isBusy}>
              {t('feed.createPost.submit')}
            </Button>
          </Group>
        </Stack>
      </Box>
    </Modal>
  )
}
