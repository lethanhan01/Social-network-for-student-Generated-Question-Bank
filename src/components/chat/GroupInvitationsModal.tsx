import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { Avatar, Button, Group, Modal, Paper, Stack, Text } from '@mantine/core'
import {
  useAcceptGroupInvitationMutation,
  useDeclineGroupInvitationMutation,
  useGroupInvitationsQuery,
} from '@/queries/useChatQuery'
import { QueryFeedback } from '@/components/social/QueryFeedback'
import { queryKeys } from '@/lib/query-keys'
import { toast } from '@/lib/toast'
import { getApiError } from '@/lib/api-error'
import { formatDateTime } from '@/utils/date'
import type { GroupInvitationDto } from '@/types'
import layout from '@/styles/layout.module.css'
import { normalizeAvatarUrl } from './chat-utils'

interface GroupInvitationsModalProps {
  opened: boolean
  onClose: () => void
  onAccepted: (conversationId: number) => void
}

export function GroupInvitationsModal({
  opened,
  onClose,
  onAccepted,
}: Readonly<GroupInvitationsModalProps>) {
  const { t } = useTranslation('chat')
  const queryClient = useQueryClient()
  const [after, setAfter] = useState<number | undefined>(undefined)
  const [previousItems, setPreviousItems] = useState<GroupInvitationDto[]>([])
  const [pendingState, setPendingState] = useState<{
    id: number
    action: 'accept' | 'decline'
  } | null>(null)

  useEffect(() => {
    if (!opened) {
      setAfter(undefined)
      setPreviousItems([])
      setPendingState(null)
    }
  }, [opened])

  const invitationsQuery = useGroupInvitationsQuery({ after, limit: 20 }, opened)
  const acceptMutation = useAcceptGroupInvitationMutation()
  const declineMutation = useDeclineGroupInvitationMutation()

  const items = useMemo(() => {
    const current = invitationsQuery.data?.items ?? []
    if (after === undefined) return current
    if (previousItems.length === 0) return current
    const seen = new Set(previousItems.map((item) => item.invitation_id))
    return [...previousItems, ...current.filter((item) => !seen.has(item.invitation_id))]
  }, [after, previousItems, invitationsQuery.data?.items])

  const nextAfter = invitationsQuery.data?.pagination?.has_next
    ? invitationsQuery.data?.pagination?.after
    : undefined

  function handleLoadMore() {
    if (nextAfter == null) return
    setPreviousItems(items)
    setAfter(nextAfter)
  }

  async function handleAccept(invitationId: number) {
    setPendingState({ id: invitationId, action: 'accept' })
    try {
      const conversationId = await acceptMutation.mutateAsync(invitationId)
      toast.success(t('groupInvitations.acceptedSuccess'))
      onClose()
      onAccepted(conversationId)
    } catch (err) {
      toast.error(getApiError(err))
      setPreviousItems((prev) => prev.filter((item) => item.invitation_id !== invitationId))
      void queryClient.invalidateQueries({ queryKey: queryKeys.conversations.groupInvitations() })
    } finally {
      setPendingState(null)
    }
  }

  async function handleDecline(invitationId: number) {
    setPendingState({ id: invitationId, action: 'decline' })
    try {
      await declineMutation.mutateAsync(invitationId)
      setPreviousItems((prev) => prev.filter((item) => item.invitation_id !== invitationId))
      toast.success(t('groupInvitations.declinedSuccess'))
    } catch (err) {
      toast.error(getApiError(err))
      setPreviousItems((prev) => prev.filter((item) => item.invitation_id !== invitationId))
      void queryClient.invalidateQueries({ queryKey: queryKeys.conversations.groupInvitations() })
    } finally {
      setPendingState(null)
    }
  }

  const showFeedback =
    (invitationsQuery.isPending && items.length === 0) ||
    (invitationsQuery.isError && items.length === 0)

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={t('groupInvitations.title')}
      size="md"
      centered
      closeButtonProps={{ 'aria-label': t('close') }}
    >
      <Stack gap="sm">
        {showFeedback ? (
          <QueryFeedback
            pending={invitationsQuery.isPending}
            error={invitationsQuery.error}
            onRetry={invitationsQuery.refetch}
          />
        ) : null}

        {!showFeedback && items.length === 0 ? (
          <Text size="sm" c="dimmed" ta="center" py="md">
            {t('groupInvitations.empty')}
          </Text>
        ) : null}

        {items.map((inv) => {
          const invId = inv.invitation_id
          const groupName = inv.group_name || t('messengerTitle')
          const isBusy = pendingState !== null
          const isAccepting = pendingState?.id === invId && pendingState?.action === 'accept'
          const isDeclining = pendingState?.id === invId && pendingState?.action === 'decline'

          return (
            <Paper key={invId ?? groupName} withBorder p="sm">
              <Group justify="space-between" align="flex-start" gap="sm" wrap="nowrap">
                <Group gap="sm" wrap="nowrap" miw={0} flex={1}>
                  <Avatar
                    src={normalizeAvatarUrl(inv.group_avatar_url)}
                    alt=""
                    name={groupName}
                    size="md"
                    color="brand"
                    className={layout.shrink0}
                  />
                  <Stack gap={2} miw={0} flex={1}>
                    <Text size="sm" fw={600} truncate="end">
                      {groupName}
                    </Text>
                    {inv.inviter_name ? (
                      <Text size="xs" c="dimmed" truncate="end">
                        {t('groupInvitations.invitedBy', { name: inv.inviter_name })}
                      </Text>
                    ) : null}
                    {inv.expires_at ? (
                      <Text size="xs" c="dimmed">
                        {t('groupInvitations.expiresAt', {
                          date: formatDateTime(inv.expires_at),
                        })}
                      </Text>
                    ) : null}
                  </Stack>
                </Group>

                <Group gap="xs" wrap="nowrap" className={layout.shrink0}>
                  <Button
                    variant="default"
                    size="xs"
                    disabled={isBusy || invId == null}
                    loading={isDeclining}
                    onClick={() => {
                      if (invId != null) void handleDecline(invId)
                    }}
                  >
                    {t('groupInvitations.decline')}
                  </Button>
                  <Button
                    color="brand"
                    size="xs"
                    disabled={isBusy || invId == null}
                    loading={isAccepting}
                    onClick={() => {
                      if (invId != null) void handleAccept(invId)
                    }}
                  >
                    {t('groupInvitations.accept')}
                  </Button>
                </Group>
              </Group>
            </Paper>
          )
        })}

        {nextAfter != null ? (
          <Button
            variant="default"
            size="xs"
            fullWidth
            loading={invitationsQuery.isFetching}
            onClick={handleLoadMore}
          >
            {t('groupInvitations.loadMore')}
          </Button>
        ) : null}
      </Stack>
    </Modal>
  )
}
