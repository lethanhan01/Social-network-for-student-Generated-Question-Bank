import { useState, type FormEvent, type ReactNode } from 'react'
import {
  Alert,
  Badge,
  Box,
  Button,
  Divider,
  Group,
  Modal,
  Paper,
  Select,
  Stack,
  Stepper,
  Text,
  TextInput,
  Textarea,
  Title,
} from '@mantine/core'
import { IconAlertCircle, IconArrowLeft, IconArrowRight, IconPlus } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import { AcademicFeedback } from '@/components/academic/AcademicFeedback'
import {
  useEnrolledCourseClassesQuery,
  useProposeSessionMutation,
} from '@/hooks/queries/useSessionsQuery'
import { useManageProposalMutation } from '@/hooks/queries/useAcademicQuery'
import { getApiError } from '@/lib/api-error'
import { toast } from '@/lib/toast'
import type { AcademicSessionDetail, EnrolledCourseClass } from '@/types/academic.types'
import surfaces from '@/styles/surfaces.module.css'
import typography from '@/styles/typography.module.css'
import {
  buildProposalPayload,
  buildUpdateProposalPayload,
  createDraftQuestion,
  draftFromDetail,
  filterEligibleClasses,
  isValidSourceUrl,
  removeDraftQuestion,
  replaceDraftQuestion,
  resolveDefaultClassId,
  validDraftQuestions,
  validateProposalDraft,
  type ProposalFormValues,
} from './proposal-draft'
import { QuestionDraftEditor } from './QuestionDraftEditor'

type ClassesQueryResult = ReturnType<typeof useEnrolledCourseClassesQuery>

function renderClassesFeedback(
  classes: ClassesQueryResult,
  eligibleCount: number,
  emptyMessage: string
): ReactNode {
  if (classes.isPending) return <AcademicFeedback pending />
  if (classes.isError) return <AcademicFeedback error={classes.error} onRetry={classes.refetch} />
  if (eligibleCount === 0) return <AcademicFeedback empty={emptyMessage} />
  return null
}

function formatClassOption(item: EnrolledCourseClass) {
  return {
    value: String(item.course_class_id),
    label: `${item.subject_code} · ${item.subject_name} · ${item.class_code} · ${item.semester_name}`,
  }
}

interface ProposalComposerFormProps {
  eligible: EnrolledCourseClass[]
  subjectId?: number
  detail?: AcademicSessionDetail
  busy: boolean
  onClose: () => void
  onSubmitValues: (values: ProposalFormValues) => Promise<void>
}

function ProposalComposerForm({
  eligible,
  subjectId,
  detail,
  busy,
  onClose,
  onSubmitValues,
}: Readonly<ProposalComposerFormProps>) {
  const { t } = useTranslation('academic')
  const [step, setStep] = useState(0)
  const [title, setTitle] = useState(detail?.title ?? '')
  const [content, setContent] = useState(detail?.content ?? '')
  const [source, setSource] = useState(detail?.source_url ?? '')
  const [selected, setSelected] = useState(
    detail?.course_class_id ? String(detail.course_class_id) : ''
  )
  const selectedClass = selected || resolveDefaultClassId(eligible, subjectId)
  const [questions, setQuestions] = useState(() => draftFromDetail(detail))
  const [error, setError] = useState('')
  const submitLabel = t(detail ? 'composer.save' : 'composer.send')
  const selectedClassObj = eligible.find((item) => String(item.course_class_id) === selectedClass)

  function handleNextStep() {
    if (step === 0) {
      if (!selectedClass || !title.trim()) {
        setError(t('composer.invalid'))
        return
      }
      if (!isValidSourceUrl(source)) {
        setError(t('composer.invalidSource'))
        return
      }
      setError('')
      setStep(1)
      return
    }
    if (step === 1) {
      if (!validDraftQuestions(questions)) {
        setError(t('composer.invalid'))
        return
      }
      setError('')
      setStep(2)
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const values: ProposalFormValues = {
      title,
      content,
      source,
      courseClassId: Number(selectedClass),
      questions,
    }
    const validationError = validateProposalDraft(values, eligible)
    if (validationError) {
      setError(t(validationError))
      return
    }
    try {
      await onSubmitValues(values)
    } catch (cause) {
      setError(getApiError(cause, t('saveError')))
    }
  }

  return (
    <Box component="form" onSubmit={submit} noValidate>
      <Stack gap="lg">
        <Stepper active={step} onStepClick={setStep} color="brand" size="sm">
          <Stepper.Step label={t('composer.steps.info')} description={t('composer.steps.infoDesc')}>
            <Stack gap="md" mt="md">
              <Select
                label={t('composer.courseClass')}
                placeholder={t('composer.chooseClass')}
                withAsterisk
                searchable
                allowDeselect={false}
                disabled={busy}
                value={selectedClass || null}
                onChange={(value) => {
                  setSelected(value ?? '')
                  setError('')
                }}
                data={eligible.map(formatClassOption)}
              />

              <TextInput
                label={t('composer.sessionTitle')}
                withAsterisk
                disabled={busy}
                value={title}
                onChange={(event) => {
                  setTitle(event.currentTarget.value)
                  setError('')
                }}
              />

              <Textarea
                label={t('composer.description')}
                autosize
                minRows={2}
                disabled={busy}
                value={content}
                onChange={(event) => setContent(event.currentTarget.value)}
              />

              <TextInput
                type="url"
                label={t('composer.source')}
                disabled={busy}
                value={source}
                onChange={(event) => {
                  setSource(event.currentTarget.value)
                  setError('')
                }}
              />
            </Stack>
          </Stepper.Step>

          <Stepper.Step
            label={t('composer.steps.questions')}
            description={t('composer.steps.questionsDesc')}
          >
            <Stack gap="md" mt="md">
              {questions.map((question, index) => (
                <QuestionDraftEditor
                  key={question.draftId}
                  question={question}
                  index={index}
                  canRemove={questions.length > 1}
                  disabled={busy}
                  onRemove={() =>
                    setQuestions((previous) => removeDraftQuestion(previous, question.draftId))
                  }
                  onChange={(next) => {
                    setError('')
                    setQuestions((previous) => replaceDraftQuestion(previous, next))
                  }}
                />
              ))}

              <Button
                type="button"
                variant="light"
                color="brand"
                fullWidth
                disabled={busy}
                leftSection={<IconPlus size={16} stroke={1.5} aria-hidden="true" />}
                onClick={() => setQuestions((previous) => [...previous, createDraftQuestion()])}
              >
                {t('composer.add')}
              </Button>
            </Stack>
          </Stepper.Step>

          <Stepper.Step
            label={t('composer.steps.review')}
            description={t('composer.steps.reviewDesc')}
          >
            <Stack gap="md" mt="md">
              <Text size="sm" c="dimmed">
                {t('composer.reviewSummary')}
              </Text>

              <Paper withBorder radius="md" p="md" className={surfaces.subtleSurface}>
                <Stack gap="xs">
                  {selectedClassObj ? (
                    <Badge variant="light" color="brand" w="fit-content">
                      {formatClassOption(selectedClassObj).label}
                    </Badge>
                  ) : null}
                  <Title order={3} size="h5">
                    {title || t('proposals.untitled')}
                  </Title>
                  {content ? (
                    <Text size="sm" c="dimmed" className={typography.preWrap}>
                      {content}
                    </Text>
                  ) : null}
                  <Text size="xs" c="dimmed">
                    {t('questionCount', { count: questions.length })}
                  </Text>
                </Stack>
              </Paper>

              <Stack gap="sm">
                {questions.map((question, index) => {
                  const correctKey = question.options.find((opt) => opt.is_correct)?.key
                  return (
                    <Paper key={question.draftId} withBorder radius="md" p="md">
                      <Stack gap="xs">
                        <Group justify="space-between" wrap="wrap" gap="xs">
                          <Text size="sm" fw={600}>
                            {index + 1}. {question.content}
                          </Text>
                          {correctKey ? (
                            <Badge variant="light" color="success" size="sm">
                              {t('composer.correct')}: {correctKey}
                            </Badge>
                          ) : null}
                        </Group>
                        {question.options.map((opt) => (
                          <Text
                            key={opt.key}
                            size="xs"
                            fw={opt.is_correct ? 600 : 400}
                            c={opt.is_correct ? 'success' : 'dimmed'}
                          >
                            {opt.key}. {opt.text}
                          </Text>
                        ))}
                      </Stack>
                    </Paper>
                  )
                })}
              </Stack>
            </Stack>
          </Stepper.Step>
        </Stepper>

        {error ? (
          <Alert
            variant="light"
            color="danger"
            radius="md"
            role="alert"
            icon={<IconAlertCircle size={18} stroke={1.5} aria-hidden="true" />}
          >
            {error}
          </Alert>
        ) : null}

        <Divider />

        <Group justify="space-between" wrap="wrap" gap="sm">
          <Button
            type="button"
            variant="default"
            disabled={busy}
            leftSection={
              step > 0 ? <IconArrowLeft size={16} stroke={1.5} aria-hidden="true" /> : undefined
            }
            onClick={step === 0 ? onClose : () => setStep((current) => current - 1)}
          >
            {step === 0 ? t('cancel') : t('composer.prevStep')}
          </Button>

          {step < 2 ? (
            <Button
              type="button"
              color="brand"
              disabled={busy}
              rightSection={<IconArrowRight size={16} stroke={1.5} aria-hidden="true" />}
              onClick={handleNextStep}
            >
              {t('composer.nextStep')}
            </Button>
          ) : (
            <Button type="submit" color="brand" loading={busy}>
              {submitLabel}
            </Button>
          )}
        </Group>
      </Stack>
    </Box>
  )
}

export function ProposalComposer({
  subjectId,
  detail,
  onClose,
}: Readonly<{
  subjectId?: number
  detail?: AcademicSessionDetail
  onClose: () => void
}>) {
  const { t } = useTranslation('academic')
  const create = useProposeSessionMutation()
  const update = useManageProposalMutation()
  const classes = useEnrolledCourseClassesQuery()
  const eligible = filterEligibleClasses(classes.data)
  const busy = create.isPending || update.isPending
  const modalTitle = t(detail ? 'composer.editTitle' : 'composer.title')
  const successMessage = t(detail ? 'composer.updated' : 'composer.created')
  const feedback = renderClassesFeedback(classes, eligible.length, t('composer.noSubjects'))

  async function handleSubmitValues(values: ProposalFormValues) {
    if (detail?.session_id) {
      await update.mutateAsync({ id: detail.session_id, payload: buildUpdateProposalPayload(values) })
    } else {
      await create.mutateAsync(buildProposalPayload(values))
    }
    toast.success(successMessage)
    onClose()
  }

  return (
    <Modal
      opened
      onClose={() => {
        if (!busy) onClose()
      }}
      title={modalTitle}
      size="xl"
      centered
    >
      {feedback ?? (
        <ProposalComposerForm
          eligible={eligible}
          subjectId={subjectId}
          detail={detail}
          busy={busy}
          onClose={onClose}
          onSubmitValues={handleSubmitValues}
        />
      )}
    </Modal>
  )
}
