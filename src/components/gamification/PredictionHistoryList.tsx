import { useTranslation } from 'react-i18next'
import {
  Alert,
  Badge,
  Button,
  Group,
  Paper,
  Skeleton,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core'
import { IconAlertCircle, IconHistory, IconRefresh } from '@tabler/icons-react'
import { useMyPredictionsQuery } from '@/queries/useGamificationQuery'
import { getApiError } from '@/lib/api-error'
import { formatDateTime } from '@/utils/date'
import type { SemanticColor } from '@/theme'
import type { GamePredictionResponse } from '@/types'
import typography from '@/styles/typography.module.css'

type GameType = NonNullable<GamePredictionResponse['game_type']>
type SummarizedGame =
  'GAME_1_PARTICIPANTS' | 'GAME_4_SUBJECT_BANK_SIZE' | 'GAME_6_LLM_IDENTIFICATION'

const PREDICTION_FIELDS: Record<SummarizedGame, string> = {
  GAME_1_PARTICIPANTS: 'predicted_count',
  GAME_4_SUBJECT_BANK_SIZE: 'predicted_bank_size',
  GAME_6_LLM_IDENTIFICATION: 'selected_llm_question_ids',
}

function isSummarizedGame(gameType: GameType): gameType is SummarizedGame {
  return gameType in PREDICTION_FIELDS
}

function getPredictionValue(prediction: GamePredictionResponse): number | undefined {
  const gameType = prediction.game_type
  if (!gameType || !isSummarizedGame(gameType)) return undefined
  const raw = prediction.prediction_data?.[PREDICTION_FIELDS[gameType]]
  if (Array.isArray(raw)) return raw.length
  return typeof raw === 'number' ? raw : undefined
}

function getGame2Counts(
  prediction: GamePredictionResponse
): { llm: number; human: number } | undefined {
  if (prediction.game_type !== 'GAME_2_APPROVED_QUESTIONS') return undefined
  const llm = prediction.prediction_data?.predicted_llm_count
  const human = prediction.prediction_data?.predicted_human_count
  if (typeof llm !== 'number' && typeof human !== 'number') return undefined
  return {
    llm: typeof llm === 'number' ? llm : 0,
    human: typeof human === 'number' ? human : 0,
  }
}

function getStatusColor(prediction: GamePredictionResponse): SemanticColor {
  if (prediction.status !== 'RESOLVED') return 'warning'
  if (prediction.is_correct === undefined) return 'neutral'
  return prediction.is_correct ? 'success' : 'danger'
}

function PredictionHistoryItem({ prediction }: Readonly<{ prediction: GamePredictionResponse }>) {
  const { t } = useTranslation('gamification')
  const gameType = prediction.game_type
  const value = getPredictionValue(prediction)
  const game2Counts = getGame2Counts(prediction)

  function getPredictionSummary() {
    if (game2Counts) {
      return t('minigames.history.prediction.GAME_2_APPROVED_QUESTIONS', {
        llm: game2Counts.llm,
        human: game2Counts.human,
      })
    }
    if (gameType && isSummarizedGame(gameType) && value !== undefined) {
      return t(`minigames.history.prediction.${gameType}`, { value })
    }
    return null
  }

  function getStatusLabel() {
    if (prediction.status !== 'RESOLVED') return t('minigames.history.status.PENDING')
    if (prediction.is_correct === undefined) return t('minigames.history.status.RESOLVED')
    return prediction.is_correct ? t('minigames.history.correct') : t('minigames.history.wrong')
  }

  const summary = getPredictionSummary()

  return (
    <Paper component="article" withBorder p="md">
      <Group justify="space-between" align="center" wrap="wrap" gap="sm">
        <Stack gap={2} flex={1} miw={0}>
          <Text size="sm" fw={600}>
            {gameType ? t(`minigames.gameType.${gameType}`) : '—'}
          </Text>
          {summary ? (
            <Text size="sm" c="dimmed" className={typography.tabularNums}>
              {summary}
            </Text>
          ) : null}
          <Text size="xs" c="dimmed">
            {t('minigames.history.predictedAt', { date: formatDateTime(prediction.created_at) })}
          </Text>
        </Stack>
        <Badge variant="light" color={getStatusColor(prediction)} size="sm">
          {getStatusLabel()}
        </Badge>
      </Group>
    </Paper>
  )
}

export function PredictionHistoryList({ hideHeader = false }: Readonly<{ hideHeader?: boolean }>) {
  const { t } = useTranslation('gamification')
  const { t: tCommon } = useTranslation('common')
  const historyQuery = useMyPredictionsQuery()
  const predictions = historyQuery.data?.contents ?? []

  function renderBody() {
    if (historyQuery.isLoading) {
      return (
        <Stack gap="sm">
          <Skeleton height={72} />
          <Skeleton height={72} />
          <Skeleton height={72} />
        </Stack>
      )
    }
    if (historyQuery.isError) {
      return (
        <Alert
          color="danger"
          variant="light"
          icon={<IconAlertCircle size={18} stroke={1.5} />}
          role="alert"
        >
          <Group justify="space-between" align="center" wrap="wrap" gap="sm">
            <Text size="sm">{getApiError(historyQuery.error, t('minigames.history.error'))}</Text>
            <Button
              variant="light"
              color="danger"
              size="xs"
              leftSection={<IconRefresh size={14} stroke={1.5} />}
              onClick={() => void historyQuery.refetch()}
            >
              {tCommon('button.retry')}
            </Button>
          </Group>
        </Alert>
      )
    }
    if (predictions.length === 0) {
      return (
        <Paper withBorder p="xl">
          <Stack align="center" gap="xs">
            <ThemeIcon size="xl" variant="light" color="neutral">
              <IconHistory size={22} stroke={1.5} />
            </ThemeIcon>
            <Text size="sm" fw={600} ta="center">
              {t('minigames.history.empty')}
            </Text>
            <Text size="sm" c="dimmed" ta="center">
              {t('minigames.history.emptyDescription')}
            </Text>
          </Stack>
        </Paper>
      )
    }
    return (
      <Stack gap="xs">
        {predictions.map((prediction) => (
          <PredictionHistoryItem
            key={prediction.prediction_id ?? prediction.created_at}
            prediction={prediction}
          />
        ))}
      </Stack>
    )
  }

  if (hideHeader) {
    return renderBody()
  }

  return (
    <Stack component="section" aria-labelledby="prediction-history-heading" gap="sm">
      <Title order={2} size="h4" id="prediction-history-heading">
        {t('minigames.history.title')}
      </Title>
      {renderBody()}
    </Stack>
  )
}
