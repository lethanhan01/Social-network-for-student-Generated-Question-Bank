import { Badge, Button, Group, Paper, Progress, Stack, ThemeIcon, Title } from '@mantine/core'
import {
  IconHistory,
  IconList,
  IconPlayerPlay,
  IconRefresh,
  IconTrophy,
} from '@tabler/icons-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { AcademicFeedback } from '@/components/academic/AcademicFeedback'
import type { PracticeQuestionDto } from '@/types'
import { PracticeQuestion } from './PracticeQuestion'

function PracticeCompletedCard({ onRestart }: Readonly<{ onRestart: () => void }>) {
  const { t } = useTranslation('academic')
  return (
    <Paper component="section" withBorder p="xl">
      <Stack align="center" gap="md">
        <ThemeIcon variant="light" color="success" size={56}>
          <IconTrophy size={28} stroke={1.5} aria-hidden="true" />
        </ThemeIcon>
        <Title order={2} size="h3" ta="center">
          {t('practice.completed')}
        </Title>
        <Group gap="sm" wrap="wrap" justify="center">
          <Button
            color="brand"
            leftSection={<IconRefresh size={16} stroke={1.5} aria-hidden="true" />}
            onClick={onRestart}
          >
            {t('practice.restart')}
          </Button>
          <Button
            component={Link}
            to="/student/practice"
            variant="default"
            leftSection={<IconList size={16} stroke={1.5} aria-hidden="true" />}
          >
            {t('practice.choose')}
          </Button>
        </Group>
      </Stack>
    </Paper>
  )
}

function ModeToggleButton({
  mode,
  hasHistory,
  onRestart,
  onViewHistory,
}: Readonly<{
  mode: 'practice' | 'history'
  hasHistory: boolean
  onRestart: () => void
  onViewHistory: () => void
}>) {
  const { t } = useTranslation('academic')
  if (!hasHistory) return null
  if (mode === 'history') {
    return (
      <Button
        variant="light"
        color="brand"
        size="xs"
        leftSection={<IconPlayerPlay size={14} stroke={1.5} aria-hidden="true" />}
        onClick={onRestart}
      >
        {t('practice.newAttempt')}
      </Button>
    )
  }
  return (
    <Button
      variant="subtle"
      color="neutral"
      size="xs"
      leftSection={<IconHistory size={14} stroke={1.5} aria-hidden="true" />}
      onClick={onViewHistory}
    >
      {t('practice.viewHistory')}
    </Button>
  )
}

function PracticeProgressBar({
  current,
  total,
  mode,
  hasHistory,
  onRestart,
  onViewHistory,
}: Readonly<{
  current: number
  total: number
  mode: 'practice' | 'history'
  hasHistory: boolean
  onRestart: () => void
  onViewHistory: () => void
}>) {
  const { t } = useTranslation('academic')
  const progressValue = total > 0 ? Math.round((current / total) * 100) : 0
  const label = t('practice.progress', { current, total })

  return (
    <Paper withBorder p="md">
      <Stack gap="xs">
        <Group justify="space-between" wrap="wrap" gap="xs">
          <Group gap="xs">
            <Badge variant="light" color="brand" size="md">
              {label}
            </Badge>
            {mode === 'history' ? (
              <Badge variant="light" color="neutral" size="sm">
                {t('practice.historyMode')}
              </Badge>
            ) : null}
          </Group>
          <Group gap="xs">
            <ModeToggleButton
              mode={mode}
              hasHistory={hasHistory}
              onRestart={onRestart}
              onViewHistory={onViewHistory}
            />
            <Button
              component={Link}
              to="/student/practice"
              variant="subtle"
              color="neutral"
              size="xs"
              leftSection={<IconList size={14} stroke={1.5} aria-hidden="true" />}
            >
              {t('practice.choose')}
            </Button>
          </Group>
        </Group>
        <Progress value={progressValue} color="brand" size="sm" aria-label={label} />
      </Stack>
    </Paper>
  )
}

export function PracticeSessionBody({
  sessionId,
  questions,
  current,
  index,
  mode,
  runKey,
  isPending,
  isError,
  error,
  isCompleted,
  hasHistory,
  onRetry,
  onRestart,
  onViewHistory,
  onGoToQuestion,
}: Readonly<{
  sessionId: number
  questions: PracticeQuestionDto[]
  current: PracticeQuestionDto | undefined
  index: number
  mode: 'practice' | 'history'
  runKey: number
  isPending: boolean
  isError: boolean
  error: unknown
  isCompleted: boolean
  hasHistory: boolean
  onRetry: () => void
  onRestart: () => void
  onViewHistory: () => void
  onGoToQuestion: (nextIndex: number, completed?: boolean) => void
}>) {
  const { t } = useTranslation('academic')

  if (isPending) return <AcademicFeedback pending />
  if (isError) return <AcademicFeedback error={error} onRetry={onRetry} />
  if (!current && isCompleted) return <PracticeCompletedCard onRestart={onRestart} />
  if (!current) {
    const emptyKey = questions.length > 0 ? 'practice.invalid' : 'practice.empty'
    return (
      <Stack component="section" gap="md">
        <AcademicFeedback empty={t(emptyKey)} />
        {questions.length > 0 ? (
          <Group>
            <Button
              color="brand"
              leftSection={<IconRefresh size={16} stroke={1.5} aria-hidden="true" />}
              onClick={onRestart}
            >
              {t('practice.restart')}
            </Button>
          </Group>
        ) : null}
      </Stack>
    )
  }

  const handlePrev = index > 0 ? () => onGoToQuestion(index - 1) : undefined

  return (
    <Stack component="section" gap="md">
      <PracticeProgressBar
        current={index + 1}
        total={questions.length}
        mode={mode}
        hasHistory={hasHistory}
        onRestart={onRestart}
        onViewHistory={onViewHistory}
      />
      <PracticeQuestion
        key={`${sessionId}-${mode}-${runKey}-${index}-${current.question_id}-${current.updated_at}`}
        question={current}
        sessionId={sessionId}
        questionIndex={index}
        mode={mode}
        onPrev={handlePrev}
        onNext={() => onGoToQuestion(index + 1, index + 1 === questions.length)}
      />
    </Stack>
  )
}
