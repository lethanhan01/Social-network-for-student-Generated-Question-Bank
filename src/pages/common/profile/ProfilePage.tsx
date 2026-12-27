import { lazy, Suspense, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Alert,
  Avatar,
  Badge,
  Box,
  Button,
  Card,
  Center,
  Container,
  Divider,
  Grid,
  Group,
  Image,
  Loader,
  Paper,
  SegmentedControl,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import {
  IconBook,
  IconCalendar,
  IconEdit,
  IconMailExclamation,
  IconSchool,
} from '@tabler/icons-react'
import { useAuthStore } from '@/stores/authStore'
import {
  useMyProfileQuery,
  useUserProfileQuery,
} from '@/queries/useProfileQuery'
import { useInfiniteUserPostsQuery } from '@/queries/usePostsQuery'
import { LoadMore } from '@/components/social/LoadMore'
import { PostCard } from '@/components/social/PostCard'
import { QueryFeedback } from '@/components/social/QueryFeedback'
import { formatDate } from '@/utils/date'
import { ProfileActions } from './ProfileActions'
import { ProfileBadgesCard } from './ProfileBadgesCard'
import typography from '@/styles/typography.module.css'
import classes from './ProfilePage.module.css'

const LazyEditProfileModal = lazy(() =>
  import('./EditProfileModal').then((m) => ({ default: m.EditProfileModal }))
)
const LazyReportModal = lazy(() =>
  import('@/components/social/ReportPostModal').then((m) => ({ default: m.ReportModal }))
)
const LazyProfileProposedSessions = lazy(() =>
  import('./ProfileProposedSessions').then((m) => ({ default: m.ProfileProposedSessions }))
)

export default function ProfilePage() {
  const { userId } = useParams<{ userId: string }>()
  const { t } = useTranslation()
  const currentUser = useAuthStore((s) => s.user)
  const routeId =
    userId && /^[1-9]\d*$/.test(userId) && Number.isSafeInteger(Number(userId))
      ? Number(userId)
      : undefined
  const myProfileQuery = useMyProfileQuery()
  const currentUserId =
    currentUser?.user_id ??
    (Number(currentUser?.userId) || myProfileQuery.data?.user_id)
  const isMe = !userId || userId === 'me' || routeId === currentUserId

  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab =
    searchParams.get('tab') === 'sessions' ? 'sessions' : 'posts'

  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isReportOpen, setIsReportOpen] = useState(false)

  const userProfileQuery = useUserProfileQuery(routeId ?? 0)
  const profileQuery = isMe ? myProfileQuery : userProfileQuery
  const profile = profileQuery.data

  const targetId = isMe
    ? (currentUserId ?? profile?.user_id ?? 0)
    : (routeId ?? profile?.user_id ?? 0)
  const postsQuery = useInfiniteUserPostsQuery(targetId)
  const myRole = myProfileQuery.data?.role ?? currentUser?.role

  if (userId && userId !== 'me' && !routeId) {
    return (
      <Container size="sm" py="xl">
        <Alert color="danger" variant="light" role="alert">
          {t('social.invalidProfile')}
        </Alert>
      </Container>
    )
  }

  if (profileQuery.isError) {
    return (
      <Container size="sm" py="xl">
        <QueryFeedback
          error={profileQuery.error}
          onRetry={profileQuery.refetch}
        />
      </Container>
    )
  }

  if (profileQuery.isLoading) {
    return (
      <Container size="md" py="xl">
        <Stack align="center" gap="sm">
          <Loader size="sm" color="brand" />
          <Text size="sm" c="dimmed">
            {t('profile.loading')}
          </Text>
        </Stack>
      </Container>
    )
  }

  if (!profile) {
    return (
      <Container size="md" py="xl">
        <Paper withBorder p="xl">
          <Stack align="center" gap="md">
            <Text size="sm" c="dimmed">
              {t('profile.notFound')}
            </Text>
            <Button component={Link} to="/feed" color="brand">
              {t('common.backToFeed')}
            </Button>
          </Stack>
        </Paper>
      </Container>
    )
  }

  const posts = postsQuery.data?.pages.flatMap((page) => page.items ?? []) ?? []

  return (
    <Container size="lg" py="sm">
      <Stack gap="lg">
        {isMe && profile.verified === false ? (
          <Alert
            variant="light"
            color="warning"
            icon={<IconMailExclamation size={18} />}
            title={t('profile.emailUnverifiedTitle')}
          >
            <Stack gap="xs" align="flex-start">
              <Text size="sm">{t('profile.emailUnverifiedDesc')}</Text>
              <Button
                component={Link}
                to="/settings?tab=security"
                variant="light"
                color="brand"
                size="xs"
                mt="xs"
              >
                {t('profile.verifyNow')}
              </Button>
            </Stack>
          </Alert>
        ) : null}

        <Card component="section" withBorder padding="lg">
          <Card.Section>
            <Box className={classes.coverBanner}>
              {profile.cover_url ? (
                <Image
                  src={profile.cover_url}
                  alt="Cover"
                  h="100%"
                  w="100%"
                  fit="cover"
                />
              ) : null}
            </Box>
          </Card.Section>

          <Group
            justify="space-between"
            align="flex-end"
            wrap="wrap"
            gap="md"
            mt="xs"
          >
            <Group align="flex-end" gap="md" wrap="nowrap" miw={0}>
              <Avatar
                src={profile.avatar_url || undefined}
                alt={profile.full_name || 'HUST'}
                size={96}
                color="brand"
                className={classes.profileAvatar}
              >
                {(profile.full_name || 'H').charAt(0).toUpperCase()}
              </Avatar>

              <Stack gap={4} miw={0}>
                <Group gap="xs" wrap="wrap">
                  <Title order={1} size="h3">
                    {profile.full_name}
                  </Title>
                  <Badge
                    variant="light"
                    color={profile.role === 'LECTURER' ? 'brand' : 'neutral'}
                    size="sm"
                  >
                    {profile.role === 'LECTURER'
                      ? t('friends.roleLecturer')
                      : t('friends.roleStudent')}
                  </Badge>
                </Group>
                <Text size="xs" c="dimmed">
                  {profile.student_lecturer_code
                    ? `${t('profile.code')}: ${profile.student_lecturer_code}`
                    : profile.email}
                </Text>
              </Stack>
            </Group>

            <Box>
              {isMe ? (
                <Button
                  color="brand"
                  size="sm"
                  leftSection={<IconEdit size={16} />}
                  onClick={() => setIsEditOpen(true)}
                >
                  {t('profile.edit')}
                </Button>
              ) : (
                <ProfileActions
                  profile={profile}
                  myRole={myRole}
                  onReport={() => setIsReportOpen(true)}
                />
              )}
            </Box>
          </Group>

          {profile.bio ||
          profile.school_faculty ||
          profile.class_name ||
          profile.created_at ? (
            <Stack gap="sm" mt="md">
              <Divider />
              {profile.bio ? (
                <Text size="sm" className={typography.preLine}>
                  {profile.bio}
                </Text>
              ) : null}
              <Group gap="md" wrap="wrap">
                {profile.school_faculty ? (
                  <Group gap={6} c="dimmed">
                    <IconSchool size={15} />
                    <Text size="xs" c="dimmed">
                      {profile.school_faculty}
                    </Text>
                  </Group>
                ) : null}
                {profile.class_name ? (
                  <Group gap={6} c="dimmed">
                    <IconBook size={15} />
                    <Text size="xs" c="dimmed">
                      {profile.class_name}
                    </Text>
                  </Group>
                ) : null}
                {profile.created_at ? (
                  <Group gap={6} c="dimmed">
                    <IconCalendar size={15} />
                    <Text size="xs" c="dimmed">
                      {t('profile.joined')}: {formatDate(profile.created_at)}
                    </Text>
                  </Group>
                ) : null}
              </Group>
            </Stack>
          ) : null}
        </Card>

        <Grid gap="lg" align="flex-start">
          <Grid.Col span={{ base: 12, md: 4 }}>
            <ProfileBadgesCard userId={isMe ? undefined : profile.user_id} />
          </Grid.Col>

          <Grid.Col span={{ base: 12, md: 8 }}>
            <Stack
              component="section"
              aria-label={
                activeTab === 'sessions'
                  ? t('profile.tabSessions')
                  : t('social.profilePosts')
              }
              gap="md"
            >
              <Group justify="space-between" align="center" wrap="wrap" gap="sm">
                <Title order={2} size="h4">
                  {activeTab === 'sessions'
                    ? t('profile.tabSessions')
                    : `${t('profile.userPosts')} (${posts.length})`}
                </Title>
                <SegmentedControl
                  size="sm"
                  aria-label={t('profile.title')}
                  value={activeTab}
                  onChange={(value) => {
                    const next = new URLSearchParams(searchParams)
                    if (value === 'sessions') {
                      next.set('tab', 'sessions')
                    } else {
                      next.set('tab', 'posts')
                    }
                    setSearchParams(next, { replace: true })
                  }}
                  data={[
                    { value: 'posts', label: t('profile.tabPosts') },
                    { value: 'sessions', label: t('profile.tabSessions') },
                  ]}
                />
              </Group>

              {activeTab === 'sessions' ? (
                <Suspense
                  fallback={
                    <Center py="md">
                      <Loader size="sm" color="brand" />
                    </Center>
                  }
                >
                  <LazyProfileProposedSessions userId={targetId} />
                </Suspense>
              ) : (
                <>
                  {postsQuery.isPending || postsQuery.isError ? (
                    <QueryFeedback
                      pending={postsQuery.isPending}
                      error={postsQuery.error}
                      onRetry={postsQuery.refetch}
                    />
                  ) : posts.length > 0 ? (
                    <Stack gap="md">
                      {posts.map((p) => (
                        <PostCard
                          key={p.post_id}
                          post={p}
                          currentUserAvatar={
                            currentUser?.avatar_url || undefined
                          }
                          currentUserName={
                            currentUser?.fullName || t('social.you', 'Bạn')
                          }
                        />
                      ))}
                    </Stack>
                  ) : (
                    <Paper withBorder p="xl">
                      <Text size="sm" c="dimmed" ta="center">
                        {t('profile.noPosts')}
                      </Text>
                    </Paper>
                  )}

                  <LoadMore query={postsQuery} />
                </>
              )}
            </Stack>
          </Grid.Col>
        </Grid>

        {isMe && isEditOpen ? (
          <Suspense fallback={null}>
            <LazyEditProfileModal
              isOpen
              profile={profile}
              onClose={() => setIsEditOpen(false)}
            />
          </Suspense>
        ) : null}

        {isReportOpen ? (
          <Suspense fallback={null}>
            <LazyReportModal
              isOpen
              targetType="USER"
              targetId={profile.user_id}
              onClose={() => setIsReportOpen(false)}
            />
          </Suspense>
        ) : null}
      </Stack>
    </Container>
  )
}
