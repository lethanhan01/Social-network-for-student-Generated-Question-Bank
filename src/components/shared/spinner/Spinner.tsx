import { Center, Loader } from '@mantine/core'
import { useTranslation } from 'react-i18next'
import type { SpinnerProps, PageLoaderProps } from './spinner.types'

export function Spinner({ size = 24, className }: Readonly<SpinnerProps>) {
  return (
    <Loader
      size={size}
      color="brand"
      aria-hidden="true"
      className={className}
    />
  )
}

export function PageLoader({
  className,
  minHeight = '60vh',
  size = 36,
}: Readonly<PageLoaderProps>) {
  const { t } = useTranslation('common')
  return (
    <Center
      component="output"
      aria-label={t('loading')}
      mih={minHeight}
      w="100%"
      className={className}
    >
      <Loader size={size} color="brand" aria-hidden="true" />
    </Center>
  )
}

export function FullScreenLoader() {
  const { t } = useTranslation('common')
  return (
    <Center
      component="output"
      aria-label={t('loading')}
      mih="100dvh"
      w="100%"
    >
      <Loader size="lg" color="brand" aria-hidden="true" />
    </Center>
  )
}

export type { SpinnerProps, PageLoaderProps } from './spinner.types'
