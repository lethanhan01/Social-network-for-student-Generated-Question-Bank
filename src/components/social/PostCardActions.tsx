import { useTranslation } from 'react-i18next'
import {
  IconChevronDown,
  IconHeart,
  IconMessage,
  IconMoodSmile,
  IconShare,
  IconThumbUp,
} from '@tabler/icons-react'
import {
  ActionIcon,
  Button,
  Group,
  Menu,
  SimpleGrid,
  Text,
  ThemeIcon,
} from '@mantine/core'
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
    <SimpleGrid cols={3} spacing={4} pt={6} className={surfaces.borderedTop}>
      <Group gap={2} wrap="nowrap">
        <Button
          disabled={disabled}
          variant={localReacted ? 'light' : 'subtle'}
          color={localReacted ? 'brand' : 'neutral'}
          size="xs"
          fw={localReacted ? 700 : 600}
          onClick={() => onReact('LIKE')}
          className={classes.likePrimaryBtn}
          aria-pressed={localReacted}
          leftSection={<IconThumbUp size={16} stroke={2} aria-hidden="true" />}
        >
          <Text component="span" size="xs" truncate="end">
            {localReacted ? t('reaction.reacted') : t('reaction.like')}
          </Text>
        </Button>

        <Menu position="top-start" shadow="md">
          <Menu.Target>
            <ActionIcon
              disabled={disabled}
              variant="subtle"
              color={localReacted ? 'brand' : 'neutral'}
              size="sm"
              radius="sm"
              aria-label={t('reaction.choose')}
            >
              <IconChevronDown size={14} aria-hidden="true" />
            </ActionIcon>
          </Menu.Target>
          <Menu.Dropdown className={classes.reactionMenu}>
            <Menu.Item
              onClick={() => onReact('LIKE')}
              aria-label={t('reaction.like')}
              w="auto"
            >
              <ThemeIcon variant="transparent" color="brand" size="md">
                <IconThumbUp size={18} aria-hidden="true" />
              </ThemeIcon>
            </Menu.Item>
            <Menu.Item
              onClick={() => onReact('LOVE')}
              aria-label={t('reaction.love')}
              w="auto"
            >
              <ThemeIcon variant="transparent" color="danger" size="md">
                <IconHeart size={18} aria-hidden="true" />
              </ThemeIcon>
            </Menu.Item>
            <Menu.Item
              onClick={() => onReact('WOW')}
              aria-label={t('reaction.wow')}
              w="auto"
            >
              <ThemeIcon variant="transparent" color="warning" size="md">
                <IconMoodSmile size={18} aria-hidden="true" />
              </ThemeIcon>
            </Menu.Item>
          </Menu.Dropdown>
        </Menu>
      </Group>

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
