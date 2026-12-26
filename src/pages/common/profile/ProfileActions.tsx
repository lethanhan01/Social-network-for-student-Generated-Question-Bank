import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ActionIcon, Button, Group, Menu, Modal, Stack, Text } from '@mantine/core'
import { IconDots, IconFlag, IconUserOff } from '@tabler/icons-react'
import {
  useSendFriendRequestMutation,
  useUnfriendMutation,
  useBlockUserMutation,
  useUnblockUserMutation,
  useRelationshipStatsQuery,
} from '@/hooks/queries/useRelationshipsQuery'
import { useFollowMutation } from '@/hooks/queries/useSocialListsQuery'
import { toast } from '@/lib/toast'
import { getApiError } from '@/lib/api-error'
import type { ProfileResponse } from '@/types'

function getFriendLabelKey(isFriend: boolean, pending: boolean) {
  if (isFriend) return 'profile.is_friend' as const
  if (pending) return 'profile.cancel_friend_request' as const
  return 'profile.send_friend_request' as const
}

function getRelationshipView(
  profile: ProfileResponse,
  rel?: {
    blocked?: boolean
    friend?: boolean
    following?: boolean
    friend_request_status?: string
  },
  myRole?: string
) {
  const isFriend = rel?.friend ?? profile.relationships?.is_friend ?? false
  const following = rel?.following ?? profile.relationships?.is_following ?? false
  const pending =
    (rel?.friend_request_status ?? profile.relationships?.friend_request_status) ===
    'PENDING'

  return {
    blocked: rel?.blocked === true,
    isFriend,
    following,
    pending,
    sameRole:
      (myRole === 'STUDENT' || myRole === 'LECTURER') && myRole === profile.role,
    friendLabelKey: getFriendLabelKey(isFriend, pending),
    friendVariant: isFriend ? ('default' as const) : ('filled' as const),
    followLabelKey: following
      ? ('social.unfollow' as const)
      : ('social.follow' as const),
  }
}

export function ProfileActions({
  profile,
  myRole,
  onReport,
}: Readonly<{
  profile: ProfileResponse
  myRole?: string
  onReport: () => void
}>) {
  const { t } = useTranslation()
  const { t: tp } = useTranslation('portal')
  const [confirm, setConfirm] = useState<'unfriend' | 'block' | 'unblock'>()
  const stats = useRelationshipStatsQuery(profile.user_id ?? 0)
  const send = useSendFriendRequestMutation()
  const unfriend = useUnfriendMutation()
  const block = useBlockUserMutation()
  const unblock = useUnblockUserMutation()
  const follow = useFollowMutation()
  const busy = [send, unfriend, block, unblock, follow].some((m) => m.isPending)

  const {
    blocked,
    isFriend,
    following,
    pending,
    sameRole,
    friendLabelKey,
    friendVariant,
    followLabelKey,
  } = getRelationshipView(profile, stats.data?.relationship_with_me, myRole)

  async function perform(
    action: 'send' | 'unfriend' | 'block' | 'unblock' | 'follow'
  ) {
    const userId = profile.user_id
    if (!userId || busy) return
    const handlers = {
      send: () => send.mutateAsync({ addressee_id: userId }),
      unfriend: () => unfriend.mutateAsync(userId),
      block: () => block.mutateAsync(userId),
      unblock: () => unblock.mutateAsync(userId),
      follow: () => follow.mutateAsync({ id: userId, following }),
    }
    try {
      await handlers[action]()
      toast.success(t('social.saved'))
      setConfirm(undefined)
    } catch (error) {
      toast.error(getApiError(error, t('zone2.actionError')))
    }
  }

  return (
    <Group component="section" gap="xs" wrap="wrap">
      {blocked ? (
        <Button
          disabled={busy}
          variant="default"
          size="sm"
          onClick={() => setConfirm('unblock')}
        >
          {t('profile.unblock_user')}
        </Button>
      ) : (
        <>
          <Button
            component={Link}
            to={`/messages?userId=${profile.user_id}`}
            variant="light"
            color="brand"
            size="sm"
          >
            {t('profile.message_integration')}
          </Button>
          {sameRole ? (
            <Button
              size="sm"
              disabled={busy || pending}
              variant={friendVariant}
              color="brand"
              onClick={() =>
                isFriend ? setConfirm('unfriend') : void perform('send')
              }
            >
              {t(friendLabelKey)}
            </Button>
          ) : null}
          <Button
            size="sm"
            disabled={busy}
            variant="default"
            onClick={() => {
              void perform('follow')
            }}
          >
            {t(followLabelKey)}
          </Button>
        </>
      )}

      <Menu position="bottom-end" shadow="md">
        <Menu.Target>
          <ActionIcon
            variant="default"
            size="lg"
            aria-label={tp('profileActions')}
          >
            <IconDots size={18} />
          </ActionIcon>
        </Menu.Target>
        <Menu.Dropdown>
          {pending && !blocked ? (
            <Menu.Item component={Link} to="/friends?tab=RECEIVED">
              {t('friends.tab_received')}
            </Menu.Item>
          ) : null}
          {!blocked ? (
            <Menu.Item
              disabled={busy}
              color="danger"
              leftSection={<IconUserOff size={16} />}
              onClick={() => setConfirm('block')}
            >
              {t('zone2.blockUser')}
            </Menu.Item>
          ) : null}
          <Menu.Item leftSection={<IconFlag size={16} />} onClick={onReport}>
            {t('report.submit')}
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>

      <Modal
        opened={Boolean(confirm)}
        onClose={() => {
          if (!busy) setConfirm(undefined)
        }}
        title={t('social.confirmAction')}
        centered
        size="sm"
      >
        <Stack gap="md">
          <Text size="sm" c="dimmed">
            {t('social.confirmConnection')}
          </Text>
          <Group justify="flex-end" gap="sm">
            <Button
              variant="default"
              disabled={busy}
              onClick={() => setConfirm(undefined)}
            >
              {t('common.cancel')}
            </Button>
            <Button
              color="danger"
              loading={busy}
              onClick={() => {
                if (confirm) void perform(confirm)
              }}
            >
              {t('common.confirm', 'Xác nhận')}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Group>
  )
}
