import { useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { IconCamera, IconSend2 } from '@tabler/icons-react'
import {
  ActionIcon,
  Avatar,
  Box,
  Button,
  FileButton,
  Group,
  Stack,
  Text,
  TextInput,
} from '@mantine/core'
import { schemaResolver, useForm } from '@mantine/form'
import { z } from 'zod'
import { uploadSingleMedia } from '@/services/media-upload.service'
import { getApiError } from '@/lib/api-error'
import surfaces from '@/styles/surfaces.module.css'
import classes from './social.module.css'

interface CommentFormValues {
  text: string
}

export function CommentForm({
  initial = '',
  label,
  avatarUrl,
  avatarName,
  onSend,
  onCancel,
}: Readonly<{
  initial?: string
  label: string
  avatarUrl?: string
  avatarName?: string
  onSend: (text: string, media?: string) => Promise<unknown>
  onCancel?: () => void
}>) {
  const { t } = useTranslation()
  const [file, setFile] = useState<File | null>(null)
  const [hasText, setHasText] = useState(Boolean(initial.trim()))
  const [busy, setBusy] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const resetFileRef = useRef<() => void>(null)

  const schema = useMemo(
    () =>
      z.object({
        text: z.string().max(2000),
      }),
    []
  )

  const form = useForm<CommentFormValues>({
    mode: 'uncontrolled',
    initialValues: { text: initial },
    validate: schemaResolver(schema, { sync: true }),
    onValuesChange: (values) => {
      setHasText(Boolean(values.text.trim()))
      if (submitError) setSubmitError('')
    },
  })

  async function handleSubmit(values: CommentFormValues) {
    if (busy || (!values.text.trim() && !file)) return
    setBusy(true)
    setSubmitError('')
    try {
      const media = file ? await uploadSingleMedia(file, 'COMMENT') : undefined
      await onSend(values.text.trim(), media?.url)
      form.setFieldValue('text', '')
      setHasText(false)
      setFile(null)
      resetFileRef.current?.()
    } catch (cause) {
      setSubmitError(getApiError(cause, t('zone2.actionError')))
    } finally {
      setBusy(false)
    }
  }

  const displayName = avatarName || t('social.member')

  return (
    <Box
      component="form"
      noValidate
      onSubmit={form.onSubmit((values) => void handleSubmit(values))}
    >
      <Group align="flex-start" gap="sm" wrap="nowrap">
        {avatarName || avatarUrl ? (
          <Avatar
            src={avatarUrl || undefined}
            alt={displayName}
            size="md"
            color="brand"
            radius="xl"
          >
            {displayName.charAt(0).toUpperCase()}
          </Avatar>
        ) : null}

        <Stack gap={4} flex={1} miw={0}>
          <Stack gap={4} className={`${classes.commentComposer} ${surfaces.subtleSurface}`}>
            <TextInput
              variant="unstyled"
              size="sm"
              disabled={busy}
              aria-label={label}
              placeholder={`${label}...`}
              maxLength={2000}
              key={form.key('text')}
              {...form.getInputProps('text')}
            />
            <Group component="footer" gap={6} wrap="wrap">
              <FileButton
                resetRef={resetFileRef}
                accept="image/*"
                disabled={busy}
                onChange={(selected) => {
                  setFile(selected)
                  setSubmitError('')
                }}
              >
                {(props) => (
                  <ActionIcon
                    {...props}
                    type="button"
                    variant="subtle"
                    color="neutral"
                    size="sm"
                    disabled={busy}
                    aria-label={t('social.attachment')}
                  >
                    <IconCamera size={16} aria-hidden="true" />
                  </ActionIcon>
                )}
              </FileButton>

              {file ? (
                <Button
                  type="button"
                  variant="subtle"
                  color="neutral"
                  size="compact-xs"
                  disabled={busy}
                  onClick={() => {
                    setFile(null)
                    resetFileRef.current?.()
                  }}
                >
                  {file.name} · {t('social.remove')}
                </Button>
              ) : null}

              {onCancel ? (
                <Button
                  type="button"
                  variant="subtle"
                  color="neutral"
                  size="compact-xs"
                  disabled={busy}
                  onClick={onCancel}
                  ml="auto"
                >
                  {t('button.cancel')}
                </Button>
              ) : null}

              <ActionIcon
                type="submit"
                variant="subtle"
                color="brand"
                size="sm"
                aria-label={t('button.submit')}
                loading={busy}
                disabled={!hasText && !file}
                ml={onCancel ? undefined : 'auto'}
              >
                <IconSend2 size={16} aria-hidden="true" />
              </ActionIcon>
            </Group>
          </Stack>

          {submitError ? (
            <Text role="alert" size="xs" c="danger">
              {submitError}
            </Text>
          ) : null}
        </Stack>
      </Group>
    </Box>
  )
}
