import { useTranslation } from 'react-i18next'
import {
  IconHeart,
  IconMessage,
  IconMoodSmile,
  IconShare,
  IconThumbUp,
} from '@tabler/icons-react'
import { Button, Menu, SimpleGrid, Text, ThemeIcon } from '@mantine/core'
import surfaces from '@/styles/surfaces.module.css'
import classes from './social.module.css'

interface PostCardActionsProps {
  disabled?: boolean
  localReacted: boolean
  onReact: (type: 'LIKE' | 'LOVE' | 'WOW') => void
  onToggleComments: () => void
  onShare: () => void
}

export function PostCardActions({
  disabled,
  localReacted,
  onReact,
  onToggleComments,
  onShare,
}: Readonly<PostCardActionsProps>) {
  const { t } = useTranslation()

  return (
    <SimpleGrid cols={3} spacing="xs" pt={4} className={surfaces.borderedTop}>
      <Menu position="top-start" shadow="md">
        <Menu.Target>
          <Button
            disabled={disabled}
            variant={localReacted ? 'light' : 'subtle'}
            color={localReacted ? 'brand' : 'neutral'}
            size="sm"
            fw={localReacted ? 700 : 600}
            className={classes.actionButton}
            aria-pressed={localReacted}
            leftSection={<IconThumbUp size={20} stroke={2.25} aria-hidden="true" />}
          >
            <Text component="span" size="sm" truncate="end">
              {localReacted ? t('reaction.reacted') : t('reaction.like')}
            </Text>
          </Button>
        </Menu.Target>
        <Menu.Dropdown className={classes.reactionMenu}>
          <Menu.Item onClick={() => onReact('LIKE')} aria-label="Thích" w="auto">
            <ThemeIcon variant="transparent" color="brand" size="md">
              <IconThumbUp size={18} aria-hidden="true" />
            </ThemeIcon>
          </Menu.Item>
          <Menu.Item onClick={() => onReact('LOVE')} aria-label="Yêu thích" w="auto">
            <ThemeIcon variant="transparent" color="danger" size="md">
              <IconHeart size={18} aria-hidden="true" />
            </ThemeIcon>
          </Menu.Item>
          <Menu.Item onClick={() => onReact('WOW')} aria-label="Bất ngờ" w="auto">
            <ThemeIcon variant="transparent" color="warning" size="md">
              <IconMoodSmile size={18} aria-hidden="true" />
            </ThemeIcon>
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>

      <Button
        variant="subtle"
        color="neutral"
        size="sm"
        fw={600}
        onClick={onToggleComments}
        className={classes.actionButton}
        leftSection={<IconMessage size={19} aria-hidden="true" />}
      >
        <Text component="span" size="sm" truncate="end">
          {t('post.comment')}
        </Text>
      </Button>

      <Button
        variant="subtle"
        color="neutral"
        size="sm"
        fw={600}
        onClick={onShare}
        className={classes.actionButton}
        leftSection={<IconShare size={19} aria-hidden="true" />}
      >
        <Text component="span" size="sm" truncate="end">
          {t('post.share')}
        </Text>
      </Button>
    </SimpleGrid>
  )
}
