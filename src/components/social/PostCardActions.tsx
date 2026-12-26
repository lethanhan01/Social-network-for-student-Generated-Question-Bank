import { useTranslation } from 'react-i18next'
import { IconMessage, IconShare, IconThumbUp } from '@tabler/icons-react'
import { Button, SimpleGrid, Text } from '@mantine/core'
import surfaces from '@/styles/surfaces.module.css'
import classes from './social.module.css'

interface PostCardActionsProps {
  disabled?: boolean
  localReacted: boolean
  onToggleLike: () => void
  onToggleComments: () => void
  onShare: () => void
}

export function PostCardActions({
  disabled,
  localReacted,
  onToggleLike,
  onToggleComments,
  onShare,
}: Readonly<PostCardActionsProps>) {
  const { t } = useTranslation()

  return (
    <SimpleGrid cols={3} spacing={4} pt={6} className={surfaces.borderedTop}>
      <Button
        disabled={disabled}
        variant={localReacted ? 'light' : 'subtle'}
        color={localReacted ? 'brand' : 'neutral'}
        size="xs"
        fw={localReacted ? 700 : 600}
        onClick={onToggleLike}
        className={classes.actionButton}
        aria-pressed={localReacted}
        leftSection={<IconThumbUp size={16} stroke={2} aria-hidden="true" />}
      >
        <Text component="span" size="xs" truncate="end">
          {localReacted ? t('reaction.reacted') : t('reaction.like')}
        </Text>
      </Button>

      <Button
        variant="subtle"
        color="neutral"
        size="xs"
        fw={600}
        onClick={onToggleComments}
        className={classes.actionButton}
        leftSection={<IconMessage size={16} stroke={1.75} aria-hidden="true" />}
      >
        <Text component="span" size="xs" truncate="end">
          {t('post.comment')}
        </Text>
      </Button>

      <Button
        variant="subtle"
        color="neutral"
        size="xs"
        fw={600}
        onClick={onShare}
        className={classes.actionButton}
        leftSection={<IconShare size={16} stroke={1.75} aria-hidden="true" />}
      >
        <Text component="span" size="xs" truncate="end">
          {t('post.share')}
        </Text>
      </Button>
    </SimpleGrid>
  )
}
