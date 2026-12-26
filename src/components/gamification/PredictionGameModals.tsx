import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Alert,
  Box,
  Button,
  Group,
  Modal,
  NumberInput,
  Select,
  Skeleton,
  Stack,
  Text,
} from '@mantine/core'
import { schemaResolver, useForm } from '@mantine/form'
import { IconAlertCircle } from '@tabler/icons-react'
import { z } from 'zod'
import {
  useGame1ClassesQuery,
  usePredictGame1Mutation,
  usePredictGame2Mutation,
  usePredictGame4Mutation,
  useSubjectListQuery,
} from '@/queries/useGamificationQuery'
import { useAcademicSessionsQuery } from '@/queries/useAcademicQuery'
import { toast } from '@/lib/toast'
import { getApiError } from '@/lib/api-error'
import { NumberPredictionModal } from './NumberPredictionModal'

interface PredictionGameModalProps {
  open: boolean
  onClose: () => void
}

interface Game2FormValues {
  sessionId: string
  predictedLlmCount: number | string
  predictedHumanCount: number | string
}

function usePredictionToasts() {
  const { t } = useTranslation('gamification')
  return {
    onSuccess: () => toast.success(t('minigames.success')),
    onError: (error: unknown) =>
      toast.error(t('minigames.error'), { description: getApiError(error) }),
  }
}

export function Game1Modal({ open, onClose }: Readonly<PredictionGameModalProps>) {
  const { t } = useTranslation('gamification')
  const classesQuery = useGame1ClassesQuery(open)
  const predictMutation = usePredictGame1Mutation()
  const toasts = usePredictionToasts()

  const options = (classesQuery.data ?? []).map((courseClass) => ({
    value: String(courseClass.course_class_id),
    label: [courseClass.class_code, courseClass.subject_name].filter(Boolean).join(' · '),
    description: courseClass.already_predicted
      ? t('minigames.game1.alreadyPredicted', { count: courseClass.predicted_count ?? 0 })
      : courseClass.lecturer_name,
    disabled: Boolean(courseClass.already_predicted),
  }))

  return (
    <NumberPredictionModal
      open={open}
      onClose={onClose}
      formId="game1-prediction-form"
      title={t('minigames.game1.title')}
      description={t('minigames.game1.description')}
      targetLabel={t('minigames.game1.classLabel')}
      targetPlaceholder={t('minigames.game1.classPlaceholder')}
      targetRequiredMessage={t('minigames.game1.classRequired')}
      valueLabel={t('minigames.game1.countLabel')}
      valueInvalidMessage={t('minigames.game1.countInvalid')}
      options={options}
      optionsLoading={classesQuery.isLoading}
      emptyMessage={t('minigames.game1.noClasses')}
      submitting={predictMutation.isPending}
      onSubmit={(courseClassId, predictedCount, done) => {
        predictMutation.mutate(
          { course_class_id: courseClassId, predicted_count: predictedCount },
          {
            onSuccess: () => {
              toasts.onSuccess()
              done()
            },
            onError: toasts.onError,
          }
        )
      }}
    />
  )
}

export function Game2Modal({ open, onClose }: Readonly<PredictionGameModalProps>) {
  const { t } = useTranslation('gamification')
  const { t: tCommon } = useTranslation('common')
  const sessionsQuery = useAcademicSessionsQuery('PENDING', open)
  const predictMutation = usePredictGame2Mutation()
  const toasts = usePredictionToasts()

  const options = useMemo(() => {
    const sessions = (sessionsQuery.data?.pages ?? []).flatMap((page) => page.contents ?? [])
    return sessions
      .filter((session): session is typeof session & { session_id: number } =>
        session.session_id != null
      )
      .map((session) => ({
        value: String(session.session_id),
        label:
          [session.title, session.subject_name].filter(Boolean).join(' · ') ||
          `#${session.session_id}`,
      }))
  }, [sessionsQuery.data?.pages])

  const schema = useMemo(() => {
    const countError = t('minigames.game2.countInvalid')
    const countSchema = z.preprocess(
      (value) => (value === '' || value === null || value === undefined ? undefined : value),
      z.coerce.number({ error: countError }).int(countError).min(0, countError)
    )

    return z.object({
      sessionId: z.preprocess(
        (value) => (typeof value === 'string' ? value : ''),
        z.string().min(1, t('minigames.game2.sessionRequired'))
      ),
      predictedLlmCount: countSchema,
      predictedHumanCount: countSchema,
    })
  }, [t])

  const form = useForm<Game2FormValues>({
    mode: 'uncontrolled',
    initialValues: {
      sessionId: '',
      predictedLlmCount: '',
      predictedHumanCount: '',
    },
    validate: schemaResolver(schema, { sync: true }),
  })

  function handleClose() {
    form.reset()
    onClose()
  }

  function handleSubmit(values: Game2FormValues) {
    predictMutation.mutate(
      {
        session_id: Number(values.sessionId),
        predicted_llm_count: Number(values.predictedLlmCount),
        predicted_human_count: Number(values.predictedHumanCount),
      },
      {
        onSuccess: () => {
          toasts.onSuccess()
          handleClose()
        },
        onError: toasts.onError,
      }
    )
  }

  const actions = (
    <Group justify="flex-end" gap="sm" pt="xs">
      <Button variant="default" onClick={handleClose} disabled={predictMutation.isPending}>
        {t('minigames.cancel')}
      </Button>
      <Button
        type="submit"
        form="game2-prediction-form"
        color="brand"
        loading={predictMutation.isPending}
        disabled={sessionsQuery.isLoading || options.length === 0}
      >
        {t('minigames.submit')}
      </Button>
    </Group>
  )

  function renderBody() {
    if (sessionsQuery.isLoading) {
      return (
        <Stack gap="md">
          <Stack gap="sm">
            <Skeleton height={36} radius="sm" />
            <Skeleton height={36} radius="sm" />
            <Skeleton height={36} radius="sm" />
          </Stack>
          {actions}
        </Stack>
      )
    }

    if (options.length === 0) {
      return (
        <Stack gap="md">
          <Alert
            color="warning"
            variant="light"
            icon={<IconAlertCircle size={18} stroke={1.5} />}
          >
            <Text size="sm">{t('minigames.game2.noPendingSessions')}</Text>
          </Alert>
          {actions}
        </Stack>
      )
    }

    return (
      <Box
        component="form"
        id="game2-prediction-form"
        onSubmit={form.onSubmit(handleSubmit)}
        noValidate
        aria-label={t('minigames.game2.title')}
      >
        <Stack gap="md">
          <Select
            label={t('minigames.game2.sessionLabel')}
            placeholder={t('minigames.game2.sessionPlaceholder')}
            withAsterisk
            allowDeselect={false}
            data={options}
            key={form.key('sessionId')}
            {...form.getInputProps('sessionId')}
          />
          <NumberInput
            label={t('minigames.game2.llmCountLabel')}
            withAsterisk
            min={0}
            step={1}
            allowDecimal={false}
            key={form.key('predictedLlmCount')}
            {...form.getInputProps('predictedLlmCount')}
          />
          <NumberInput
            label={t('minigames.game2.humanCountLabel')}
            withAsterisk
            min={0}
            step={1}
            allowDecimal={false}
            key={form.key('predictedHumanCount')}
            {...form.getInputProps('predictedHumanCount')}
          />
          {actions}
        </Stack>
      </Box>
    )
  }

  return (
    <Modal
      opened={open}
      onClose={handleClose}
      title={t('minigames.game2.title')}
      size="md"
      centered
      closeButtonProps={{ 'aria-label': tCommon('button.close') }}
    >
      <Stack gap="md">
        <Text size="sm" c="dimmed">
          {t('minigames.game2.description')}
        </Text>
        {renderBody()}
      </Stack>
    </Modal>
  )
}

export function Game4Modal({ open, onClose }: Readonly<PredictionGameModalProps>) {
  const { t } = useTranslation('gamification')
  const subjectsQuery = useSubjectListQuery(open)
  const predictMutation = usePredictGame4Mutation()
  const toasts = usePredictionToasts()

  const options = (subjectsQuery.data ?? []).map((subject) => ({
    value: String(subject.subject_id),
    label: [subject.code, subject.name].filter(Boolean).join(' · '),
  }))

  return (
    <NumberPredictionModal
      open={open}
      onClose={onClose}
      formId="game4-prediction-form"
      title={t('minigames.game4.title')}
      description={t('minigames.game4.description')}
      targetLabel={t('minigames.game4.subjectLabel')}
      targetPlaceholder={t('minigames.game4.subjectPlaceholder')}
      targetRequiredMessage={t('minigames.game4.subjectRequired')}
      valueLabel={t('minigames.game4.sizeLabel')}
      valueInvalidMessage={t('minigames.game4.sizeInvalid')}
      options={options}
      optionsLoading={subjectsQuery.isLoading}
      emptyMessage={t('minigames.game4.noSubjects')}
      submitting={predictMutation.isPending}
      onSubmit={(subjectId, predictedBankSize, done) => {
        predictMutation.mutate(
          { subject_id: subjectId, predicted_bank_size: predictedBankSize },
          {
            onSuccess: () => {
              toasts.onSuccess()
              done()
            },
            onError: toasts.onError,
          }
        )
      }}
    />
  )
}
