import { Suspense, useEffect } from 'react'
import { FullScreenLoader } from './components/shared/spinner/Spinner'
import { ErrorBoundary } from './components/shared/error-boundary/ErrorBoundary'
import { AppRoutes } from './routes'

export default function App() {
  useEffect(() => {
    const handlePreloadError = (event: Event) => {
      event.preventDefault()
      if (!sessionStorage.getItem('chunk_reload_flag')) {
        sessionStorage.setItem('chunk_reload_flag', 'true')
        window.location.reload()
      }
    }
    window.addEventListener('vite:preloadError', handlePreloadError)
    return () => window.removeEventListener('vite:preloadError', handlePreloadError)
  }, [])

  return (
    <ErrorBoundary>
      <Suspense fallback={<FullScreenLoader />}>
        <AppRoutes />
      </Suspense>
    </ErrorBoundary>
  )
}
