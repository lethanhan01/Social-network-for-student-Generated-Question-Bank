import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Anchor,
  Avatar,
  Badge,
  Button,
  Card,
  Divider,
  Group,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core'
import { IconArrowRight, IconFileText, IconHelpCircle } from '@tabler/icons-react'
import type { SearchResultItemDto } from '@/types'
import interactions from '@/styles/interactions.module.css'
import layout from '@/styles/layout.module.css'
import typography from '@/styles/typography.module.css'

interface SearchResultItemCardProps {
  item: SearchResultItemDto
}

export function SearchResultItemCard({ item }: Readonly<SearchResultItemCardProps>) {
  const { t } = useTranslation()

  if (item.user) {
    const u = item.user
    return (
      <Card
        component="article"
        withBorder
        radius="md"
        padding="md"
        className={interactions.interactiveCard}
      >
        <Group justify="space-between" align="center" gap="sm" wrap="nowrap">
          <Group gap="sm" wrap="nowrap" flex={1} miw={0}>
            <Avatar
              src={u.avatar_url || undefined}
              name={u.full_name || 'HUST'}
              size="md"
              color="brand"
            />
            <Stack gap={2} flex={1} miw={0}>
              <Anchor component={Link} to={`/profile/${u.user_id}`} fw={700} size="sm" truncate>
                {u.full_name}
              </Anchor>
              <Text size="xs" c="dimmed" truncate>
                {u.role === 'LECTURER' ? t('friends.roleLecturer') : t('friends.roleStudent')} •{' '}
                {u.school_faculty || u.student_lecturer_code || 'HUST'}
              </Text>
            </Stack>
          </Group>
          <Button
            component={Link}
            to={`/profile/${u.user_id}`}
            variant="default"
            size="sm"
            className={layout.shrink0}
          >
            {t('search.viewProfile')}
          </Button>
        </Group>
      </Card>
    )
  }

  if (item.post) {
    const p = item.post
    return (
      <Card
        component="article"
        withBorder
        radius="md"
        padding="md"
        className={interactions.interactiveCard}
      >
        <Stack gap="xs">
          <Group component="header" justify="space-between" gap="xs" wrap="nowrap">
            <Group gap="xs" wrap="nowrap" flex={1} miw={0}>
              <ThemeIcon variant="subtle" color="brand" size="sm">
                <IconFileText size={16} />
              </ThemeIcon>
              <Text size="xs" fw={700} truncate>
                {p.author_name || t('social.member')}
              </Text>
            </Group>
            <Badge color="brand" variant="light" size="sm" className={layout.shrink0}>
              {t('search.typePost')}
            </Badge>
          </Group>
          <Text size="sm" lineClamp={2} className={typography.preLine}>
            {p.content}
          </Text>
          <Divider />
          <Group component="footer" justify="flex-end">
            <Button
              component={Link}
              to={`/posts/${p.post_id}`}
              variant="subtle"
              color="brand"
              size="xs"
              rightSection={<IconArrowRight size={14} />}
            >
              {t('post.viewDetail')}
            </Button>
          </Group>
        </Stack>
      </Card>
    )
  }

  if (item.question) {
    const q = item.question
    return (
      <Card
        component="article"
        withBorder
        radius="md"
        padding="md"
        className={interactions.interactiveCard}
      >
        <Stack gap="xs">
          <Group component="header" justify="space-between" gap="xs" wrap="nowrap">
            <Group gap="xs" wrap="nowrap" flex={1} miw={0}>
              <ThemeIcon variant="subtle" color="warning" size="sm">
                <IconHelpCircle size={16} />
              </ThemeIcon>
              <Text size="xs" fw={700} truncate>
                {q.subject_name || q.question_code || 'HUST'}
              </Text>
            </Group>
            <Badge color="neutral" variant="light" size="sm" className={layout.shrink0}>
              {t('search.typeQuestion')}
            </Badge>
          </Group>
          <Text size="sm" lineClamp={2}>
            {q.content}
          </Text>
          <Divider />
          <Group component="footer" justify="flex-end">
            <Button
              component={Link}
              to={`/questions/${q.question_id}/analytics`}
              variant="subtle"
              color="brand"
              size="xs"
              rightSection={<IconArrowRight size={14} />}
            >
              {t('search.viewQuestion')}
            </Button>
          </Group>
        </Stack>
      </Card>
    )
  }

  if (item.session?.session_id) {
    return (
      <Card
        component="article"
        withBorder
        radius="md"
        padding="md"
        className={interactions.interactiveCard}
      >
        <Stack gap="xs" align="flex-start">
          <Title order={2} size="h5">
            {item.session.title}
          </Title>
          <Text size="sm" c="dimmed">
            {item.session.subject_name}
          </Text>
          <Button
            component={Link}
            to={`/practice/${item.session.session_id}`}
            variant="light"
            color="brand"
            size="sm"
          >
            {t('social.searchSession')}
          </Button>
        </Stack>
      </Card>
    )
  }

  if (item.subject?.subject_id) {
    return (
      <Card
        component="article"
        withBorder
        radius="md"
        padding="md"
        className={interactions.interactiveCard}
      >
        <Stack gap="xs" align="flex-start">
          <Title order={2} size="h5">
            {item.subject.subject_code} · {item.subject.subject_name}
          </Title>
          <Button
            component={Link}
            to={`/practice?subjectId=${item.subject.subject_id}`}
            variant="light"
            color="brand"
            size="sm"
          >
            {t('social.searchSubject')}
          </Button>
        </Stack>
      </Card>
    )
  }

  return null
}
