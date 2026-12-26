import { useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import {
  Badge,
  Box,
  Button,
  Divider,
  Group,
  Modal,
  Paper,
  Select,
  Stack,
  Switch,
  Table,
  Text,
  TextInput,
} from '@mantine/core'
import { schemaResolver, useForm } from '@mantine/form'
import { IconEdit, IconPlus } from '@tabler/icons-react'
import { z } from 'zod'
import { AcademicFeedback } from '@/components/academic/AcademicFeedback'
import {
  useCreateSubjectTopicMutation,
  useManagedSubjectTopicsQuery,
  useUpdateSubjectTopicMutation,
} from '@/queries/useCourseQuery'
import { queryKeys } from '@/lib/query-keys'
import { getApiError } from '@/lib/api-error'
import { toast } from '@/lib/toast'
import type { ManagedTopicResponse, SubjectResponse } from '@/types'
import typography from '@/styles/typography.module.css'

export interface TeacherTopicsPanelProps {
  subjects: SubjectResponse[]
  initialSubjectId?: number
  onSubjectChange?: (subjectId?: number) => void
}

interface TopicFormValues {
  name: string
  active: boolean
}

interface TopicFormModalProps {
  subjectId: number
  editing: ManagedTopicResponse | null
  onClose: () => void
}

function TopicFormModal({ subjectId, editing, onClose }: Readonly<TopicFormModalProps>) {
  const { t } = useTranslation('academic')
  const queryClient = useQueryClient()
  const createTopic = useCreateSubjectTopicMutation(subjectId)
  const updateTopic = useUpdateSubjectTopicMutation(subjectId)
  const isSubmitting = createTopic.isPending || updateTopic.isPending

  const schema = useMemo(
    () =>
      z.object({
        name: z
          .string()
          .trim()
          .min(2, t('teacher.classes.topics.nameRequired'))
          .max(120, t('teacher.classes.topics.nameRequired')),
        active: z.boolean(),
      }),
    [t]
  )

  const form = useForm<TopicFormValues>({
    mode: 'uncontrolled',
    initialValues: {
      name: editing?.name ?? '',
      active: editing?.active ?? true,
    },
    validate: schemaResolver(schema, { sync: true }),
  })

  function handleClose() {
    if (!isSubmitting) {
      onClose()
    }
  }

  async function handleSubmit(values: TopicFormValues) {
    const trimmedName = values.name.trim()
    if (!editing) {
      try {
        await createTopic.mutateAsync({
          name: trimmedName,
          active: values.active,
        })
        toast.success(t('teacher.classes.topics.createSuccess'))
        onClose()
      } catch (error) {
        toast.error(getApiError(error, t('saveError')))
      }
      return
    }

    try {
      await updateTopic.mutateAsync({
        topicId: editing.id!,
        payload: {
          name: trimmedName,
          active: values.active,
          version: editing.version ?? 0,
        },
      })
      toast.success(t('teacher.classes.topics.updateSuccess'))
      onClose()
    } catch (error) {
      const isConflict = (error as { response?: { status?: number } })?.response?.status === 409
      toast.error(
        isConflict ? t('teacher.classes.topics.conflictError') : getApiError(error, t('saveError'))
      )
      if (isConflict && subjectId) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.subjects.managedTopics(subjectId),
        })
        onClose()
      }
    }
  }

  return (
    <Modal
      opened
      onClose={handleClose}
      title={
        editing ? t('teacher.classes.topics.editTitle') : t('teacher.classes.topics.createTitle')
      }
      closeButtonProps={{ 'aria-label': t('close') }}
      size="md"
      centered
    >
      <Box
        component="form"
        noValidate
        onSubmit={form.onSubmit((values) => {
          void handleSubmit(values)
        })}
      >
        <Stack gap="md">
          <TextInput
            label={t('teacher.classes.topics.nameLabel')}
            placeholder={t('teacher.classes.topics.namePlaceholder')}
            withAsterisk
            maxLength={120}
            disabled={isSubmitting}
            key={form.key('name')}
            {...form.getInputProps('name')}
          />

          <Switch
            label={t('teacher.classes.topics.activeLabel')}
            disabled={isSubmitting}
            key={form.key('active')}
            {...form.getInputProps('active', { type: 'checkbox' })}
          />

          <Divider />

          <Group justify="flex-end" gap="sm">
            <Button variant="default" onClick={handleClose} disabled={isSubmitting}>
              {t('cancel')}
            </Button>
            <Button type="submit" color="brand" loading={isSubmitting}>
              {editing
                ? t('teacher.classes.topics.editButton')
                : t('teacher.classes.topics.createButton')}
            </Button>
          </Group>
        </Stack>
      </Box>
    </Modal>
  )
}

export function TeacherTopicsPanel({
  subjects,
  initialSubjectId,
  onSubjectChange,
}: Readonly<TeacherTopicsPanelProps>) {
  const { t } = useTranslation('academic')
  const [chosenSubjectId, setChosenSubjectId] = useState<number | undefined>(initialSubjectId)
  const [modalOpen, setModalOpen] = useState(false)
  const [editingTopic, setEditingTopic] = useState<ManagedTopicResponse | null>(null)

  const selectedSubjectId =
    chosenSubjectId ?? initialSubjectId ?? subjects.find((s) => s.subject_id != null)?.subject_id

  const topicsQuery = useManagedSubjectTopicsQuery(selectedSubjectId)

  const subjectOptions = subjects
    .filter((item) => item.subject_id != null)
    .map((item) => ({
      value: String(item.subject_id),
      label: [item.code, item.name].filter(Boolean).join(' · '),
    }))

  function handleSubjectSelect(value: string | null) {
    const parsed = value ? Number(value) : undefined
    const nextId = parsed && Number.isInteger(parsed) && parsed > 0 ? parsed : undefined
    setChosenSubjectId(nextId)
    onSubjectChange?.(nextId)
  }

  function handleOpenCreate() {
    setEditingTopic(null)
    setModalOpen(true)
  }

  function handleOpenEdit(topic: ManagedTopicResponse) {
    setEditingTopic(topic)
    setModalOpen(true)
  }

  function handleCloseModal() {
    setModalOpen(false)
    setEditingTopic(null)
  }

  const topics = topicsQuery.data ?? []

  let topicsContent: ReactNode
  if (!selectedSubjectId) {
    topicsContent = <AcademicFeedback empty={t('teacher.classes.topics.empty')} />
  } else if (topicsQuery.isPending) {
    topicsContent = <AcademicFeedback pending />
  } else if (topicsQuery.isError) {
    topicsContent = <AcademicFeedback error={topicsQuery.error} onRetry={topicsQuery.refetch} />
  } else if (topics.length === 0) {
    topicsContent = <AcademicFeedback empty={t('teacher.classes.topics.empty')} />
  } else {
    topicsContent = (
      <Paper withBorder>
        <Table.ScrollContainer minWidth={500}>
          <Table striped highlightOnHover verticalSpacing="sm">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{t('teacher.classes.topics.nameLabel')}</Table.Th>
                <Table.Th>{t('teacher.classes.topics.activeLabel')}</Table.Th>
                <Table.Th>{t('teacher.classes.topics.versionLabel')}</Table.Th>
                <Table.Th>{t('teacher.classes.topics.actionsLabel')}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {topics.map((topic) => {
                const isActive = topic.active !== false
                return (
                  <Table.Tr key={topic.id ?? topic.name}>
                    <Table.Td>
                      <Text size="sm" fw={500}>
                        {topic.name}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Badge variant="light" color={isActive ? 'success' : 'neutral'} size="sm">
                        {isActive
                          ? t('teacher.classes.topics.activeBadge')
                          : t('teacher.classes.topics.inactiveBadge')}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm" c="dimmed" className={typography.tabularNums}>
                        {`v${topic.version ?? 0}`}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Button
                        variant="subtle"
                        color="brand"
                        size="xs"
                        leftSection={<IconEdit size={14} stroke={1.5} aria-hidden="true" />}
                        onClick={() => handleOpenEdit(topic)}
                      >
                        {t('teacher.classes.topics.editButton')}
                      </Button>
                    </Table.Td>
                  </Table.Tr>
                )
              })}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Paper>
    )
  }

  return (
    <Stack component="section" gap="md" aria-label={t('teacher.classes.tabTopics')}>
      <Paper component="section" withBorder p="md">
        <Group justify="space-between" align="center" wrap="wrap" gap="sm">
          <Select
            aria-label={t('teacher.classes.topics.selectSubject')}
            placeholder={t('teacher.classes.topics.selectSubject')}
            searchable
            data={subjectOptions}
            value={selectedSubjectId != null ? String(selectedSubjectId) : null}
            onChange={handleSubjectSelect}
            miw={280}
            flex={1}
          />
          <Button
            color="brand"
            size="sm"
            leftSection={<IconPlus size={16} stroke={1.5} aria-hidden="true" />}
            disabled={!selectedSubjectId}
            onClick={handleOpenCreate}
          >
            {t('teacher.classes.topics.createButton')}
          </Button>
        </Group>
      </Paper>

      {topicsContent}

      {modalOpen && selectedSubjectId ? (
        <TopicFormModal
          key={editingTopic?.id ?? 'create'}
          subjectId={selectedSubjectId}
          editing={editingTopic}
          onClose={handleCloseModal}
        />
      ) : null}
    </Stack>
  )
}
