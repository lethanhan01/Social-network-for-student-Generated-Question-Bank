import { memo, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  IconBook,
  IconBug,
  IconDatabase,
  IconDeviceGamepad2,
  IconRobot,
  IconUserPlus,
  IconUsers,
} from '@tabler/icons-react'
import {
  Avatar,
  Badge,
  Button,
  Group,
  Paper,
  Stack,
  Text,
  ThemeIcon,
  Title,
  UnstyledButton,
} from '@mantine/core'
import { isTeacherRole, resolveUserRoles } from '@/config/navigation.config'
import { useShallow } from 'zustand/react/shallow'
import { useAuthStore } from '@/stores/authStore'
import { msUntilNextSaturday } from '@/utils/date'
import type { SemanticColor } from '@/theme'
import interactions from '@/styles/interactions.module.css'
import layout from '@/styles/layout.module.css'
import classes from './social.module.css'
import type { SubjectResponse } from '@/types'
import type { FriendDto } from '@/types/relationship.types'

type MinigameLabelKey =
  | 'social.minigamesWidget.game1'
  | 'social.minigamesWidget.game2'
  | 'social.minigamesWidget.game4'
  | 'social.minigamesWidget.game5'
  | 'social.minigamesWidget.game6'

interface MinigameShortcut {
  id: string
  to: string
  accent: SemanticColor
  labelKey: MinigameLabelKey
  Icon: typeof IconUsers
  isWeeklyEvent?: boolean
}

const MINIGAME_SHORTCUTS: readonly MinigameShortcut[] = [
  {
    id: 'game1',
    to: '/student/gamification/minigames?game=game1',
    accent: 'brand',
    labelKey: 'social.minigamesWidget.game1',
    Icon: IconUsers,
  },
  {
    id: 'game2',
    to: '/student/gamification/minigames?game=game2',
    accent: 'warning',
    labelKey: 'social.minigamesWidget.game2',
    Icon: IconRobot,
  },
  {
    id: 'game4',
    to: '/student/gamification/minigames?game=game4',
    accent: 'success',
    labelKey: 'social.minigamesWidget.game4',
    Icon: IconDatabase,
  },
  {
    id: 'game5',
    to: '/student/practice',
    accent: 'danger',
    labelKey: 'social.minigamesWidget.game5',
    Icon: IconBug,
  },
  {
    id: 'game6',
    to: '/student/gamification/minigames',
    accent: 'brand',
    labelKey: 'social.minigamesWidget.game6',
    Icon: IconRobot,
    isWeeklyEvent: true,
  },
]

interface SocialRightSidebarProps {
  friends?: FriendDto[]
  subjects?: SubjectResponse[]
}

export const SocialRightSidebar = memo(function SocialRightSidebar({
  friends = [],
  subjects = [],
}: Readonly<SocialRightSidebarProps>) {
  const { t } = useTranslation('common')
  const authUser = useAuthStore(
    useShallow((state) => ({
      roles: state.user?.roles,
      role: state.user?.role,
    }))
  )
  const isTeacher = isTeacherRole(resolveUserRoles(authUser.roles, authUser.role))
  const visibleSubjects = useMemo(() => subjects.slice(0, 5), [subjects])
  const subjectsHref = isTeacher ? '/teacher/classes' : '/student/subjects'
  const isSaturday = useMemo(() => msUntilNextSaturday(new Date()) === 0, [])

  return (
    <Stack gap="sm">
      <Paper component="section" withBorder p="sm">
        <Group component="header" justify="space-between" gap="xs" wrap="nowrap">
          <Group gap={6} wrap="nowrap" miw={0}>
            <ThemeIcon variant="transparent" color="brand" size="xs">
              <IconUsers size={16} stroke={1.75} aria-hidden="true" />
            </ThemeIcon>
            <Title order={2} size="sm" fw={700} lineClamp={1}>
              {t('social.connectionsTitle')}
            </Title>
          </Group>
          <Badge variant="light" color="neutral" size="xs" className={layout.shrink0}>
            {friends.length} {t('friends.friendCountUnit')}
          </Badge>
        </Group>

        {friends.length > 0 ? (
          <Stack component="section" aria-label={t('social.connectionsTitle')} gap={2} mt="xs">
            {friends.slice(0, 6).map((friend) => {
              const name = friend.full_name?.trim() || t('social.member')
              const initials = name.charAt(0).toUpperCase()
              return (
                <UnstyledButton
                  key={friend.user_id}
                  component={Link}
                  to={`/profile/${friend.user_id}`}
                  className={`${classes.friendItem} ${interactions.hoverRow}`}
                >
                  <Avatar
                    src={friend.avatar_url?.trim() || undefined}
                    alt={name}
                    size={32}
                    color="brand"
                  >
                    {initials}
                  </Avatar>
                  <Stack gap={0} flex={1} miw={0}>
                    <Text size="sm" fw={600} truncate="end">
                      {name}
                    </Text>
                    <Text size="xs" c="dimmed" truncate="end">
                      {friend.mutual_friends_count
                        ? `${friend.mutual_friends_count} ${t('friends.mutualCount')}`
                        : t('friends.connected')}
                    </Text>
                  </Stack>
                </UnstyledButton>
              )
            })}

            <Button
              component={Link}
              to="/friends"
              variant="light"
              color="neutral"
              size="xs"
              fullWidth
              mt="xs"
              className={classes.sidebarCta}
            >
              {t('friends.viewAll')}
            </Button>
          </Stack>
        ) : (
          <Stack align="center" gap="xs" py="xs">
            <ThemeIcon variant="light" color="neutral" size="md">
              <IconUserPlus size={16} stroke={1.75} aria-hidden="true" />
            </ThemeIcon>
            <Text size="xs" c="dimmed" ta="center">
              {t('friends.empty')}
            </Text>
            <Button
              component={Link}
              to="/friends"
              variant="light"
              color="brand"
              size="xs"
              fullWidth
              className={classes.sidebarCta}
            >
              {t('friends.findFriends')}
            </Button>
          </Stack>
        )}
      </Paper>

      {visibleSubjects.length > 0 ? (
        <Paper component="section" withBorder p="sm">
          <Group component="header" justify="space-between" gap="xs" wrap="nowrap">
            <Group gap={6} wrap="nowrap" miw={0}>
              <ThemeIcon variant="transparent" color="brand" size="xs">
                <IconBook size={16} stroke={1.75} aria-hidden="true" />
              </ThemeIcon>
              <Title order={2} size="sm" fw={700} lineClamp={1}>
                {t('social.study')}
              </Title>
            </Group>
            <Badge variant="light" color="brand" size="xs" className={layout.shrink0}>
              {subjects.length}
            </Badge>
          </Group>

          <Stack component="nav" aria-label={t('social.study')} gap={2} mt="xs">
            {visibleSubjects.map((subject, idx) => {
              const queryTerm = subject.code || subject.name || ''
              const key = subject.subject_id ?? subject.code ?? idx
              return (
                <UnstyledButton
                  key={key}
                  component={Link}
                  to={`/search?q=${encodeURIComponent(queryTerm)}`}
                  className={`${classes.subjectItem} ${interactions.hoverRow}`}
                >
                  {subject.code ? (
                    <Badge variant="light" color="brand" size="xs" className={layout.shrink0}>
                      {subject.code}
                    </Badge>
                  ) : null}
                  <Text size="xs" fw={500} truncate="end" flex={1} miw={0}>
                    {subject.name || subject.code}
                  </Text>
                </UnstyledButton>
              )
            })}

            <Button
              component={Link}
              to={subjectsHref}
              variant="subtle"
              color="brand"
              size="xs"
              fullWidth
              mt="xs"
              className={classes.sidebarCta}
            >
              {t('button.viewAll')}
            </Button>
          </Stack>
        </Paper>
      ) : null}

      {!isTeacher ? (
        <Paper component="section" withBorder p="sm">
          <Group component="header" justify="space-between" gap="xs" wrap="nowrap">
            <Group gap={6} wrap="nowrap" miw={0}>
              <ThemeIcon variant="transparent" color="brand" size="xs">
                <IconDeviceGamepad2 size={16} stroke={1.75} aria-hidden="true" />
              </ThemeIcon>
              <Title order={2} size="sm" fw={700} lineClamp={1}>
                {t('social.minigamesWidget.title')}
              </Title>
            </Group>
            <Badge variant="light" color="brand" size="xs" className={layout.shrink0}>
              {MINIGAME_SHORTCUTS.length}
            </Badge>
          </Group>

          <Stack component="nav" aria-label={t('social.minigamesWidget.title')} gap={2} mt="xs">
            {MINIGAME_SHORTCUTS.map((game) => {
              const GameIcon = game.Icon
              return (
                <UnstyledButton
                  key={game.id}
                  component={Link}
                  to={game.to}
                  className={`${classes.subjectItem} ${interactions.hoverRow}`}
                >
                  <ThemeIcon
                    variant="light"
                    color={game.accent}
                    size="sm"
                    aria-hidden="true"
                    className={layout.shrink0}
                  >
                    <GameIcon size={14} stroke={1.75} />
                  </ThemeIcon>
                  <Text size="xs" fw={500} truncate="end" flex={1} miw={0}>
                    {t(game.labelKey)}
                  </Text>
                  {game.isWeeklyEvent ? (
                    <Badge
                      variant="light"
                      color={isSaturday ? 'success' : 'neutral'}
                      size="xs"
                      className={layout.shrink0}
                    >
                      {isSaturday
                        ? t('social.minigamesWidget.todayBadge')
                        : t('social.minigamesWidget.saturdayBadge')}
                    </Badge>
                  ) : null}
                </UnstyledButton>
              )
            })}
          </Stack>
        </Paper>
      ) : null}
    </Stack>
  )
})
