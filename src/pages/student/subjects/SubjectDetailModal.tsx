import { useState } from 'react'
import { Badge, Group, Modal, Paper, Stack, Tabs, Text } from '@mantine/core'
import { IconListDetails, IconVideo } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import { AcademicFeedback } from '@/components/academic/AcademicFeedback'
import { LoadMore } from '@/components/social/LoadMore'
import { PostCard } from '@/components/social/PostCard'
import { useSubjectTopicsQuery } from '@/queries/useCourseQuery'
import { useInfiniteVideoPostsQuery } from '@/queries/usePostsQuery'
import type { PostResponseDto, SubjectResponse, VideoPostItemDto } from '@/types'

export interface SubjectDetailModalProps {
  subject: SubjectResponse | null
  onClose: () => void
}

type DetailTab = 'topics' | 'videos'

function toPostResponseDto(item: VideoPostItemDto): PostResponseDto {
  return {
    ...item,
    post_type: 'LEARNING_VIDEO',
  }
}

function SubjectTopicsPanel({
  query,
}: Readonly<{
  query: ReturnType<typeof useSubjectTopicsQuery>
}>) {
  const { t } = useTranslation('academic')
  const topics = query.data ?? []

  if (query.isPending) {
    return <AcademicFeedback pending />
  }
  if (query.isError) {
    return <AcademicFeedback error={query.error} onRetry={query.refetch} />
  }
  if (topics.length === 0) {
    return <AcademicFeedback empty={t('subjects.detail.emptyTopics')} />
  }

  return (
    <Stack gap="xs">
      {topics.map((topic, index) => (
        <Paper key={topic.id ?? `${topic.name ?? 'topic'}-${index}`} withBorder p="sm">
          <Group justify="space-between" gap="xs" wrap="wrap">
            <Text size="sm" fw={500}>
              {topic.name}
            </Text>
            {topic.active === false ? (
              <Badge color="neutral" variant="outline" size="xs">
                {t('subjects.detail.inactiveTopic')}
              </Badge>
            ) : null}
          </Group>
        </Paper>
      ))}
    </Stack>
  )
}

function SubjectVideosPanel({
  query,
}: Readonly<{
  query: ReturnType<typeof useInfiniteVideoPostsQuery>
}>) {
  const { t } = useTranslation('academic')
  const videoPosts = (query.data?.pages ?? []).flatMap((page) => page.items ?? [])

  if (query.isPending) {
    return <AcademicFeedback pending />
  }
  if (query.isError) {
    return <AcademicFeedback error={query.error} onRetry={query.refetch} />
  }
  if (videoPosts.length === 0) {
    return <AcademicFeedback empty={t('subjects.detail.emptyVideos')} />
  }

  return (
    <Stack gap="md">
      {videoPosts.map((item, index) => (
        <PostCard key={item.post_id ?? `video-${index}`} post={toPostResponseDto(item)} />
      ))}
      <LoadMore query={query} />
    </Stack>
  )
}

export function SubjectDetailModal({ subject, onClose }: Readonly<SubjectDetailModalProps>) {
  const { t } = useTranslation('academic')
  const [activeTab, setActiveTab] = useState<DetailTab>('topics')
  const opened = Boolean(subject?.subject_id)
  const subjectId = subject?.subject_id

  const topicsQuery = useSubjectTopicsQuery(subjectId, opened)
  const videosQuery = useInfiniteVideoPostsQuery(subjectId, 10, opened && activeTab === 'videos')

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={t('subjects.detail.title', { name: subject?.name ?? '' })}
      size="lg"
      centered
      closeButtonProps={{ 'aria-label': t('close') }}
    >
      <Tabs
        value={activeTab}
        onChange={(value) => {
          if (value === 'topics' || value === 'videos') {
            setActiveTab(value)
          }
        }}
        color="brand"
      >
        <Tabs.List>
          <Tabs.Tab
            value="topics"
            leftSection={<IconListDetails size={16} stroke={1.5} aria-hidden="true" />}
          >
            {t('subjects.detail.tabTopics')}
          </Tabs.Tab>
          <Tabs.Tab
            value="videos"
            leftSection={<IconVideo size={16} stroke={1.5} aria-hidden="true" />}
          >
            {t('subjects.detail.tabVideos')}
          </Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="topics" pt="md">
          <SubjectTopicsPanel query={topicsQuery} />
        </Tabs.Panel>

        <Tabs.Panel value="videos" pt="md">
          <SubjectVideosPanel query={videosQuery} />
        </Tabs.Panel>
      </Tabs>
    </Modal>
  )
}
