import { useState, useCallback } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Box } from '@mantine/core'
import { ChatSidebar } from '@/components/chat/ChatSidebar'
import { ChatConversationView } from '@/components/chat/ChatConversationView'
import { NewChatModal } from '@/components/chat/NewChatModal'
import { StartConversationPanel } from '@/components/chat/StartConversationPanel'
import { useChatRealtimeSync } from '@/hooks/queries/useChatQuery'
import classes from '@/components/chat/chat.module.css'

function validId(value: string | null | undefined) {
  return value && /^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value))
    ? Number(value)
    : undefined
}

export default function ChatPage() {
  const { conversationId: conversationIdParam } = useParams<{ conversationId?: string }>()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { t } = useTranslation('chat')
  const [isNewChatOpen, setIsNewChatOpen] = useState(false)

  const activeId = validId(conversationIdParam ?? params.get('conversation'))
  const targetId = activeId ? undefined : validId(params.get('userId'))
  const showConversation = Boolean(activeId || targetId)

  const { connectionStatus, typingUsers, sendTypingStatus } = useChatRealtimeSync(activeId)

  const handleSelectConversation = useCallback(
    (id: number) => {
      navigate(`/messages/${id}`)
    },
    [navigate]
  )

  const handleBackToList = useCallback(() => {
    navigate('/messages')
  }, [navigate])

  return (
    <Box className={classes.chatShell}>
      <Box
        component="aside"
        className={classes.chatSidebarPane}
        mod={{ 'hidden-mobile': showConversation }}
        aria-label={t('conversationList')}
      >
        <ChatSidebar
          activeId={activeId}
          onSelectConversation={handleSelectConversation}
          onOpenNewChat={() => setIsNewChatOpen(true)}
        />
      </Box>

      <Box
        component="section"
        className={classes.chatContentPane}
        mod={{ 'hidden-mobile': !showConversation }}
        aria-label={t('conversationContent')}
      >
        {targetId ? (
          <StartConversationPanel
            key={targetId}
            targetId={targetId}
            onCreated={handleSelectConversation}
            onBack={handleBackToList}
          />
        ) : (
          <ChatConversationView
            key={activeId ?? 'empty'}
            conversationId={activeId}
            onBackToList={handleBackToList}
            onOpenNewChat={() => setIsNewChatOpen(true)}
            connectionStatus={connectionStatus}
            typingUsers={typingUsers}
            onSendTyping={sendTypingStatus}
          />
        )}
      </Box>

      <NewChatModal
        open={isNewChatOpen}
        onClose={() => setIsNewChatOpen(false)}
        onCreated={handleSelectConversation}
      />
    </Box>
  )
}
