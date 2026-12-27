import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import {
  Badge,
  Button,
  Card,
  Container,
  Divider,
  Group,
  Paper,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  ThemeIcon,
  Title,
} from '@mantine/core'
import {
  IconBook,
  IconListDetails,
  IconPencil,
  IconPlayerPlay,
  IconSearch,
} from '@tabler/icons-react'
import { Link, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { AcademicFeedback } from '@/components/academic/AcademicFeedback'
import { useSubjectsQuery } from '@/queries/useAcademicQuery'
import { useEnrolledSubjectsQuery } from '@/queries/useSessionsQuery'
import { SubjectDetailModal } from './SubjectDetailModal'
import { useDebounceValue } from '@/hooks/useDebounce'
import { createVietnameseMatcher, normalizeSearchQuery } from '@/utils/vietnamese-search'
import type { SubjectResponse } from '@/types'

function SubjectCard({
  subject,
  isEnrolled,
  onSelectSubject,
}: Readonly<{
  subject: SubjectResponse
  isEnrolled: boolean
  onSelectSubject: (subject: SubjectResponse) => void
}>) {
  const { t } = useTranslation('academic')

  return (
    <Card component="article" withBorder padding="lg">
      <Stack gap="md" h="100%">
        <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
          <Group align="flex-start" wrap="nowrap" gap="sm">
            <ThemeIcon variant="light" color="brand" size="lg">
              <IconBook size={20} stroke={1.5} aria-hidden="true" />
            </ThemeIcon>
            <Stack gap={2}>
              <Text size="xs" c="dimmed" fw={500}>
                {subject.code}
              </Text>
              <Title order={2} size="h5">
                {subject.name}
              </Title>
            </Stack>
          </Group>
          {isEnrolled ? (
            <Badge variant="light" color="success" size="sm">
              {t('subjects.enrolled')}
            </Badge>
          ) : null}
        </Group>

        <Stack gap="sm" mt="auto">
          <Divider />
          <Group gap="xs" wrap="wrap">
            {subject.subject_id ? (
              <Button
                component={Link}
                to={`/student/practice?subjectId=${subject.subject_id}`}
                variant="light"
                color="brand"
                size="sm"
                leftSection={<IconPlayerPlay size={16} stroke={1.5} aria-hidden="true" />}
              >
                {t('subjects.practice')}
              </Button>
            ) : null}
            {subject.subject_id ? (
              <Button
                variant="subtle"
                color="brand"
                size="sm"
                leftSection={<IconListDetails size={16} stroke={1.5} aria-hidden="true" />}
                onClick={() => onSelectSubject(subject)}
              >
                {t('subjects.detail.openButton')}
              </Button>
            ) : null}
            {subject.subject_id && isEnrolled ? (
              <Button
                component={Link}
                to={`/student/proposals?subjectId=${subject.subject_id}`}
                variant="subtle"
                color="neutral"
                size="sm"
                leftSection={<IconPencil size={16} stroke={1.5} aria-hidden="true" />}
              >
                {t('subjects.propose')}
              </Button>
            ) : null}
          </Group>
        </Stack>
      </Stack>
    </Card>
  )
}

function SubjectsGridSection({
  isPending,
  isError,
  error,
  onRetry,
  subjects,
  enrolledIds,
  onSelectSubject,
}: Readonly<{
  isPending: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
  subjects: SubjectResponse[]
  enrolledIds: Set<number | undefined>
  onSelectSubject: (subject: SubjectResponse) => void
}>) {
  const { t } = useTranslation('academic')

  if (isPending) {
    return <AcademicFeedback pending />
  }
  if (isError) {
    return <AcademicFeedback error={error} onRetry={onRetry} />
  }
  if (subjects.length === 0) {
    return <AcademicFeedback empty={t('subjects.empty')} />
  }

  return (
    <SimpleGrid
      component="section"
      aria-label={t('subjects.title')}
      cols={{ base: 1, sm: 2 }}
      spacing="md"
    >
      {subjects.map((subject) => (
        <SubjectCard
          key={subject.subject_id ?? subject.code}
          subject={subject}
          isEnrolled={enrolledIds.has(subject.subject_id)}
          onSelectSubject={onSelectSubject}
        />
      ))}
    </SimpleGrid>
  )
}

export default function SubjectsPage() {
  const { t } = useTranslation('academic')
  const [params, setParams] = useSearchParams()
  const [selectedSubject, setSelectedSubject] = useState<SubjectResponse | null>(null)
  const subjects = useSubjectsQuery()
  const enrolled = useEnrolledSubjectsQuery()
  const mine = params.get('tab') === 'mine'
  const urlQ = params.get('q') ?? ''
  const [searchInput, setSearchInput] = useState(urlQ)
  const lastSyncedUrlRef = useRef(urlQ)
  const debouncedSearch = useDebounceValue(searchInput, 300)
  const deferredSearch = useDeferredValue(searchInput)
  const active = mine ? enrolled : subjects
  const enrolledIds = useMemo(
    () => new Set((enrolled.data ?? []).map((subject) => subject.subject_id)),
    [enrolled.data]
  )
  const filtered = useMemo(() => {
    const items = active.data ?? []
    const trimmed = deferredSearch.trim()
    if (!trimmed) return items
    const matches = createVietnameseMatcher(trimmed)
    return items.filter((subject) => matches(`${subject.code ?? ''} ${subject.name ?? ''}`))
  }, [active.data, deferredSearch])

  useEffect(() => {
    if (urlQ !== lastSyncedUrlRef.current) {
      lastSyncedUrlRef.current = urlQ
      setSearchInput(urlQ)
    }
  }, [urlQ])

  useEffect(() => {
    const normalized = normalizeSearchQuery(debouncedSearch)
    if (normalized === lastSyncedUrlRef.current) return
    lastSyncedUrlRef.current = normalized
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        if (normalized) next.set('q', normalized)
        else next.delete('q')
        return next
      },
      { replace: true }
    )
  }, [debouncedSearch, setParams])

  function update(key: string, value: string) {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        next.set(key, value)
        return next
      },
      { replace: true }
    )
  }

  return (
    <Container size="lg" px={0}>
      <Stack gap="lg">
        <Stack component="header" gap={4}>
          <Text size="xs" fw={600} c="brand" tt="uppercase">
            {t('hub')}
          </Text>
          <Title order={1} size="h2">
            {t('subjects.title')}
          </Title>
          <Text size="sm" c="dimmed">
            {t('subjects.subtitle')}
          </Text>
        </Stack>

        <Paper component="section" withBorder p="md">
          <Group justify="space-between" wrap="wrap" gap="sm">
            <TextInput
              flex={1}
              miw={220}
              aria-label={t('subjects.search')}
              placeholder={t('subjects.search')}
              leftSection={<IconSearch size={16} stroke={1.5} aria-hidden="true" />}
              value={searchInput}
              onChange={(event) => setSearchInput(event.currentTarget.value)}
            />
            <SegmentedControl
              size="sm"
              aria-label={t('subjects.filter')}
              value={mine ? 'mine' : 'all'}
              onChange={(value) => update('tab', value)}
              data={[
                { value: 'all', label: t('subjects.all') },
                { value: 'mine', label: t('subjects.mine') },
              ]}
            />
          </Group>
        </Paper>

        {!mine && enrolled.isError ? (
          <AcademicFeedback error={enrolled.error} onRetry={enrolled.refetch} />
        ) : null}

        <SubjectsGridSection
          isPending={active.isPending}
          isError={active.isError}
          error={active.error}
          onRetry={active.refetch}
          subjects={filtered}
          enrolledIds={enrolledIds}
          onSelectSubject={setSelectedSubject}
        />
      </Stack>

      <SubjectDetailModal
        key={selectedSubject?.subject_id ?? 'closed'}
        subject={selectedSubject}
        onClose={() => setSelectedSubject(null)}
      />
    </Container>
  )
}
