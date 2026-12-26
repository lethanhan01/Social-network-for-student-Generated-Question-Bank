import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Alert, Box, Button, Divider, Group, Modal, Select, Stack, TextInput } from '@mantine/core'
import { IconAlertCircle } from '@tabler/icons-react'
import { useCreateCourseClassMutation } from '@/hooks/queries/useCourseQuery'
import { getApiError } from '@/lib/api-error'
import { toast } from '@/lib/toast'
import type { SubjectResponse } from '@/types'

interface CreateCourseClassModalProps {
  open: boolean
  subjects: SubjectResponse[]
  onClose: () => void
}

export function CreateCourseClassModal({
  open,
  subjects,
  onClose,
}: Readonly<CreateCourseClassModalProps>) {
  const { t } = useTranslation('academic')
  const [subjectId, setSubjectId] = useState('')
  const [classCode, setClassCode] = useState('')
  const [errors, setErrors] = useState<{ subjectId?: string; classCode?: string }>({})
  const createMutation = useCreateCourseClassMutation()

  const subjectOptions = subjects
    .filter((item) => item.subject_id != null)
    .map((item) => ({
      value: String(item.subject_id),
      label: `${item.code ?? ''} · ${item.name ?? ''}`.trim(),
    }))

  function handleClose() {
    setSubjectId('')
    setClassCode('')
    setErrors({})
    onClose()
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors: { subjectId?: string; classCode?: string } = {}
    const parsedSubjectId = Number(subjectId)
    const trimmedCode = classCode.trim()

    if (!Number.isInteger(parsedSubjectId) || parsedSubjectId <= 0) {
      nextErrors.subjectId = t('teacher.classes.createModal.subjectRequired')
    }
    if (!trimmedCode) {
      nextErrors.classCode = t('teacher.classes.createModal.classCodeRequired')
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }

    try {
      const created = await createMutation.mutateAsync({
        subject_id: parsedSubjectId,
        class_code: trimmedCode,
      })
      toast.success(
        t('teacher.classes.createModal.success', { code: created.class_code ?? trimmedCode })
      )
      handleClose()
    } catch (error) {
      toast.error(getApiError(error, t('teacher.classes.createModal.error')))
    }
  }

  const summaryError = errors.subjectId ?? errors.classCode

  return (
    <Modal
      opened={open}
      onClose={handleClose}
      title={t('teacher.classes.createModal.title')}
      size="md"
      centered
    >
      <Box
        component="form"
        onSubmit={(event) => {
          void handleSubmit(event)
        }}
        noValidate
      >
        <Stack gap="md">
          {summaryError ? (
            <Alert
              variant="light"
              color="danger"
              role="alert"
              icon={<IconAlertCircle size={16} stroke={1.5} aria-hidden="true" />}
            >
              {summaryError}
            </Alert>
          ) : null}

          <Select
            label={t('teacher.classes.createModal.subjectLabel')}
            aria-label={t('teacher.classes.createModal.subjectLabel')}
            placeholder={t('teacher.classes.createModal.subjectPlaceholder')}
            withAsterisk
            searchable
            value={subjectId || null}
            data={subjectOptions}
            error={errors.subjectId}
            onChange={(value) => {
              setSubjectId(value ?? '')
              setErrors((prev) => ({ ...prev, subjectId: undefined }))
            }}
          />

          <TextInput
            label={t('teacher.classes.createModal.classCodeLabel')}
            placeholder={t('teacher.classes.createModal.classCodePlaceholder')}
            withAsterisk
            value={classCode}
            error={errors.classCode}
            onChange={(event) => {
              setClassCode(event.currentTarget.value)
              setErrors((prev) => ({ ...prev, classCode: undefined }))
            }}
          />

          <Divider />

          <Group justify="flex-end" gap="sm">
            <Button variant="default" onClick={handleClose} disabled={createMutation.isPending}>
              {t('cancel')}
            </Button>
            <Button type="submit" color="brand" loading={createMutation.isPending}>
              {t('teacher.classes.createModal.submit')}
            </Button>
          </Group>
        </Stack>
      </Box>
    </Modal>
  )
}
