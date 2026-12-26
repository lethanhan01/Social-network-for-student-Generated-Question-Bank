import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  IconAlertCircle,
  IconCopy,
  IconDots,
  IconEdit,
  IconExternalLink,
  IconSchool,
  IconTrash,
} from '@tabler/icons-react'
import {
  ActionIcon,
  Anchor,
  Avatar,
  Badge,
  Group,
  Menu,
  Stack,
  Text,
  UnstyledButton,
} from '@mantine/core'
import { formatDateTime } from '@/utils/date'
import classes from './social.module.css'
import type { PostResponseDto } from '@/types'

interface PostCardHeaderProps {
  post: PostResponseDto
  isLecturer: boolean
  onOpenLecturerNote: () => void
  onOpenReport: () => void
  onCopyLink: () => void
  canManage?: boolean
  onEdit?: () => void
  onDelete?: () => void
}

export function PostCardHeader({
  post,
  isLecturer,
  onOpenLecturerNote,
  onOpenReport,
  onCopyLink,
  canManage,
  onEdit,
  onDelete,
}: Readonly<PostCardHeaderProps>) {
  const { t } = useTranslation()
  const authorName = post.author?.full_name || t('social.member')
  const authorId = post.author?.user_id
  const initials = authorName.charAt(0).toUpperCase()

  const avatar = (
    <Avatar
      src={post.author?.avatar_url || undefined}
      alt={authorName}
      size={36}
      color="brand"
      radius="xl"
    >
      {initials}
    </Avatar>
  )

  return (
    <Group
      component="header"
      align="flex-start"
      justify="space-between"
      gap="xs"
      wrap="nowrap"
    >
      <Group gap="xs" miw={0} flex={1} wrap="nowrap">
        {authorId ? (
          <UnstyledButton
            component={Link}
            to={`/profile/${authorId}`}
            aria-label={authorName}
            className={classes.avatarLink}
          >
            {avatar}
          </UnstyledButton>
        ) : (
          avatar
        )}

        <Stack gap={0} miw={0} flex={1}>
          <Group gap={6} wrap="wrap">
            {authorId ? (
              <Anchor
                component={Link}
                to={`/profile/${authorId}`}
                size="sm"
                fw={700}
                c="inherit"
                truncate="end"
              >
                {authorName}
              </Anchor>
            ) : (
              <Text size="sm" fw={700} lineClamp={1}>
                {authorName}
              </Text>
            )}
            {post.subject_code ? (
              <Badge color="brand" size="xs" variant="light">
                {post.subject_code}
              </Badge>
            ) : null}
          </Group>
          <Text component="time" size="xs" c="dimmed" dateTime={post.created_at}>
            {formatDateTime(post.created_at)}
          </Text>
        </Stack>
      </Group>

      <Menu position="bottom-end" shadow="md" width={208}>
        <Menu.Target>
          <ActionIcon
            variant="subtle"
            color="neutral"
            size="sm"
            radius="xl"
            aria-label={t('post.options')}
          >
            <IconDots size={16} aria-hidden="true" />
          </ActionIcon>
        </Menu.Target>
        <Menu.Dropdown>
          {canManage ? (
            <>
              <Menu.Item
                leftSection={<IconEdit size={16} aria-hidden="true" />}
                onClick={onEdit}
              >
                {t('social.editPost')}
              </Menu.Item>
              <Menu.Item
                leftSection={<IconTrash size={16} aria-hidden="true" />}
                onClick={onDelete}
              >
                {t('social.deletePost')}
              </Menu.Item>
            </>
          ) : null}
          {post.post_id ? (
            <Menu.Item
              component={Link}
              to={`/posts/${post.post_id}`}
              leftSection={<IconExternalLink size={15} aria-hidden="true" />}
            >
              {t('post.viewDetail')}
            </Menu.Item>
          ) : null}
          {isLecturer && post.post_id ? (
            <Menu.Item
              color="brand"
              leftSection={<IconSchool size={15} aria-hidden="true" />}
              onClick={onOpenLecturerNote}
            >
              {t('post.lecturerNote.menu')}
            </Menu.Item>
          ) : null}
          <Menu.Item
            leftSection={<IconCopy size={15} aria-hidden="true" />}
            onClick={onCopyLink}
          >
            {t('post.copyLink')}
          </Menu.Item>
          <Menu.Item
            color="danger"
            leftSection={<IconAlertCircle size={15} aria-hidden="true" />}
            onClick={onOpenReport}
          >
            {t('report.submit')}
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>
    </Group>
  )
}
