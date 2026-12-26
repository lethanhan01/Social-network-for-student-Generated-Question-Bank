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

export function SubjectDetailModal({ subject, onClose }: Readonly<SubjectDetailModalProps>) {
  const { t } = useTranslation('academic')
  const [activeTab, setActiveTab] = useState<DetailTab>('topics')
  const opened = Boolean(subject?.subject_id)
  const subjectId = subject?.subject_id

  const topicsQuery = useSubjectTopicsQuery(subjectId, opened)
  const videosQuery = useInfiniteVideoPostsQuery(subjectId, 10, opened && activeTab === 'videos')

  const topics = topicsQuery.data ?? []
  const videoPosts = (videosQuery.data?.pages ?? []).flatMap((page) => page.items ?? [])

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
          {topicsQuery.isPending ? (
            <AcademicFeedback pending />
          ) : topicsQuery.isError ? (
            <AcademicFeedback error={topicsQuery.error} onRetry={topicsQuery.refetch} />
          ) : topics.length === 0 ? (
            <AcademicFeedback empty={t('subjects.detail.emptyTopics')} />
          ) : (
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
          )}
        </Tabs.Panel>

        <Tabs.Panel value="videos" pt="md">
          {videosQuery.isPending ? (
            <AcademicFeedback pending />
          ) : videosQuery.isError ? (
            <AcademicFeedback error={videosQuery.error} onRetry={videosQuery.refetch} />
          ) : videoPosts.length === 0 ? (
            <AcademicFeedback empty={t('subjects.detail.emptyVideos')} />
          ) : (
            <Stack gap="md">
              {videoPosts.map((item, index) => (
                <PostCard key={item.post_id ?? `video-${index}`} post={toPostResponseDto(item)} />
              ))}
              <LoadMore query={videosQuery} />
            </Stack>
          )}
        </Tabs.Panel>
      </Tabs>
    </Modal>
  )
}
