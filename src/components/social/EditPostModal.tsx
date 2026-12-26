import { useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Box,
  Button,
  FileButton,
  Group,
  Modal,
  NativeSelect,
  Paper,
  Stack,
  Text,
  Textarea,
} from '@mantine/core'
import { schemaResolver, useForm } from '@mantine/form'
import { z } from 'zod'
import { useUpdatePostMutation } from '@/hooks/queries/usePostsQuery'
import { getApiError } from '@/lib/api-error'
import { toast } from '@/lib/toast'
import { uploadMultipleMedia } from '@/services/media-upload.service'
import surfaces from '@/styles/surfaces.module.css'
import type { PostResponseDto, PostVisibility } from '@/types'

interface EditPostFormValues {
  content: string
  visibility: PostVisibility
}

export function EditPostModal({
  post,
  onClose,
}: Readonly<{ post: PostResponseDto; onClose: () => void }>) {
  const { t } = useTranslation()
  const [media, setMedia] = useState(post.media_urls ?? [])
  const [files, setFiles] = useState<File[]>([])
  const [submitError, setSubmitError] = useState('')
  const resetFileRef = useRef<() => void>(null)
  const mutation = useUpdatePostMutation(post.post_id!)
  const [uploading, setUploading] = useState(false)
  const busy = uploading || mutation.isPending

  const schema = useMemo(
    () =>
      z.object({
        content: z.string().max(2000),
        visibility: z.enum(['PUBLIC', 'FRIENDS', 'ONLY_ME']),
      }),
    []
  )

  const form = useForm<EditPostFormValues>({
    mode: 'uncontrolled',
    initialValues: {
      content: post.content ?? '',
      visibility: post.visibility ?? 'PUBLIC',
    },
    validate: schemaResolver(schema, { sync: true }),
    onValuesChange: () => {
      if (submitError) setSubmitError('')
    },
  })

  async function handleSubmit(values: EditPostFormValues) {
    if (busy) return
    if (!values.content.trim() && media.length === 0 && files.length === 0) {
      setSubmitError(t('social.contentRequired'))
      return
    }
    setUploading(true)
    setSubmitError('')
    try {
      const uploaded = files.length > 0 ? await uploadMultipleMedia(files, 'POST') : []
      await mutation.mutateAsync({
        content: values.content.trim(),
        visibility: values.visibility,
        media_urls: [...media, ...uploaded],
      })
      toast.success(t('social.postUpdated'))
      onClose()
    } catch (cause) {
      setSubmitError(getApiError(cause, t('zone2.actionError')))
    } finally {
      setUploading(false)
    }
  }

  return (
    <Modal
      opened
      onClose={() => {
        if (!busy) onClose()
      }}
      title={t('social.editPost')}
      centered
    >
      <Box
        component="form"
        noValidate
        onSubmit={form.onSubmit((values) => void handleSubmit(values))}
      >
        <Stack gap="md">
          <FileButton
            resetRef={resetFileRef}
            multiple
            accept="image/*,video/*,application/pdf"
            disabled={busy}
            onChange={(selected) => {
              setFiles(selected)
              setSubmitError('')
            }}
          >
            {(props) => (
              <Button {...props} type="button" variant="outline" color="neutral" w="fit-content" disabled={busy}>
                {t('social.attachment')}
                {files.length > 0 ? ` (${files.length})` : ''}
              </Button>
            )}
          </FileButton>

          <Textarea
            label={t('feed.createPost.contentLabel')}
            rows={6}
            maxLength={2000}
            disabled={busy}
            key={form.key('content')}
            {...form.getInputProps('content')}
          />

          <NativeSelect
            label={t('feed.createPost.visibility')}
            aria-label={t('feed.createPost.visibility')}
            disabled={busy}
            data={(['PUBLIC', 'FRIENDS', 'ONLY_ME'] as const).map((value) => ({
              value,
              label: t(`social.visibility.${value}`),
            }))}
            key={form.key('visibility')}
            {...form.getInputProps('visibility')}
          />

          {media.map((item) => (
            <Paper
              key={item.key ?? item.url}
              radius="md"
              px="sm"
              py={4}
              className={surfaces.subtleSurface}
            >
              <Group justify="space-between" gap="xs" wrap="nowrap">
                <Text size="sm" fw={600} truncate="end" flex={1} miw={0}>
                  {item.name ?? t('social.attachment')}
                </Text>
                <Button
                  type="button"
                  variant="subtle"
                  color="neutral"
                  size="compact-sm"
                  disabled={busy}
                  onClick={() => setMedia((previous) => previous.filter((entry) => entry !== item))}
                >
                  {t('social.remove')}
                </Button>
              </Group>
            </Paper>
          ))}

          {submitError ? (
            <Text role="alert" size="xs" c="danger">
              {submitError}
            </Text>
          ) : null}

          <Group justify="flex-end">
            <Button type="submit" color="brand" loading={busy}>
              {t('button.save')}
            </Button>
          </Group>
        </Stack>
      </Box>
    </Modal>
  )
}
