import { Button, type ButtonProps } from '@mantine/core'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { useCreateDirectConversationMutation } from '@/queries/useChatQuery'
import { getApiError } from '@/lib/api-error'
import { toast } from '@/lib/toast'

type Props = Pick<ButtonProps, 'flex' | 'leftSection'> & { userId?: number }

export function DirectMessageButton({ userId, ...props }: Readonly<Props>) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { mutate, isPending } = useCreateDirectConversationMutation()

  function openConversation() {
    if (!userId || isPending) return
    mutate(
      { target_user_id: userId },
      {
        onSuccess: ({ conversation_id: id }) => {
          if (id) navigate(`/messages/${id}`)
          else toast.error(t('zone2.actionError'))
        },
        onError: (error) => toast.error(getApiError(error, t('zone2.actionError'))),
      }
    )
  }

  return (
    <Button
      {...props}
      variant="light"
      color="brand"
      size="sm"
      disabled={!userId}
      loading={isPending}
      onClick={openConversation}
    >
      {t('profile.message_integration')}
    </Button>
  )
}
