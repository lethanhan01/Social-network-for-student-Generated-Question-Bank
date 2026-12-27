import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Box, Button, FileButton, Group, Stack, Text } from '@mantine/core'
import { IconUpload } from '@tabler/icons-react'
import { queryKeys } from '@/lib/query-keys'
import { usePortalMutation } from '@/queries/usePortalQuery'
import { uploadSingleMedia } from '@/services/media-upload.service'
import { chatService } from '@/services/chat.service'
import { getApiError } from '@/lib/api-error'
import { toast } from '@/lib/toast'

export function GroupAvatarForm({
  conversationId,
}: Readonly<{ conversationId: number }>) {
  const { t } = useTranslation('portal')
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState('')
  const mutation = usePortalMutation(
    async (image: File) => {
      const media = await uploadSingleMedia(image, 'AVATAR')
      if (!media.url) throw new Error(t('error'))
      return chatService.updateGroupInfo(conversationId, {
        avatar_url: media.url,
      })
    },
    'conversations',
    [queryKeys.conversations.detail(conversationId), queryKeys.conversations.infiniteList()]
  )

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (
      !file ||
      !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
      file.size > 4 * 1024 * 1024
    ) {
      setError(t('group.imageInvalid'))
      return
    }
    try {
      await mutation.mutateAsync(file)
      setFile(null)
      toast.success(t('saved'))
    } catch (cause) {
      setError(getApiError(cause, t('error')))
    }
  }

  return (
    <Box
      component="form"
      noValidate
      aria-label={t('group.avatar')}
      onSubmit={(e) => void handleSubmit(e)}
    >
      <Stack gap="xs">
        <Text size="sm" fw={500}>
          {t('group.avatar')}
        </Text>
        <Group gap="sm">
          <FileButton
            onChange={(value) => {
              setFile(value)
              setError('')
            }}
            accept="image/jpeg,image/png,image/webp"
            disabled={mutation.isPending}
          >
            {(props) => (
              <Button
                variant="default"
                size="sm"
                leftSection={<IconUpload size={16} />}
                {...props}
              >
                {t('group.chooseImage')}
              </Button>
            )}
          </FileButton>
          {file ? (
            <Text size="xs" c="dimmed" truncate>
              {file.name}
            </Text>
          ) : null}
        </Group>
        <Text size="xs" c="dimmed">
          {t('group.imageInvalid')}
        </Text>
        {error ? (
          <Text size="xs" c="danger" role="alert">
            {error}
          </Text>
        ) : null}
        <Button
          type="submit"
          variant="light"
          color="brand"
          w="fit-content"
          disabled={!file}
          loading={mutation.isPending}
        >
          {t('group.avatar')}
        </Button>
      </Stack>
    </Box>
  )
}
