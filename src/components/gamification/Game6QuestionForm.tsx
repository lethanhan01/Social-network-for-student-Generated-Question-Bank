import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Alert, Box, Button, Checkbox, Group, List, Paper, Stack, Text } from '@mantine/core'
import { IconAlertCircle } from '@tabler/icons-react'
import { useSubmitGame6Mutation } from '@/hooks/queries/useGamificationQuery'
import { toast } from '@/lib/toast'
import { getApiError } from '@/lib/api-error'
import { formatDateTime } from '@/utils/date'
import type { Game6ActiveSessionResponse } from '@/types'

interface Game6QuestionFormProps {
  session: Game6ActiveSessionResponse
}

export function Game6QuestionForm({ session }: Readonly<Game6QuestionFormProps>) {
  const { t } = useTranslation('gamification')
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<number>>(new Set())
  const [error, setError] = useState<string | null>(null)
  const submitMutation = useSubmitGame6Mutation()
  const questions = session.questions ?? []
  const selectLabel = t('minigames.game6.selectLabel')

  function toggleQuestion(questionId: number, checked: boolean) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (checked) {
        next.add(questionId)
      } else {
        next.delete(questionId)
      }
      return next
    })
    if (error) setError(null)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!session.session_id) return
    if (selectedIds.size === 0) {
      setError(t('minigames.game6.selectRequired'))
      return
    }
    submitMutation.mutate(
      { minigame_session_id: session.session_id, selected_llm_question_ids: [...selectedIds] },
      {
        onSuccess: () => {
          toast.success(t('minigames.success'))
          setSelectedIds(new Set())
        },
        onError: (err) => toast.error(t('minigames.error'), { description: getApiError(err) }),
      }
    )
  }

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      noValidate
      aria-label={t('minigames.game6.title')}
    >
      <Stack gap="md">
        <Text size="sm" c="dimmed">
          {t('minigames.game6.hint')}
        </Text>

        <Stack gap="sm">
          {questions.map((question, index) => {
            const questionId = question.question_id ?? 0
            const questionLabel = t('minigames.game6.questionLabel', { index: index + 1 })
            return (
              <Paper key={questionId} withBorder radius="md" p="md">
                <Stack gap="xs">
                  <Text size="xs" fw={600} c="brand">
                    {questionLabel}
                  </Text>
                  <Text size="sm">{question.content}</Text>
                  {(question.options ?? []).length > 0 ? (
                    <List listStyleType="none" spacing={4} size="sm">
                      {(question.options ?? []).map((option) => (
                        <List.Item key={option.key ?? option.text}>
                          <Text component="span" size="sm" fw={600}>
                            {option.key}.
                          </Text>{' '}
                          <Text component="span" size="sm" c="dimmed">
                            {option.text}
                          </Text>
                        </List.Item>
                      ))}
                    </List>
                  ) : null}
                  <Checkbox
                    label={selectLabel}
                    aria-label={`${questionLabel}: ${selectLabel}`}
                    checked={selectedIds.has(questionId)}
                    onChange={(event) => toggleQuestion(questionId, event.currentTarget.checked)}
                  />
                </Stack>
              </Paper>
            )
          })}
        </Stack>

        {error ? (
          <Alert
            color="danger"
            variant="light"
            icon={<IconAlertCircle size={16} stroke={1.5} />}
            role="alert"
          >
            {error}
          </Alert>
        ) : null}

        <Group component="footer" justify="space-between" align="center" wrap="wrap" gap="sm">
          <Text size="sm" c="dimmed">
            {t('minigames.game6.selected', { count: selectedIds.size })}
            {session.end_time
              ? ` · ${t('minigames.game6.endsAt', { date: formatDateTime(session.end_time) })}`
              : null}
          </Text>
          <Button type="submit" color="brand" loading={submitMutation.isPending}>
            {t('minigames.submit')}
          </Button>
        </Group>
      </Stack>
    </Box>
  )
}
