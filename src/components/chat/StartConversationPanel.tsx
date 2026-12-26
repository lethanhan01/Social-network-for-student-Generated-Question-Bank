import { useTranslation } from 'react-i18next'
import { Box, Button, Center, Stack, Text, ThemeIcon, Title } from '@mantine/core'
import { IconArrowLeft, IconMessageCircle } from '@tabler/icons-react'
import { useCreateDirectConversationMutation } from '@/hooks/queries/useChatQuery'
import { getApiError } from '@/lib/api-error'
import { toast } from '@/lib/toast'
import layout from '@/styles/layout.module.css'
import surfaces from '@/styles/surfaces.module.css'
import classes from './chat.module.css'

export function StartConversationPanel({
  targetId,
  onCreated,
  onBack,
}: Readonly<{
  targetId: number
  onCreated: (id: number) => void
  onBack: () => void
}>) {
  const { t } = useTranslation()
  const { t: tc } = useTranslation('chat')
  const create = useCreateDirectConversationMutation()

  async function start() {
    if (create.isPending) return
    try {
      const conversation = await create.mutateAsync({ target_user_id: targetId })
      if (!conversation.conversation_id) throw new Error(t('zone2.actionError'))
      onCreated(conversation.conversation_id)
    } catch (cause) {
      toast.error(getApiError(cause, t('zone2.actionError')))
    }
  }

  return (
    <Box
      component="section"
      flex={1}
      p="md"
      className={`${layout.panelColumn} ${surfaces.bodySurface}`}
    >
      <Button
        variant="subtle"
        color="neutral"
        size="sm"
        leftSection={<IconArrowLeft size={16} />}
        onClick={onBack}
        className={classes.chatStartBackBtn}
      >
        {tc('conversationList')}
      </Button>
      <Center flex={1}>
        <Stack align="center" gap="sm" ta="center" maw={360}>
          <ThemeIcon size="xl" radius="xl" variant="light" color="brand">
            <IconMessageCircle size={28} />
          </ThemeIcon>
          <Title order={2} size="h4">
            {t('social.startConversation')}
          </Title>
          <Text size="sm" c="dimmed">
            {t('social.startConversationDescription')}
          </Text>
          <Button
            color="brand"
            loading={create.isPending}
            onClick={() => {
              void start()
            }}
          >
            {t('social.startConversation')}
          </Button>
        </Stack>
      </Center>
    </Box>
  )
}
