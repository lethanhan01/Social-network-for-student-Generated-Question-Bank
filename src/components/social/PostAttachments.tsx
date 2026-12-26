import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { IconPhotoPlus, IconX } from '@tabler/icons-react'
import { ActionIcon, Button, FileButton, Group, Paper, Stack, Text } from '@mantine/core'
import surfaces from '@/styles/surfaces.module.css'
import { toast } from '@/lib/toast'

export function PostAttachments({
  files,
  disabled,
  onChange,
}: Readonly<{ files: File[]; disabled: boolean; onChange: (files: File[]) => void }>) {
  const { t } = useTranslation()
  const resetRef = useRef<() => void>(null)

  function handleSelect(selected: File[]) {
    const next = [...files, ...selected]
    if (next.length > 10 || next.some((file) => !file.size || file.size > 15 * 1024 * 1024)) {
      toast.error(t('social.fileError'))
    } else {
      onChange(next)
    }
    resetRef.current?.()
  }

  return (
    <Stack component="section" gap="sm">
      <FileButton
        resetRef={resetRef}
        onChange={handleSelect}
        accept="image/*,video/*,application/pdf"
        multiple
        disabled={disabled}
      >
        {(props) => (
          <Button
            {...props}
            type="button"
            variant="outline"
            color="neutral"
            disabled={disabled}
            w="fit-content"
            leftSection={<IconPhotoPlus size={18} aria-hidden="true" />}
          >
            {t('feed.createPost.addMedia')}
          </Button>
        )}
      </FileButton>

      {files.map((file, index) => (
        <Paper
          key={`${file.name}-${file.lastModified}-${index}`}
          radius="md"
          px="sm"
          py={4}
          className={surfaces.subtleSurface}
        >
          <Group justify="space-between" gap="xs" wrap="nowrap">
            <Text size="sm" truncate="end" flex={1} miw={0}>
              {file.name}
            </Text>
            <ActionIcon
              type="button"
              variant="subtle"
              color="neutral"
              disabled={disabled}
              aria-label={t('social.removeFile', { name: file.name })}
              onClick={() => onChange(files.filter((_, fileIndex) => fileIndex !== index))}
            >
              <IconX size={18} aria-hidden="true" />
            </ActionIcon>
          </Group>
        </Paper>
      ))}
    </Stack>
  )
}
