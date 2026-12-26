import { useTranslation } from 'react-i18next'
import { IconHelpCircle, IconPhoto, IconSparkles } from '@tabler/icons-react'
import { ActionIcon, Avatar, Button, Group, Paper, Text } from '@mantine/core'
import classes from './social.module.css'
import type { ProfileResponse } from '@/types'

interface CreatePostBoxProps {
  user?: ProfileResponse
  onOpenCreateModal: () => void
}

const composerActions = [
  { label: 'social.discussion', Icon: IconHelpCircle, color: 'warning' },
  { label: 'social.attachment', Icon: IconPhoto, color: 'brand' },
  { label: 'social.share', Icon: IconSparkles, color: 'brand' },
] as const

export function CreatePostBox({ user, onOpenCreateModal }: Readonly<CreatePostBoxProps>) {
  const { t } = useTranslation()
  const displayName = user?.full_name || t('social.member')
  const initials = displayName.trim().charAt(0).toUpperCase()

  return (
    <Paper
      component="section"
      withBorder
      radius="md"
      p="xs"
      shadow="xs"
      className={classes.postCard}
    >
      <Group gap="xs" wrap="nowrap">
        <Avatar
          src={user?.avatar_url || undefined}
          alt={displayName}
          size="md"
          color="brand"
          radius="xl"
        >
          {initials}
        </Avatar>
        <Button
          variant="default"
          radius="xl"
          justify="flex-start"
          fw={400}
          onClick={onOpenCreateModal}
          className={classes.composerButton}
        >
          <Text component="span" size="sm" c="dimmed" truncate="end">
            {t('social.composerPrompt')}
          </Text>
        </Button>
        {composerActions.map(({ label, Icon, color }) => (
          <ActionIcon
            key={label}
            variant="subtle"
            color={color}
            size="xl"
            radius="xl"
            aria-label={t(label)}
            title={t(label)}
            onClick={onOpenCreateModal}
          >
            <Icon size={20} aria-hidden="true" />
          </ActionIcon>
        ))}
      </Group>
    </Paper>
  )
}
