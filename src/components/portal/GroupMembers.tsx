import { useTranslation } from 'react-i18next'
import {
  ActionIcon,
  Avatar,
  Divider,
  Group,
  NativeSelect,
  Paper,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import { IconUserMinus } from '@tabler/icons-react'
import type { ConversationMemberDto } from '@/types'
import type { GroupAction } from './group.types'
import surfaces from '@/styles/surfaces.module.css'

export function GroupMembers({
  members,
  userId,
  busy,
  onAction,
}: Readonly<{
  members: ConversationMemberDto[]
  userId: number
  busy: boolean
  onAction: (action: GroupAction) => void
}>) {
  const { t } = useTranslation('portal')
  const me = members.find((member) => member.user_id === userId)

  return (
    <Stack component="section" gap="sm">
      <Divider />
      <Title order={3} size="h5">
        {t('group.members', { count: members.length })}
      </Title>

      {members.map((member) => {
        const other = !!member.user_id && member.user_id !== userId
        const canRemove =
          other &&
          member.role !== 'CHIEF' &&
          (me?.role === 'CHIEF' ||
            (me?.role === 'VILLAGE_ELDER' && member.role === 'VILLAGER'))

        return (
          <Paper
            key={member.user_id}
            component="article"
            radius="md"
            p="sm"
            className={surfaces.subtleSurface}
          >
            <Stack gap="xs">
              <Group justify="space-between" wrap="nowrap">
                <Group gap="sm" wrap="nowrap" miw={0} flex={1}>
                  <Avatar
                    src={member.avatar_url ?? undefined}
                    alt={member.full_name ?? ''}
                    size="sm"
                    radius="xl"
                    color="brand"
                  />
                  <Stack gap={0} miw={0} flex={1}>
                    <Text size="sm" fw={600} truncate>
                      {member.full_name}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {t(`group.roles.${member.role ?? 'VILLAGER'}`)}
                    </Text>
                  </Stack>
                </Group>

                {canRemove ? (
                  <ActionIcon
                    variant="subtle"
                    color="danger"
                    disabled={busy}
                    aria-label={t('group.remove')}
                    onClick={() =>
                      onAction({ kind: 'remove', userId: member.user_id ?? 0 })
                    }
                  >
                    <IconUserMinus size={16} />
                  </ActionIcon>
                ) : null}
              </Group>

              {me?.role === 'CHIEF' && other ? (
                <NativeSelect
                  id={`group-role-${member.user_id}`}
                  aria-label={t('group.roleFor', { name: member.full_name })}
                  value={member.role ?? 'VILLAGER'}
                  disabled={busy}
                  data={(['CHIEF', 'VILLAGE_ELDER', 'VILLAGER'] as const).map(
                    (value) => ({
                      value,
                      label: t(`group.roles.${value}`),
                    })
                  )}
                  onChange={(event) => {
                    const value = event.currentTarget.value
                    const role = (
                      ['CHIEF', 'VILLAGE_ELDER', 'VILLAGER'] as const
                    ).find((item) => item === value)
                    if (role) {
                      onAction({
                        kind: 'role',
                        userId: member.user_id ?? 0,
                        role,
                      })
                    }
                  }}
                />
              ) : null}
            </Stack>
          </Paper>
        )
      })}
    </Stack>
  )
}
