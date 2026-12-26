import { Suspense, useEffect } from 'react'
import { useComputedColorScheme } from '@mantine/core'
import { FullScreenLoader } from './components/shared/spinner/Spinner'
import { ErrorBoundary } from './components/shared/error-boundary/ErrorBoundary'
import { AppRoutes } from './routes'

function useSyncLegacyThemeAttribute() {
  const computedColorScheme = useComputedColorScheme('light')

  useEffect(() => {
    document.documentElement.dataset.theme = computedColorScheme
    document.documentElement.style.colorScheme = computedColorScheme
  }, [computedColorScheme])
}

export default function App() {
  useSyncLegacyThemeAttribute()

  return (
    <ErrorBoundary>
      <Suspense fallback={<FullScreenLoader />}>
        <AppRoutes />
      </Suspense>
    </ErrorBoundary>
  )
}
