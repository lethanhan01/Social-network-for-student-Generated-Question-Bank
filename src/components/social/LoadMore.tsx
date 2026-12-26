import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Stack } from '@mantine/core'
import { QueryFeedback } from './QueryFeedback'

export function LoadMore({
  query,
  autoLoad = false,
}: Readonly<{
  query: {
    hasNextPage: boolean
    isFetchingNextPage: boolean
    isFetchNextPageError: boolean
    isRefetching?: boolean
    error: unknown
    fetchNextPage: () => Promise<unknown>
  }
  autoLoad?: boolean
}>) {
  const { t } = useTranslation()
  const sentinelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (
      !autoLoad ||
      !query.hasNextPage ||
      query.isFetchingNextPage ||
      query.isRefetching ||
      query.isFetchNextPageError
    ) {
      return
    }
    const el = sentinelRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void query.fetchNextPage()
        }
      },
      { rootMargin: '200px' }
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [
    autoLoad,
    query.hasNextPage,
    query.isFetchingNextPage,
    query.isRefetching,
    query.isFetchNextPageError,
    query.fetchNextPage,
  ])

  return (
    <Stack component="footer" ref={sentinelRef} gap="sm" py="xs">
      {query.isFetchNextPageError ? (
        <QueryFeedback error={query.error} onRetry={query.fetchNextPage} />
      ) : null}
      {autoLoad ? (
        query.isFetchingNextPage ? (
          <QueryFeedback pending onRetry={query.fetchNextPage} />
        ) : null
      ) : query.hasNextPage ? (
        <Button
          variant="outline"
          color="neutral"
          fullWidth
          mih={44}
          loading={query.isFetchingNextPage}
          onClick={() => {
            void query.fetchNextPage()
          }}
        >
          {t('social.loadMore')}
        </Button>
      ) : null}
    </Stack>
  )
}
