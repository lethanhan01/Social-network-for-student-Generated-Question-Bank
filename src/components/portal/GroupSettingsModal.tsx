import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Alert,
  Box,
  Button,
  Group,
  NativeSelect,
  Stack,
  Text,
  TextInput,
} from '@mantine/core'
import { useForm, schemaResolver } from '@mantine/form'
import { IconLogout } from '@tabler/icons-react'
import { z } from 'zod'
import { GroupAvatarForm } from './GroupAvatarForm'
import { GroupMembers } from './GroupMembers'
import type { GroupAction } from './group.types'
import { UserPicker, type PickedUser } from './UserPicker'
import { PortalDialog } from './PortalDialog'
import { QueryFeedback } from './QueryFeedback'
import {
  useGroupMembersQuery,
  usePortalMutation,
} from '@/hooks/queries/usePortalQuery'
import { chatService } from '@/services/chat.service'
import { useAuthStore } from '@/stores/authStore'
import { getApiError } from '@/lib/api-error'
import { toast } from '@/lib/toast'
import { groupNameSchema } from './portal.schemas'
import type { ConversationDto } from '@/types'

const renameFormSchema = z.object({
  name: groupNameSchema,
})

export function GroupSettingsModal({
  conversation,
  onClose,
  onLeft,
}: Readonly<{
  conversation: ConversationDto
  onClose: () => void
  onLeft: () => void
}>) {
  const { t } = useTranslation('portal')
  const id = conversation.conversation_id ?? 0
  const members = useGroupMembersQuery(id)
  const userId = useAuthStore((s) => Number(s.user?.user_id ?? s.user?.userId))
  const me = members.data?.find((member) => member.user_id === userId)
  const canManage = me?.role === 'CHIEF' || me?.role === 'VILLAGE_ELDER'
  const [invitees, setInvitees] = useState<PickedUser[]>([])
  const [successor, setSuccessor] = useState('')
  const [action, setAction] = useState<GroupAction | null>(null)
  const [error, setError] = useState('')

  const renameForm = useForm({
    mode: 'uncontrolled',
    initialValues: {
      name: conversation.display_name ?? '',
    },
    validate: schemaResolver(renameFormSchema, { sync: true }),
  })

  const update = usePortalMutation((value: string) =>
    chatService.updateGroupInfo(id, { name: value })
  )
  const invite = usePortalMutation((ids: number[]) =>
    chatService.addGroupMembers(id, { user_ids: ids })
  )
  const perform = usePortalMutation(async (value: GroupAction) => {
    if (value.kind === 'remove') {
      return chatService.removeGroupMember(id, value.userId)
    }
    if (value.kind === 'role') {
      return chatService.updateMemberRole(id, value.userId, {
        role: value.role,
      })
    }
    return chatService.leaveGroup(
      id,
      successor ? { new_chief_id: Number(successor) } : undefined
    )
  })
  const busy = update.isPending || invite.isPending || perform.isPending

  async function handleRename(values: { name: string }) {
    setError('')
    try {
      await update.mutateAsync(values.name.trim())
      toast.success(t('saved'))
    } catch (cause) {
      setError(getApiError(cause, t('error')))
    }
  }

  async function handleInvite(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (invitees.length === 0) {
      setError(t('group.chooseMembers'))
      return
    }
    try {
      const result = await invite.mutateAsync(invitees.map((user) => user.id))
      if (result.failed_members?.length) {
        setError(
          result.failed_members
            .map((member) => member.full_name || t('group.add'))
            .join(', ') +
            ': ' +
            t('group.inviteFailed')
        )
        return
      }
      setInvitees([])
      toast.success(t('group.inviteResult'))
    } catch (cause) {
      setError(getApiError(cause, t('error')))
    }
  }

  async function handleConfirm() {
    if (!action) return
    try {
      await perform.mutateAsync(action)
      if (action.kind === 'leave') {
        onLeft()
        return
      }
      setAction(null)
      toast.success(t('saved'))
    } catch (cause) {
      setError(getApiError(cause, t('error')))
    }
  }

  return (
    <PortalDialog
      drawer
      title={t('group.title')}
      description={t('group.description')}
      onClose={() => {
        if (!busy) onClose()
      }}
    >
      <QueryFeedback
        loading={members.isLoading}
        error={members.error}
        retry={() => void members.refetch()}
      />

      {error ? (
        <Alert color="danger" variant="light" role="alert">
          {error}
        </Alert>
      ) : null}

      {canManage ? (
        <Box
          component="form"
          noValidate
          aria-label={t('group.rename')}
          onSubmit={renameForm.onSubmit(
            (values) => void handleRename(values),
            () => setError(t('group.invalidName'))
          )}
        >
          <Stack gap="sm">
            <TextInput
              label={t('group.name')}
              aria-label={t('group.name')}
              maxLength={100}
              key={renameForm.key('name')}
              {...renameForm.getInputProps('name')}
            />
            <Button
              type="submit"
              color="brand"
              w="fit-content"
              loading={update.isPending}
              disabled={busy}
            >
              {t('save')}
            </Button>
          </Stack>
        </Box>
      ) : null}

      <GroupMembers
        members={members.data ?? []}
        userId={userId}
        busy={busy}
        onAction={setAction}
      />

      {canManage ? <GroupAvatarForm conversationId={id} /> : null}

      {canManage ? (
        <Box
          component="form"
          noValidate
          aria-label={t('group.add')}
          onSubmit={(e) => void handleInvite(e)}
        >
          <Stack gap="sm">
            <UserPicker
              selected={invitees}
              excluded={(members.data ?? []).flatMap((member) =>
                member.user_id ? [member.user_id] : []
              )}
              onChange={(users) => {
                setInvitees(users)
                setError('')
              }}
            />
            <Button
              type="submit"
              variant="default"
              w="fit-content"
              loading={invite.isPending}
              disabled={busy}
            >
              {t('group.add')}
            </Button>
          </Stack>
        </Box>
      ) : null}

      {me?.role === 'CHIEF' ? (
        <NativeSelect
          id="portal-groupsettingsmodal-0"
          label={t('group.successor')}
          aria-label={t('group.successor')}
          value={successor}
          onChange={(e) => setSuccessor(e.currentTarget.value)}
          data={[
            { value: '', label: t('group.chooseSuccessor') },
            ...(members.data ?? [])
              .filter((m) => m.user_id !== userId)
              .map((m) => ({
                value: String(m.user_id),
                label: m.full_name ?? String(m.user_id),
              })),
          ]}
        />
      ) : null}

      {me ? (
        <Button
          color="danger"
          variant="light"
          leftSection={<IconLogout size={18} />}
          disabled={
            busy ||
            (me.role === 'CHIEF' &&
              !successor &&
              (members.data?.length ?? 0) > 1)
          }
          onClick={() => setAction({ kind: 'leave' })}
        >
          {t('group.leave')}
        </Button>
      ) : null}

      {action ? (
        <Alert color="danger" variant="light" role="alert">
          <Stack gap="sm">
            <Text size="sm">{t(`group.confirm.${action.kind}`)}</Text>
            <Group gap="xs">
              <Button
                variant="default"
                size="xs"
                disabled={busy}
                onClick={() => setAction(null)}
              >
                {t('cancel')}
              </Button>
              <Button
                color="danger"
                size="xs"
                loading={perform.isPending}
                onClick={() => void handleConfirm()}
              >
                {t('confirm')}
              </Button>
            </Group>
          </Stack>
        </Alert>
      ) : null}
    </PortalDialog>
  )
}
