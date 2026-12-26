import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { IconSchool } from '@tabler/icons-react'
import { Box, Button, Group, Modal, Paper, Stack, Text, Textarea, ThemeIcon } from '@mantine/core'
import { schemaResolver, useForm } from '@mantine/form'
import { z } from 'zod'
import { useUpdateLecturerNoteMutation } from '@/hooks/queries/usePostsQuery'
import { toast } from '@/lib/toast'
import classes from './social.module.css'

interface LecturerNoteModalProps {
  isOpen: boolean
  postId: number
  initialNote?: string | null
  onClose: () => void
}

interface LecturerNoteFormValues {
  note: string
}

export function LecturerNoteModal({
  isOpen,
  postId,
  initialNote,
  onClose,
}: Readonly<LecturerNoteModalProps>) {
  const { t } = useTranslation()
  const [charCount, setCharCount] = useState((initialNote ?? '').length)
  const updateNoteMutation = useUpdateLecturerNoteMutation(postId)

  const schema = useMemo(
    () =>
      z.object({
        note: z.string().trim().min(1, t('post.lecturerNote.required')).max(1000),
      }),
    [t]
  )

  const form = useForm<LecturerNoteFormValues>({
    mode: 'uncontrolled',
    initialValues: { note: initialNote ?? '' },
    validate: schemaResolver(schema, { sync: true }),
    onValuesChange: (values) => {
      setCharCount(values.note.length)
    },
  })

  async function handleSubmit(values: LecturerNoteFormValues) {
    try {
      await updateNoteMutation.mutateAsync({ content: values.note.trim() })
      toast.success(t('post.lecturerNote.success'))
      onClose()
    } catch {
      toast.error(t('post.lecturerNote.error'))
    }
  }

  function handleClose() {
    if (!updateNoteMutation.isPending) {
      form.clearErrors()
      onClose()
    }
  }

  const noteError = form.errors.note

  return (
    <Modal
      opened={isOpen}
      onClose={handleClose}
      title={t('post.lecturerNote.title')}
      size="md"
      centered
    >
      <Box
        component="form"
        noValidate
        onSubmit={form.onSubmit((values) => void handleSubmit(values))}
      >
        <Stack gap="md">
          <Paper radius="md" className={classes.lecturerNote}>
            <Group align="flex-start" gap="sm" wrap="nowrap">
              <ThemeIcon variant="transparent" color="brand" size="sm">
                <IconSchool size={18} aria-hidden="true" />
              </ThemeIcon>
              <Text size="xs" flex={1}>
                {t('post.lecturerNote.guideline')}
              </Text>
            </Group>
          </Paper>

          <Stack gap={4}>
            <Textarea
              label={t('post.lecturerNote.contentLabel')}
              aria-label="Nội dung nhận xét chuyên môn"
              placeholder={t('post.lecturerNote.placeholder')}
              withAsterisk
              rows={4}
              maxLength={1000}
              disabled={updateNoteMutation.isPending}
              key={form.key('note')}
              {...form.getInputProps('note')}
              error={
                noteError ? (
                  <Text component="span" role="alert" size="xs" c="danger">
                    {noteError}
                  </Text>
                ) : undefined
              }
            />
            <Group justify="flex-end">
              <Text size="xs" c="dimmed">
                {charCount}/1000 {t('feed.createPost.charCount')}
              </Text>
            </Group>
          </Stack>

          <Group component="footer" justify="flex-end" gap="sm" pt="xs">
            <Button
              type="button"
              variant="outline"
              color="neutral"
              mih={44}
              onClick={handleClose}
              disabled={updateNoteMutation.isPending}
            >
              {t('common.cancel')}
            </Button>
            <Button type="submit" color="brand" mih={44} loading={updateNoteMutation.isPending}>
              {t('post.lecturerNote.save')}
            </Button>
          </Group>
        </Stack>
      </Box>
    </Modal>
  )
}
