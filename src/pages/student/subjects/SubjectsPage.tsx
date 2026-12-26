import { useState } from 'react'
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
import type { SubjectResponse } from '@/types'

export default function SubjectsPage() {
  const { t } = useTranslation('academic')
  const [params, setParams] = useSearchParams()
  const [selectedSubject, setSelectedSubject] = useState<SubjectResponse | null>(null)
  const subjects = useSubjectsQuery()
  const enrolled = useEnrolledSubjectsQuery()
  const mine = params.get('tab') === 'mine'
  const search = params.get('q') ?? ''
  const active = mine ? enrolled : subjects
  const enrolledIds = new Set((enrolled.data ?? []).map((subject) => subject.subject_id))
  const filtered = (active.data ?? []).filter((subject) =>
    `${subject.code ?? ''} ${subject.name ?? ''}`
      .toLocaleLowerCase()
      .includes(search.trim().toLocaleLowerCase())
  )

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
              value={search}
              onChange={(event) => update('q', event.currentTarget.value)}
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

        {active.isPending ? (
          <AcademicFeedback pending />
        ) : active.isError ? (
          <AcademicFeedback error={active.error} onRetry={active.refetch} />
        ) : filtered.length === 0 ? (
          <AcademicFeedback empty={t('subjects.empty')} />
        ) : (
          <SimpleGrid
            component="section"
            aria-label={t('subjects.title')}
            cols={{ base: 1, sm: 2 }}
            spacing="md"
          >
            {filtered.map((subject) => {
              const isEnrolled = enrolledIds.has(subject.subject_id)
              return (
                <Card
                  component="article"
                  key={subject.subject_id ?? subject.code}
                  withBorder
                  padding="lg"
                >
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
                            onClick={() => setSelectedSubject(subject)}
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
            })}
          </SimpleGrid>
        )}
      </Stack>

      <SubjectDetailModal
        key={selectedSubject?.subject_id ?? 'closed'}
        subject={selectedSubject}
        onClose={() => setSelectedSubject(null)}
      />
    </Container>
  )
}
