import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import {
  Box,
  Button,
  Container,
  Group,
  Modal,
  Paper,
  ScrollArea,
  Stack,
  Tabs,
  Text,
  Title,
} from '@mantine/core'
import {
  IconBan,
  IconSend,
  IconUser,
  IconUserCheck,
  IconUserPlus,
  IconUsers,
} from '@tabler/icons-react'
import { QueryFeedback } from '@/components/social/QueryFeedback'
import { LoadMore } from '@/components/social/LoadMore'
import {
  useConnectionsQuery,
  useFollowMutation,
  type ConnectionTab,
} from '@/queries/useSocialListsQuery'
import {
  useAcceptFriendRequestMutation,
  useCancelSentFriendRequestMutation,
  useDeclineFriendRequestMutation,
  useUnfriendMutation,
  useUnblockUserMutation,
} from '@/queries/useRelationshipsQuery'
import { queryKeys } from '@/lib/query-keys'
import { getApiError } from '@/lib/api-error'
import { toast } from '@/lib/toast'
import { ConnectionGrid, type ConnectionAction } from './ConnectionCard'

const TABS: ConnectionTab[] = ['FRIENDS', 'RECEIVED', 'SENT', 'BLOCKED', 'FOLLOWING', 'FOLLOWERS']

const TAB_ICONS = {
  FRIENDS: IconUsers,
  RECEIVED: IconUserPlus,
  SENT: IconSend,
  BLOCKED: IconBan,
  FOLLOWING: IconUserCheck,
  FOLLOWERS: IconUser,
}

export default function FriendsPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [params, setParams] = useSearchParams()
  const tab = TABS.find((value) => value === params.get('tab')) ?? 'FRIENDS'
  const query = useConnectionsQuery(tab)
  const accept = useAcceptFriendRequestMutation()
  const decline = useDeclineFriendRequestMutation()
  const cancelSent = useCancelSentFriendRequestMutation()
  const unfriend = useUnfriendMutation()
  const unblock = useUnblockUserMutation()
  const follow = useFollowMutation()
  const [confirmation, setConfirmation] = useState<{ action: ConnectionAction; id: number }>()

  const busy =
    accept.isPending ||
    decline.isPending ||
    cancelSent.isPending ||
    unfriend.isPending ||
    unblock.isPending ||
    follow.isPending

  const entries = query.data?.pages.flatMap((page) => page.items ?? []) ?? []

  async function perform(action: ConnectionAction, id: number) {
    if (busy) return
    try {
      if (action === 'accept') await accept.mutateAsync({ requester_id: id })
      else if (action === 'decline') await decline.mutateAsync({ requester_id: id })
      else if (action === 'cancelSent') {
        await cancelSent.mutateAsync(id)
        toast.success(t('profile.cancelSentSuccess'))
        setConfirmation(undefined)
        return
      } else if (action === 'unfriend') await unfriend.mutateAsync(id)
      else if (action === 'unblock') await unblock.mutateAsync(id)
      else await follow.mutateAsync({ id, following: true })
      toast.success(t('social.saved'))
      setConfirmation(undefined)
    } catch (error) {
      toast.error(getApiError(error, t('zone2.actionError')))
      void queryClient.invalidateQueries({ queryKey: queryKeys.relationships.all })
    }
  }

  function onAction(action: ConnectionAction, id: number) {
    if (action === 'unfriend' || action === 'unblock' || action === 'unfollow') {
      setConfirmation({ action, id })
    } else {
      void perform(action, id)
    }
  }

  return (
    <Container size="lg" px={0}>
      <Stack gap="md">
        <Box component="header">
          <Stack gap={4}>
            <Title order={1} size="h2">
              {t('social.connectionsTitle')}
            </Title>
            <Text size="sm" c="dimmed">
              {t('social.connectionsSubtitle')}
            </Text>
          </Stack>
        </Box>

        <Tabs
          value={tab}
          onChange={(value) => {
            if (value) setParams({ tab: value })
          }}
          variant="pills"
          color="brand"
        >
          <Stack gap="md">
            <Paper withBorder p="xs">
              <ScrollArea type="auto" offsetScrollbars={false}>
                <Tabs.List aria-label={t('social.connectionsTitle')}>
                  {TABS.map((value) => {
                    const Icon = TAB_ICONS[value]
                    return (
                      <Tabs.Tab key={value} value={value} leftSection={<Icon size={16} />}>
                        {t(`social.connections.${value}`)}
                        {tab === value && query.isSuccess ? ` (${entries.length})` : ''}
                      </Tabs.Tab>
                    )
                  })}
                </Tabs.List>
              </ScrollArea>
            </Paper>

            <Tabs.Panel value={tab}>
              <Stack gap="md">
                {query.isPending || (query.isError && !query.data) ? (
                  <QueryFeedback
                    pending={query.isPending}
                    error={query.error}
                    onRetry={query.refetch}
                  />
                ) : null}
                {query.isSuccess && entries.length === 0 ? (
                  <Paper component="section" withBorder p="lg">
                    <Text size="sm" c="dimmed" ta="center">
                      {t('social.emptyConnections')}
                    </Text>
                  </Paper>
                ) : null}
                <ConnectionGrid entries={entries} tab={tab} busy={busy} onAction={onAction} />
                <LoadMore query={query} />
              </Stack>
            </Tabs.Panel>
          </Stack>
        </Tabs>

        <Modal
          opened={Boolean(confirmation)}
          onClose={() => {
            if (!busy) setConfirmation(undefined)
          }}
          title={t('social.confirmAction')}
          centered
        >
          <Stack gap="md">
            <Text size="sm" c="dimmed">
              {t('social.confirmConnection')}
            </Text>
            <Group justify="flex-end" gap="sm">
              <Button
                variant="default"
                disabled={busy}
                onClick={() => {
                  if (!busy) setConfirmation(undefined)
                }}
              >
                {t('button.cancel')}
              </Button>
              <Button
                color="danger"
                loading={busy}
                onClick={() => {
                  if (confirmation) void perform(confirmation.action, confirmation.id)
                }}
              >
                {t('button.confirm')}
              </Button>
            </Group>
          </Stack>
        </Modal>
      </Stack>
    </Container>
  )
}
