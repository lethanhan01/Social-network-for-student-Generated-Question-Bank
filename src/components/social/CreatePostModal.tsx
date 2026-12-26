import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Box, Button, Group, Modal, Select, Stack, Text, Textarea } from '@mantine/core'
import { schemaResolver, useForm } from '@mantine/form'
import { z } from 'zod'
import { uploadMultipleMedia } from '@/services/media-upload.service'
import { toast } from '@/lib/toast'
import { getApiError } from '@/lib/api-error'
import { PostAttachments } from './PostAttachments'
import surfaces from '@/styles/surfaces.module.css'
import type { CreatePostRequest, PostVisibility, SubjectResponse } from '@/types'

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

  async function handleSubmit(values: CreatePostFormValues) {
    if (busy) return
    if (!values.content.trim() && files.length === 0) {
      form.setFieldError('content', t('feed.createPost.contentRequired'))
      return
    }
    if (
      values.postType === 'LEARNING_VIDEO' &&
      (!values.subjectId || !files.some((file) => file.type.startsWith('video/')))
    ) {
      form.setFieldError('content', t('social.videoRequired'))
      return
    }
    setBusy(true)
    try {
      const media_urls = files.length > 0 ? await uploadMultipleMedia(files, 'POST') : undefined
      await onSubmit({
        content: values.content.trim(),
        visibility: values.visibility,
        post_type: values.postType,
        subject_id: values.subjectId ? Number(values.subjectId) : undefined,
        media_urls,
      })
      toast.success(t('social.postCreated'))
      onClose()
    } catch (cause) {
      form.setFieldError('content', getApiError(cause, t('feed.createPost.uploadFailed')))
    } finally {
      setBusy(false)
    }
  }

  const subjectOptions = subjects
    .filter((subject) => subject.subject_id)
    .map((subject) => ({
      value: String(subject.subject_id),
      label: `${subject.code} · ${subject.name}`,
    }))

  const contentError = form.errors.content

  return (
    <Modal
      opened={isOpen}
      onClose={() => {
        if (!busy) onClose()
      }}
      title={t('feed.createPost.title')}
      size="xl"
      centered
    >
      <Box
        component="form"
        noValidate
        onSubmit={form.onSubmit((values) => void handleSubmit(values))}
      >
        <Stack gap="md">
          {authorRole === 'LECTURER' || authorRole === 'ADMIN' ? (
            <Select
              label={t('social.postType')}
              aria-label={t('social.postType')}
              allowDeselect={false}
              disabled={busy}
              data={[
                { value: 'SOCIAL_POST', label: t('social.discussion') },
                { value: 'LEARNING_VIDEO', label: t('social.lectureVideo') },
              ]}
              key={form.key('postType')}
              {...form.getInputProps('postType')}
            />
          ) : null}

          <Select
            label={t('feed.createPost.subject')}
            aria-label={t('feed.createPost.selectSubject')}
            placeholder={t('feed.createPost.selectSubject')}
            clearable
            disabled={busy}
            data={subjectOptions}
            key={form.key('subjectId')}
            {...form.getInputProps('subjectId')}
          />

          <Select
            label={t('feed.createPost.visibility')}
            aria-label={t('feed.createPost.selectVisibility')}
            allowDeselect={false}
            disabled={busy}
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
            disabled={busy}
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
            disabled={busy}
            onChange={(next) => {
              setFiles(next)
              form.clearFieldError('content')
            }}
          />

          <Group component="footer" justify="flex-end" gap="sm" pt="md" className={surfaces.borderedTop}>
            <Button type="button" variant="outline" color="neutral" disabled={busy} onClick={onClose}>
              {t('button.cancel')}
            </Button>
            <Button type="submit" color="brand" loading={busy}>
              {t('feed.createPost.submit')}
            </Button>
          </Group>
        </Stack>
      </Box>
    </Modal>
  )
}
