import { lazy, Suspense, useEffect, useRef, useState, type SyntheticEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { EmojiClickData } from 'emoji-picker-react'
import {
  ActionIcon,
  Box,
  CloseButton,
  FileButton,
  Group,
  Image,
  Paper,
  Popover,
  Text,
  TextInput,
  useComputedColorScheme,
} from '@mantine/core'
import { IconMoodSmile, IconPhotoPlus, IconSend, IconThumbUp, IconX } from '@tabler/icons-react'
import { uploadSingleMedia } from '@/services/media-upload.service'
import { toast } from '@/lib/toast'
import { getApiError } from '@/lib/api-error'
import type { MessageDto } from '@/types'
import surfaces from '@/styles/surfaces.module.css'
import classes from './chat.module.css'

const LazyEmojiPicker = lazy(() => import('emoji-picker-react'))

const TYPING_THROTTLE_MS = 1500
const TYPING_IDLE_STOP_MS = 2500

export interface ChatComposerProps {
  replyTo: MessageDto | null
  onClearReply: () => void
  onSend: (content: string, type: 'TEXT' | 'IMAGE', urls?: string[]) => Promise<boolean>
  onSendTyping: (isTyping: boolean) => void
}

export function ChatComposer({
  replyTo,
  onClearReply,
  onSend,
  onSendTyping,
}: Readonly<ChatComposerProps>) {
  const { t } = useTranslation('chat')
  const colorScheme = useComputedColorScheme('light')
  const [text, setText] = useState('')
  const [mediaUrl, setMediaUrl] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [isEmojiOpen, setIsEmojiOpen] = useState(false)
  const resetFileRef = useRef<() => void>(null)
  const lastTypingSentRef = useRef(0)
  const isTypingActiveRef = useRef(false)
  const stopTypingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  function stopTypingNow() {
    if (stopTypingTimerRef.current) {
      clearTimeout(stopTypingTimerRef.current)
      stopTypingTimerRef.current = null
    }
    if (isTypingActiveRef.current) {
      isTypingActiveRef.current = false
      lastTypingSentRef.current = 0
      onSendTyping(false)
    }
  }

  useEffect(() => {
    return () => {
      if (stopTypingTimerRef.current) clearTimeout(stopTypingTimerRef.current)
      if (isTypingActiveRef.current) {
        isTypingActiveRef.current = false
        onSendTyping(false)
      }
    }
  }, [onSendTyping])

  function handleTextChange(val: string) {
    setText(val)
    if (val.length === 0) {
      stopTypingNow()
      return
    }
    const now = Date.now()
    if (!isTypingActiveRef.current || now - lastTypingSentRef.current >= TYPING_THROTTLE_MS) {
      isTypingActiveRef.current = true
      lastTypingSentRef.current = now
      onSendTyping(true)
    }
    if (stopTypingTimerRef.current) clearTimeout(stopTypingTimerRef.current)
    stopTypingTimerRef.current = setTimeout(() => {
      stopTypingTimerRef.current = null
      if (isTypingActiveRef.current) {
        isTypingActiveRef.current = false
        lastTypingSentRef.current = 0
        onSendTyping(false)
      }
    }, TYPING_IDLE_STOP_MS)
  }

  async function handleImageSelect(file: File | null) {
    if (!file) return
    setIsUploading(true)
    try {
      const res = await uploadSingleMedia(file, 'CHAT')
      setMediaUrl(res.url ?? null)
    } catch (err) {
      toast.error(getApiError(err))
    } finally {
      setIsUploading(false)
      resetFileRef.current?.()
    }
  }

  function handleEmojiClick(data: EmojiClickData) {
    setText((prev) => prev + data.emoji)
    setIsEmojiOpen(false)
  }

  async function submitContent(content: string, type: 'TEXT' | 'IMAGE', urls?: string[]) {
    const prevText = text
    const prevMedia = mediaUrl
    setText('')
    setMediaUrl(null)
    stopTypingNow()
    const ok = await onSend(content, type, urls)
    if (!ok) {
      setText(prevText)
      setMediaUrl(prevMedia)
    }
  }

  function handleSubmit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!text.trim() && !mediaUrl) return
    if (mediaUrl) {
      void submitContent(text.trim() || t('sentImage'), 'IMAGE', [mediaUrl])
    } else {
      void submitContent(text.trim(), 'TEXT')
    }
  }

  return (
    <Box component="footer" className={classes.chatComposer}>
      {replyTo ? (
        <Paper className={surfaces.subtleSurface} radius="md" px="sm" py="xs" mb="xs">
          <Group justify="space-between" wrap="nowrap" gap="xs">
            <Text size="xs" c="dimmed" truncate="end">
              {t('replyingTo', { name: replyTo.sender_name || 'bạn bè' })}: {replyTo.content}
            </Text>
            <CloseButton size="xs" onClick={onClearReply} aria-label={t('cancelReply')} />
          </Group>
        </Paper>
      ) : null}

      {mediaUrl ? (
        <Box className={classes.chatMediaPreviewWrap}>
          <Image src={mediaUrl} alt="Upload preview" className={classes.chatMediaPreviewImage} />
          <ActionIcon
            variant="default"
            size="xs"
            radius="xl"
            onClick={() => setMediaUrl(null)}
            aria-label={t('deletePhoto')}
            className={classes.chatMediaRemoveBtn}
          >
            <IconX size={12} />
          </ActionIcon>
        </Box>
      ) : null}

      <Box component="form" onSubmit={handleSubmit} noValidate>
        <Group gap="xs" wrap="nowrap" align="center">
          <FileButton resetRef={resetFileRef} onChange={handleImageSelect} accept="image/*">
            {(props) => (
              <ActionIcon
                {...props}
                variant="subtle"
                color="neutral"
                size="lg"
                radius="xl"
                loading={isUploading}
                aria-label={t('uploadImage')}
              >
                <IconPhotoPlus size={19} />
              </ActionIcon>
            )}
          </FileButton>

          <Popover opened={isEmojiOpen} onChange={setIsEmojiOpen} position="top-start" shadow="md">
            <Popover.Target>
              <ActionIcon
                variant="subtle"
                color="neutral"
                size="lg"
                radius="xl"
                onClick={() => setIsEmojiOpen((prev) => !prev)}
                aria-label={t('emojiPicker')}
              >
                <IconMoodSmile size={19} />
              </ActionIcon>
            </Popover.Target>
            <Popover.Dropdown p={0}>
              {isEmojiOpen ? (
                <Suspense fallback={null}>
                  <LazyEmojiPicker
                    onEmojiClick={handleEmojiClick}
                    theme={colorScheme as never}
                    lazyLoadEmojis
                  />
                </Suspense>
              ) : null}
            </Popover.Dropdown>
          </Popover>

          <TextInput
            value={text}
            onChange={(e) => handleTextChange(e.currentTarget.value)}
            placeholder={t('typeMessage')}
            aria-label={t('typeMessage')}
            radius="xl"
            className={classes.chatComposerInput}
          />

          {!text.trim() && !mediaUrl ? (
            <ActionIcon
              variant="subtle"
              color="brand"
              size="lg"
              radius="xl"
              onClick={() => {
                void submitContent('👍', 'TEXT')
              }}
              aria-label={t('likeThumb')}
            >
              <IconThumbUp size={19} />
            </ActionIcon>
          ) : (
            <ActionIcon
              type="submit"
              variant="filled"
              color="brand"
              size="lg"
              radius="xl"
              disabled={isUploading}
              aria-label={t('send')}
            >
              <IconSend size={16} />
            </ActionIcon>
          )}
        </Group>
      </Box>
    </Box>
  )
}
