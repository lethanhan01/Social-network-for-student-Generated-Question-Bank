import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Divider,
  Group,
  Modal,
  NumberInput,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Text,
  TextInput,
} from '@mantine/core'
import { IconAlertCircle } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import { useMyClassesQuery } from '@/queries/useCourseQuery'
import { useGenerateExamMutation } from '@/queries/useExamQuery'
import { getApiError } from '@/lib/api-error'
import { toast } from '@/lib/toast'
import type { GenerateExamRequest, SubjectResponse } from '@/types'
import surfaces from '@/styles/surfaces.module.css'
import { ExamBankSummaryCard } from './ExamBankSummaryCard'

interface GenerateExamModalProps {
  open: boolean
  subjects: SubjectResponse[]
  onGenerated: (examId?: number) => void
  onClose: () => void
}

const DIFFICULTY_FIELDS = [
  { field: 'easy', key: 'EASY' },
  { field: 'medium', key: 'MEDIUM' },
  { field: 'hard', key: 'HARD' },
  { field: 'unclassified', key: 'UNCLASSIFIED' },
] as const

interface FormErrors {
  subjectId?: string
  classIds?: string
  questionCount?: string
  difficulty?: string
}

function parseNumericInput(value: string | number): number {
  if (typeof value === 'number') return value
  if (value === '') return 0
  return Number(value)
}

export function GenerateExamModal({
  open,
  subjects,
  onGenerated,
  onClose,
}: Readonly<GenerateExamModalProps>) {
  const { t } = useTranslation('academic')
  const myClassesQuery = useMyClassesQuery(open)
  const generateMutation = useGenerateExamMutation()

  const [subjectId, setSubjectId] = useState('')
  const [selectedClassIds, setSelectedClassIds] = useState<number[]>([])
  const [title, setTitle] = useState('')
  const [questionCount, setQuestionCount] = useState(20)
  const [shuffleOptions, setShuffleOptions] = useState(true)
  const [includeAnswerKey, setIncludeAnswerKey] = useState(true)
  const [useCustomDifficulty, setUseCustomDifficulty] = useState(false)
  const [difficultyPct, setDifficultyPct] = useState({
    easy: 30,
    medium: 40,
    hard: 20,
    unclassified: 10,
  })
  const [errors, setErrors] = useState<FormErrors>({})

  const parsedSubjectId = Number(subjectId)
  const eligibleClasses = useMemo(
    () =>
      (myClassesQuery.data ?? []).filter(
        (cls) => cls.subject_id === parsedSubjectId && cls.course_class_id != null
      ),
    [myClassesQuery.data, parsedSubjectId]
  )
  const eligibleClassIdSet = useMemo(
    () => new Set(eligibleClasses.map((cls) => cls.course_class_id!)),
    [eligibleClasses]
  )
  const validSelectedClassIds = useMemo(
    () => selectedClassIds.filter((id) => eligibleClassIdSet.has(id)),
    [selectedClassIds, eligibleClassIdSet]
  )
  const validSelectedClassIdSet = useMemo(
    () => new Set(validSelectedClassIds),
    [validSelectedClassIds]
  )
  const difficultySum =
    difficultyPct.easy + difficultyPct.medium + difficultyPct.hard + difficultyPct.unclassified

  const subjectOptions = useMemo(
    () =>
      subjects
        .filter((item) => item.subject_id != null)
        .map((item) => ({
          value: String(item.subject_id),
          label: `${item.code ?? ''} · ${item.name ?? ''}`.trim(),
        })),
    [subjects]
  )

  function handleSubjectChange(nextVal: string) {
    setSubjectId(nextVal)
    const nextId = Number(nextVal)
    const matching = (myClassesQuery.data ?? []).filter(
      (cls) => cls.subject_id === nextId && cls.course_class_id != null
    )
    setSelectedClassIds(matching.length === 1 ? [matching[0].course_class_id!] : [])
    setErrors((prev) => ({ ...prev, subjectId: undefined, classIds: undefined }))
  }

  function handleToggleClass(classId: number, checked: boolean) {
    setSelectedClassIds((prev) =>
      checked ? Array.from(new Set([...prev, classId])) : prev.filter((item) => item !== classId)
    )
    setErrors((prev) => ({ ...prev, classIds: undefined }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors: FormErrors = {}
    if (!Number.isInteger(parsedSubjectId) || parsedSubjectId <= 0) {
      nextErrors.subjectId = t('teacher.exams.generateModal.subjectRequired')
    } else if (validSelectedClassIds.length === 0) {
      nextErrors.classIds = t('teacher.exams.generateModal.classesRequired')
    }
    if (!Number.isFinite(questionCount) || questionCount < 1) {
      nextErrors.questionCount = t('teacher.exams.generateModal.questionCountInvalid')
    }
    if (useCustomDifficulty && difficultySum !== 100) {
      nextErrors.difficulty = t('teacher.exams.generateModal.difficultySumInvalid')
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    const payload: GenerateExamRequest = {
      subject_id: parsedSubjectId,
      class_ids: validSelectedClassIds,
      question_count: Math.round(questionCount),
      shuffle_options: shuffleOptions,
      include_answer_key: includeAnswerKey,
      ...(title.trim() ? { title: title.trim() } : {}),
      ...(useCustomDifficulty
        ? {
            difficulty_distribution: {
              easy: difficultyPct.easy / 100,
              medium: difficultyPct.medium / 100,
              hard: difficultyPct.hard / 100,
              unclassified: difficultyPct.unclassified / 100,
            },
          }
        : {}),
    }

    try {
      const created = await generateMutation.mutateAsync(payload)
      toast.success(t('teacher.exams.generateModal.success'))
      onGenerated(created.exam_id)
    } catch (error) {
      toast.error(getApiError(error, t('teacher.exams.generateModal.error')))
    }
  }

  const missingClassesForChosenSubject =
    parsedSubjectId > 0 && !myClassesQuery.isPending && eligibleClasses.length === 0

  const activeErrors = [
    errors.subjectId,
    errors.classIds,
    errors.questionCount,
    errors.difficulty,
  ].filter((msg): msg is string => Boolean(msg))

  return (
    <Modal
      opened={open}
      onClose={onClose}
      title={t('teacher.exams.generateModal.title')}
      closeButtonProps={{ 'aria-label': t('close') }}
      size="xl"
      centered
    >
      <Box component="form" onSubmit={handleSubmit} noValidate>
        <Stack gap="md">
          <Select
            label={t('teacher.exams.generateModal.subjectLabel')}
            withAsterisk
            value={subjectId || null}
            placeholder={t('teacher.exams.generateModal.subjectPlaceholder')}
            data={subjectOptions}
            error={Boolean(errors.subjectId)}
            onChange={(value) => handleSubjectChange(value ?? '')}
          />

          <ExamBankSummaryCard
            subjectId={parsedSubjectId > 0 ? parsedSubjectId : undefined}
            requestedCount={questionCount}
          />

          {parsedSubjectId > 0 ? (
            <Paper className={surfaces.subtleSurface} withBorder p="md">
              <Stack gap="sm">
                <Text size="xs" fw={600} tt="uppercase" c="dimmed">
                  {t('teacher.exams.generateModal.classesLegend')}
                </Text>
                {missingClassesForChosenSubject ? (
                  <Stack gap="xs" align="flex-start">
                    <Text size="xs" c="dimmed">
                      {t('teacher.exams.generateModal.noClassesForSubject')}
                    </Text>
                    <Button component={Link} to="/teacher/classes" variant="default" size="xs">
                      {t('teacher.exams.generateModal.goCreateClass')}
                    </Button>
                  </Stack>
                ) : (
                  <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="xs">
                    {eligibleClasses.map((cls) => (
                      <Checkbox
                        key={cls.course_class_id}
                        checked={validSelectedClassIdSet.has(cls.course_class_id!)}
                        label={`${cls.class_code ?? ''} (${cls.total_students ?? 0} SV)`}
                        onChange={(event) =>
                          handleToggleClass(cls.course_class_id!, event.currentTarget.checked)
                        }
                      />
                    ))}
                  </SimpleGrid>
                )}
              </Stack>
            </Paper>
          ) : null}

          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
            <TextInput
              label={t('teacher.exams.generateModal.titleLabel')}
              value={title}
              placeholder={t('teacher.exams.generateModal.titlePlaceholder')}
              onChange={(event) => setTitle(event.currentTarget.value)}
            />
            <NumberInput
              label={t('teacher.exams.generateModal.questionCountLabel')}
              withAsterisk
              min={1}
              max={200}
              allowDecimal={false}
              value={questionCount}
              error={Boolean(errors.questionCount)}
              onChange={(value) => {
                setQuestionCount(parseNumericInput(value))
                setErrors((prev) => ({ ...prev, questionCount: undefined }))
              }}
            />
          </SimpleGrid>

          <Stack gap="xs">
            <Switch
              checked={shuffleOptions}
              onChange={(event) => setShuffleOptions(event.currentTarget.checked)}
              label={t('teacher.exams.generateModal.shuffleOptions')}
            />
            <Switch
              checked={includeAnswerKey}
              onChange={(event) => setIncludeAnswerKey(event.currentTarget.checked)}
              label={t('teacher.exams.generateModal.includeAnswerKey')}
            />
            <Switch
              checked={useCustomDifficulty}
              onChange={(event) => {
                setUseCustomDifficulty(event.currentTarget.checked)
                setErrors((prev) => ({ ...prev, difficulty: undefined }))
              }}
              label={t('teacher.exams.generateModal.customDifficulty')}
              description={t('teacher.exams.generateModal.customDifficultyHint')}
            />
          </Stack>

          {useCustomDifficulty ? (
            <Paper className={surfaces.subtleSurface} withBorder p="md">
              <Stack gap="sm">
                <Text size="xs" fw={600} tt="uppercase" c="dimmed">
                  {t('teacher.exams.generateModal.difficultySum', { sum: difficultySum })}
                </Text>
                <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="sm">
                  {DIFFICULTY_FIELDS.map(({ field, key }) => (
                    <NumberInput
                      key={field}
                      label={t(`teacher.exams.difficulty.${key}`)}
                      min={0}
                      max={100}
                      allowDecimal={false}
                      value={difficultyPct[field]}
                      onChange={(value) => {
                        const next = parseNumericInput(value)
                        setDifficultyPct((prev) => ({
                          ...prev,
                          [field]: Number.isFinite(next) ? next : 0,
                        }))
                        setErrors((prev) => ({ ...prev, difficulty: undefined }))
                      }}
                    />
                  ))}
                </SimpleGrid>
              </Stack>
            </Paper>
          ) : null}

          {activeErrors.length > 0 ? (
            <Alert
              variant="light"
              color="danger"
              role="alert"
              icon={<IconAlertCircle size={18} stroke={1.5} aria-hidden="true" />}
            >
              <Stack gap={4}>
                {activeErrors.map((msg) => (
                  <Text key={msg} size="sm">
                    {msg}
                  </Text>
                ))}
              </Stack>
            </Alert>
          ) : null}

          <Divider />

          <Group justify="flex-end" gap="sm">
            <Button
              type="button"
              variant="default"
              onClick={onClose}
              disabled={generateMutation.isPending}
            >
              {t('cancel')}
            </Button>
            <Button
              type="submit"
              color="brand"
              loading={generateMutation.isPending}
              disabled={missingClassesForChosenSubject}
            >
              {t('teacher.exams.generateModal.submit')}
            </Button>
          </Group>
        </Stack>
      </Box>
    </Modal>
  )
}
