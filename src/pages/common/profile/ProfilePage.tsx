import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Alert,
  Avatar,
  Badge,
  Box,
  Button,
  Card,
  Container,
  Divider,
  Grid,
  Group,
  Image,
  Loader,
  Paper,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import {
  IconBook,
  IconCalendar,
  IconEdit,
  IconSchool,
} from '@tabler/icons-react'
import { useAuthStore } from '@/stores/authStore'
import {
  useMyProfileQuery,
  useUserProfileQuery,
} from '@/hooks/queries/useProfileQuery'
import { useInfiniteUserPostsQuery } from '@/hooks/queries/usePostsQuery'
import { LoadMore } from '@/components/social/LoadMore'
import { PostCard } from '@/components/social/PostCard'
import { ReportModal } from '@/components/social/ReportPostModal'
import { QueryFeedback } from '@/components/social/QueryFeedback'
import { formatDate } from '@/utils/date'
import { ProfileActions } from './ProfileActions'
import { EditProfileModal } from './EditProfileModal'
import { ProfileBadgesCard } from './ProfileBadgesCard'
import typography from '@/styles/typography.module.css'
import classes from './ProfilePage.module.css'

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

  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isReportOpen, setIsReportOpen] = useState(false)

  const userProfileQuery = useUserProfileQuery(routeId ?? 0)
  const profileQuery = isMe ? myProfileQuery : userProfileQuery
  const profile = profileQuery.data

  const targetId = profile?.user_id ?? 0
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
        <Paper withBorder radius="md" p="xl">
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
        <Card component="section" withBorder radius="lg" padding="lg">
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
                radius={96}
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
              aria-label={t('social.profilePosts')}
              gap="md"
            >
              <Title order={2} size="h4">
                {t('profile.userPosts')} ({posts.length})
              </Title>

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
                      currentUserAvatar={currentUser?.avatar_url || undefined}
                      currentUserName={
                        currentUser?.fullName || t('social.you', 'Bạn')
                      }
                    />
                  ))}
                </Stack>
              ) : (
                <Paper withBorder radius="md" p="xl">
                  <Text size="sm" c="dimmed" ta="center">
                    {t('profile.noPosts')}
                  </Text>
                </Paper>
              )}

              <LoadMore query={postsQuery} />
            </Stack>
          </Grid.Col>
        </Grid>

        {isMe && isEditOpen ? (
          <EditProfileModal
            isOpen
            profile={profile}
            onClose={() => setIsEditOpen(false)}
          />
        ) : null}

        <ReportModal
          isOpen={isReportOpen}
          targetType="USER"
          targetId={profile.user_id}
          onClose={() => setIsReportOpen(false)}
        />
      </Stack>
    </Container>
  )
}
