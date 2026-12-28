import { lazy, Suspense, useEffect, useRef, useState, type KeyboardEvent, type SyntheticEvent } from 'react'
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
  Stack,
  Text,
  Textarea,
  Tooltip,
  useComputedColorScheme,
} from '@mantine/core'
import { IconMoodSmile, IconPhotoPlus, IconSend, IconThumbUp, IconX } from '@tabler/icons-react'
import { uploadMultipleMedia } from '@/services/media-upload.service'
import { toast } from '@/lib/toast'
import { getApiError } from '@/lib/api-error'
import type { MessageDto } from '@/types'
import surfaces from '@/styles/surfaces.module.css'
import classes from './chat.module.css'

const LazyEmojiPicker = lazy(() => import('emoji-picker-react'))

const TYPING_THROTTLE_MS = 1500
const TYPING_IDLE_STOP_MS = 2500
const MAX_CHAT_IMAGES = 10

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
  const [mediaUrls, setMediaUrls] = useState<string[]>([])
  const [isUploading, setIsUploading] = useState(false)
  const [isEmojiOpen, setIsEmojiOpen] = useState(false)
  const inputRef = useRef<HTMLTextAreaElement>(null)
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

  useEffect(() => {
    if (replyTo) {
      inputRef.current?.focus()
    }
  }, [replyTo])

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

  async function handleImagesSelect(files: File[]) {
    if (files.length === 0) return
    const remaining = MAX_CHAT_IMAGES - mediaUrls.length
    if (remaining <= 0) {
      toast.warning(t('maxImagesReached', { max: MAX_CHAT_IMAGES }))
      resetFileRef.current?.()
      return
    }

    const batch = files.slice(0, remaining)
    if (files.length > remaining) {
      toast.warning(
        t('maxImagesTruncated', {
          accepted: batch.length,
          dropped: files.length - remaining,
          max: MAX_CHAT_IMAGES,
        })
      )
    }

    setIsUploading(true)
    try {
      const uploaded = await uploadMultipleMedia(batch, 'CHAT')
      const urls = uploaded.map((item) => item.url).filter((url): url is string => Boolean(url))
      if (urls.length > 0) {
        setMediaUrls((prev) => [...prev, ...urls].slice(0, MAX_CHAT_IMAGES))
      }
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
    requestAnimationFrame(() => inputRef.current?.focus())
  }

  async function submitContent(content: string, type: 'TEXT' | 'IMAGE', urls?: string[]) {
    const prevText = text
    const prevMedia = mediaUrls
    setText('')
    setMediaUrls([])
    stopTypingNow()
    const ok = await onSend(content, type, urls)
    if (!ok) {
      setText(prevText)
      setMediaUrls(prevMedia)
    }
  }

  function submitCurrentInput() {
    if (isUploading) return
    if (!text.trim() && mediaUrls.length === 0) return
    if (mediaUrls.length > 0) {
      void submitContent(text.trim() || t('sentImage'), 'IMAGE', mediaUrls)
    } else {
      void submitContent(text.trim(), 'TEXT')
    }
  }

  function handleSubmit(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault()
    submitCurrentInput()
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      submitCurrentInput()
    }
  }

  return (
    <Box component="footer" className={classes.chatComposer}>
      {replyTo ? (
        <Paper
          className={`${surfaces.subtleSurface} ${classes.chatReplyBar}`}
          radius="sm"
          px="sm"
          py="xs"
          mb="xs"
        >
          <Group justify="space-between" wrap="nowrap" gap="xs">
            <Stack gap={0} miw={0} flex={1}>
              <Text size="xs" fw={600} truncate="end">
                {t('replyingTo', { name: replyTo.sender_name || t('sender') })}
              </Text>
              <Text size="xs" c="dimmed" truncate="end">
                {replyTo.content || t('imageAttachment')}
              </Text>
            </Stack>
            <CloseButton size="xs" onClick={onClearReply} aria-label={t('cancelReply')} />
          </Group>
        </Paper>
      ) : null}

      {mediaUrls.length > 0 ? (
        <Box className={classes.chatMediaPreviewList}>
          {mediaUrls.map((url, index) => (
            <Box key={`${url}-${index}`} className={classes.chatMediaPreviewWrap}>
              <Image
                src={url}
                alt={t('imageAttachment')}
                className={classes.chatMediaPreviewImage}
              />
              <ActionIcon
                variant="default"
                size="xs"
                onClick={() => setMediaUrls((prev) => prev.filter((_, i) => i !== index))}
                aria-label={t('deletePhoto')}
                className={classes.chatMediaRemoveBtn}
              >
                <IconX size={12} />
              </ActionIcon>
            </Box>
          ))}
        </Box>
      ) : null}

      <Box component="form" onSubmit={handleSubmit} noValidate>
        <Group gap="xs" wrap="nowrap" align="flex-end">
          <FileButton
            resetRef={resetFileRef}
            onChange={handleImagesSelect}
            accept="image/*"
            multiple
            disabled={isUploading || mediaUrls.length >= MAX_CHAT_IMAGES}
          >
            {(props) => (
              <Tooltip
                label={
                  mediaUrls.length >= MAX_CHAT_IMAGES
                    ? t('maxImagesReached', { max: MAX_CHAT_IMAGES })
                    : t('uploadImage')
                }
                openDelay={350}
              >
                <ActionIcon
                  {...props}
                  variant="subtle"
                  color="neutral"
                  size="lg"
                  loading={isUploading}
                  disabled={isUploading || mediaUrls.length >= MAX_CHAT_IMAGES}
                  aria-label={t('uploadImage')}
                >
                  <IconPhotoPlus size={19} />
                </ActionIcon>
              </Tooltip>
            )}
          </FileButton>

          <Popover opened={isEmojiOpen} onChange={setIsEmojiOpen} position="top-start" shadow="md">
            <Popover.Target>
              <Tooltip label={t('emojiPicker')} openDelay={350}>
                <ActionIcon
                  variant="subtle"
                  color="neutral"
                  size="lg"
                  onClick={() => setIsEmojiOpen((prev) => !prev)}
                  aria-label={t('emojiPicker')}
                >
                  <IconMoodSmile size={19} />
                </ActionIcon>
              </Tooltip>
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

          <Textarea
            ref={inputRef}
            value={text}
            onChange={(e) => handleTextChange(e.currentTarget.value)}
            onKeyDown={handleKeyDown}
            placeholder={t('typeMessage')}
            aria-label={t('typeMessage')}
            autosize
            minRows={1}
            maxRows={4}
            className={classes.chatComposerInput}
          />

          {!text.trim() && mediaUrls.length === 0 ? (
            <Tooltip label={t('likeThumb')} openDelay={350}>
              <ActionIcon
                variant="subtle"
                color="brand"
                size="lg"
                onClick={() => {
                  void submitContent('👍', 'TEXT')
                }}
                aria-label={t('likeThumb')}
              >
                <IconThumbUp size={19} />
              </ActionIcon>
            </Tooltip>
          ) : (
            <Tooltip label={t('send')} openDelay={350}>
              <ActionIcon
                type="submit"
                color="brand"
                size="lg"
                disabled={isUploading}
                aria-label={t('send')}
              >
                <IconSend size={16} />
              </ActionIcon>
            </Tooltip>
          )}
        </Group>
      </Box>
    </Box>
  )
}
