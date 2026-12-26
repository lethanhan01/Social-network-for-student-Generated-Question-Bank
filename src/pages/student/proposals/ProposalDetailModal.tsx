import { useState } from 'react'
import {
  Badge,
  Button,
  Divider,
  Group,
  Modal,
  Paper,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import { useTranslation } from 'react-i18next'
import { AcademicFeedback } from '@/components/academic/AcademicFeedback'
import { useMySubmissionDetailQuery } from '@/hooks/queries/useSessionsQuery'
import { useManageProposalMutation } from '@/hooks/queries/useAcademicQuery'
import { toast } from '@/lib/toast'
import { getApiError } from '@/lib/api-error'
import {
  readSessionStatus,
  type AcademicSession,
  type AcademicSessionDetail,
} from '@/types/academic.types'
import surfaces from '@/styles/surfaces.module.css'
import typography from '@/styles/typography.module.css'
import { ProposalComposer } from './ProposalComposer'

export function ProposalDetailModal({
  sessionId,
  summary,
  onClose,
}: Readonly<{
  sessionId: number
  summary?: AcademicSession
  onClose: () => void
}>) {
  const { t } = useTranslation('academic')
  const query = useMySubmissionDetailQuery(sessionId)
  const mutation = useManageProposalMutation()
  const [mode, setMode] = useState<'view' | 'edit' | 'delete'>('view')
  const detail: AcademicSessionDetail | undefined = query.data
  const editable =
    query.isSuccess && readSessionStatus({ status: detail?.status ?? summary?.status }) === 'PENDING'

  async function remove() {
    if (mutation.isPending || !editable) return
    try {
      await mutation.mutateAsync({ id: sessionId })
      toast.success(t('proposals.deleted'))
      onClose()
    } catch (error) {
      toast.error(getApiError(error, t('saveError')))
    }
  }

  if (mode === 'edit' && detail && editable) {
    return <ProposalComposer detail={detail} onClose={() => setMode('view')} />
  }

  return (
    <>
      <Modal
        opened
        onClose={() => {
          if (!mutation.isPending) onClose()
        }}
        title={detail?.title ?? summary?.title ?? t('proposals.detail')}
        size="xl"
        centered
      >
        <Stack gap="md">
          {query.isPending ? (
            <AcademicFeedback pending />
          ) : query.isError ? (
            <AcademicFeedback error={query.error} onRetry={query.refetch} />
          ) : (
            <Stack gap="md">
              {detail?.subject_name ? (
                <Badge variant="light" color="brand" w="fit-content">
                  {detail.subject_name}
                </Badge>
              ) : null}
              {detail?.content ? (
                <Text size="sm" className={typography.preWrap}>
                  {detail.content}
                </Text>
              ) : null}
              {(detail?.questions ?? []).map((question, index) => (
                <Paper
                  component="article"
                  key={question.question_id ?? index}
                  withBorder
                  radius="md"
                  p="md"
                  className={surfaces.subtleSurface}
                >
                  <Stack gap="xs">
                    <Title order={3} size="h5">
                      {index + 1}. {question.content}
                    </Title>
                    <Stack gap={4}>
                      {(question.options ?? []).map((option) => (
                        <Group key={option.key} gap="xs" wrap="wrap">
                          <Text
                            size="sm"
                            fw={option.is_correct ? 600 : 400}
                            c={option.is_correct ? 'success' : 'dimmed'}
                          >
                            {option.key}. {option.text}
                          </Text>
                          {option.is_correct ? (
                            <Badge variant="light" color="success" size="xs">
                              {t('composer.correct')}
                            </Badge>
                          ) : null}
                        </Group>
                      ))}
                    </Stack>
                    {question.explanation ? (
                      <Text size="sm" c="dimmed" className={typography.preWrap}>
                        {question.explanation}
                      </Text>
                    ) : null}
                  </Stack>
                </Paper>
              ))}
            </Stack>
          )}

          <Divider />

          <Group justify="flex-end" gap="xs" wrap="wrap">
            {editable ? (
              <Button variant="light" color="brand" onClick={() => setMode('edit')}>
                {t('proposals.edit')}
              </Button>
            ) : null}
            {editable ? (
              <Button variant="light" color="danger" onClick={() => setMode('delete')}>
                {t('proposals.delete')}
              </Button>
            ) : null}
            <Button variant="default" onClick={onClose}>
              {t('close')}
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Modal
        opened={mode === 'delete'}
        onClose={() => {
          if (!mutation.isPending) setMode('view')
        }}
        title={t('proposals.delete')}
        centered
      >
        <Stack gap="md">
          <Text size="sm" c="dimmed">
            {t('proposals.deleteConfirm')}
          </Text>
          <Group justify="flex-end" gap="sm">
            <Button
              variant="default"
              disabled={mutation.isPending}
              onClick={() => setMode('view')}
            >
              {t('cancel')}
            </Button>
            <Button
              color="danger"
              loading={mutation.isPending}
              onClick={() => {
                void remove()
              }}
            >
              {t('proposals.delete')}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </>
  )
}
