import { lazy, Suspense, useState } from 'react'
import {
  Button,
  Container,
  Group,
  Paper,
  ScrollArea,
  Select,
  Stack,
  Tabs,
  Text,
  Title,
} from '@mantine/core'
import { IconPlus } from '@tabler/icons-react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { AcademicFeedback } from '@/components/academic/AcademicFeedback'
import { useAcademicSessionsQuery } from '@/queries/useAcademicQuery'
import { useEnrolledSubjectsQuery } from '@/queries/useSessionsQuery'
import { matchesSessionFilter, positiveId, type AcademicSession } from '@/types/academic.types'
import { ProposalCard } from './ProposalCard'

const LazyProposalDetailModal = lazy(() =>
  import('./ProposalDetailModal').then((m) => ({ default: m.ProposalDetailModal }))
)
const LazyProposalComposer = lazy(() =>
  import('./ProposalComposer').then((m) => ({ default: m.ProposalComposer }))
)

const FILTERS = ['ALL', 'PENDING', 'REVIEWING', 'APPROVED', 'REJECTED', 'RESOLVED'] as const

function ProposalsListSection({
  isPending,
  isError,
  error,
  onRetry,
  visible,
  hasNextPage,
  isFetchingNextPage,
  onFetchNextPage,
  onOpenSession,
}: Readonly<{
  isPending: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
  visible: AcademicSession[]
  hasNextPage: boolean
  isFetchingNextPage: boolean
  onFetchNextPage: () => void
  onOpenSession: (id: number) => void
}>) {
  const { t } = useTranslation('academic')

  if (isPending) {
    return <AcademicFeedback pending />
  }
  if (isError) {
    return <AcademicFeedback error={error} onRetry={onRetry} />
  }

  return (
    <Stack component="section" gap="md" aria-label={t('proposals.history')}>
      {visible.length === 0 ? (
        <AcademicFeedback empty={t('proposals.empty')} />
      ) : (
        visible.map((session) => (
          <ProposalCard key={session.session_id} session={session} onOpen={onOpenSession} />
        ))
      )}
      {hasNextPage ? (
        <Button
          variant="default"
          fullWidth
          loading={isFetchingNextPage}
          onClick={onFetchNextPage}
        >
          {t('loadMore')}
        </Button>
      ) : null}
    </Stack>
  )
}

export default function ProposalsPage() {
  const { t } = useTranslation('academic')
  const [params, setParams] = useSearchParams()
  const status = FILTERS.find((value) => value === params.get('status')) ?? 'ALL'
  const subjectId = positiveId(params.get('subjectId'))
  const selectedId = positiveId(params.get('session'))
  const [creating, setCreating] = useState(false)
  const sessions = useAcademicSessionsQuery(status === 'ALL' ? undefined : status)
  const enrolled = useEnrolledSubjectsQuery()
  const all: AcademicSession[] = sessions.data?.pages.flatMap((page) => page.contents ?? []) ?? []
  const visible = all.filter(
    (session) =>
      (!subjectId || session.subject_id === subjectId) && matchesSessionFilter(session, status)
  )

  function update(key: string, value?: string) {
    setParams((previous) => {
      const next = new URLSearchParams(previous)
      if (value) next.set(key, value)
      else next.delete(key)
      return next
    })
  }

  return (
    <Container size="lg" px={0}>
      <Stack gap="lg">
        <Group component="header" justify="space-between" align="flex-end" wrap="wrap" gap="md">
          <Stack gap={4}>
            <Text size="xs" fw={600} c="brand" tt="uppercase">
              {t('hub')}
            </Text>
            <Title order={1} size="h2">
              {t('proposals.title')}
            </Title>
            <Text size="sm" c="dimmed">
              {t('proposals.subtitle')}
            </Text>
          </Stack>

          <Button
            color="brand"
            leftSection={<IconPlus size={16} stroke={1.5} aria-hidden="true" />}
            onClick={() => setCreating(true)}
          >
            {t('proposals.create')}
          </Button>
        </Group>

        <Paper component="section" withBorder p="sm">
          <Stack gap="sm">
            <Tabs
              value={status}
              onChange={(value) => {
                if (value) update('status', value)
              }}
              variant="pills"
              color="brand"
            >
              <ScrollArea type="auto" offsetScrollbars={false}>
                <Tabs.List aria-label={t('proposals.filters')}>
                  {FILTERS.map((value) => (
                    <Tabs.Tab key={value} value={value}>
                      {t(`status.${value}`)}
                    </Tabs.Tab>
                  ))}
                </Tabs.List>
              </ScrollArea>
            </Tabs>

            <Select
              aria-label={t('subjects.filter')}
              value={subjectId ? String(subjectId) : null}
              placeholder={t('subjects.all')}
              clearable
              onChange={(value) => update('subjectId', value ?? undefined)}
              data={(enrolled.data ?? [])
                .filter((subject) => subject.subject_id)
                .map((subject) => ({
                  value: String(subject.subject_id),
                  label: `${subject.code} · ${subject.name}`,
                }))}
            />
          </Stack>
        </Paper>

        <ProposalsListSection
          isPending={sessions.isPending}
          isError={sessions.isError}
          error={sessions.error}
          onRetry={sessions.refetch}
          visible={visible}
          hasNextPage={Boolean(sessions.hasNextPage)}
          isFetchingNextPage={sessions.isFetchingNextPage}
          onFetchNextPage={() => {
            void sessions.fetchNextPage()
          }}
          onOpenSession={(id) => update('session', String(id))}
        />

        {creating ? (
          <Suspense fallback={null}>
            <LazyProposalComposer subjectId={subjectId} onClose={() => setCreating(false)} />
          </Suspense>
        ) : null}

        {selectedId ? (
          <Suspense fallback={null}>
            <LazyProposalDetailModal
              key={selectedId}
              sessionId={selectedId}
              onClose={() => update('session')}
              summary={all.find((session) => session.session_id === selectedId)}
            />
          </Suspense>
        ) : null}
      </Stack>
    </Container>
  )
}
