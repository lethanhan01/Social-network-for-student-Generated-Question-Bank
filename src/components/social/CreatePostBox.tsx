import { useTranslation } from 'react-i18next'
import {
  IconMessageQuestion,
  IconPhoto,
  IconSparkles,
} from '@tabler/icons-react'
import {
  Avatar,
  Button,
  Group,
  Paper,
  SimpleGrid,
  Text,
} from '@mantine/core'
import surfaces from '@/styles/surfaces.module.css'
import classes from './social.module.css'
import type { ProfileResponse } from '@/types'

interface CreatePostBoxProps {
  user?: ProfileResponse
  onOpenCreateModal: () => void
}

const composerActions = [
  { label: 'social.discussion', Icon: IconMessageQuestion, color: 'warning' },
  { label: 'social.attachment', Icon: IconPhoto, color: 'brand' },
  { label: 'social.share', Icon: IconSparkles, color: 'brand' },
] as const

export function CreatePostBox({
  user,
  onOpenCreateModal,
}: Readonly<CreatePostBoxProps>) {
  const { t } = useTranslation()
  const displayName = user?.full_name || t('social.member')
  const initials = displayName.trim().charAt(0).toUpperCase()

  return (
    <Paper
      component="section"
      withBorder
      radius="md"
      p="sm"
      className={classes.postCard}
    >
      <Group gap="xs" wrap="nowrap">
        <Avatar
          src={user?.avatar_url || undefined}
          alt={displayName}
          size={36}
          color="brand"
          radius="xl"
        >
          {initials}
        </Avatar>
        <Button
          variant="default"
          radius="xl"
          size="sm"
          justify="flex-start"
          fw={400}
          onClick={onOpenCreateModal}
          className={classes.composerTrigger}
        >
          <Text component="span" size="sm" c="dimmed" truncate="end">
            {t('social.composerPrompt')}
          </Text>
        </Button>
      </Group>

      <SimpleGrid
        cols={3}
        spacing={4}
        pt="xs"
        mt="xs"
        className={surfaces.borderedTop}
      >
        {composerActions.map(({ label, Icon, color }) => (
          <Button
            key={label}
            variant="subtle"
            color={color}
            size="compact-sm"
            onClick={onOpenCreateModal}
            className={classes.composerActionBtn}
            leftSection={<Icon size={16} stroke={1.75} aria-hidden="true" />}
          >
            <Text component="span" size="xs" fw={600} truncate="end">
              {t(label)}
            </Text>
          </Button>
        ))}
      </SimpleGrid>
    </Paper>
  )
}
