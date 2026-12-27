import { lazy, type ComponentType, type LazyExoticComponent } from 'react'

/**
 * Lazy Loading with Automatic Chunk Retry (PERF-003)
 * Wraps React.lazy with automatic retry when a dynamic chunk import fails
 * due to transient network drops or new version deployment invalidating older chunks.
 */
export function lazyWithRetry<P extends object = Record<string, never>>(
  componentImport: () => Promise<{ default: ComponentType<P> }>,
  maxRetries = 2,
  intervalMs = 800
): LazyExoticComponent<ComponentType<P>> {
  return lazy(() => {
    return new Promise<{ default: ComponentType<P> }>((resolve, reject) => {
      let attempts = 0

      const tryImport = () => {
        attempts++
        componentImport()
          .then((mod) => {
            if (typeof window !== 'undefined') {
              sessionStorage.removeItem('chunk_reload_flag')
            }
            resolve(mod)
          })
          .catch((error) => {
            if (attempts <= maxRetries) {
              setTimeout(tryImport, intervalMs)
            } else {
              // If in browser and chunk failed repeatedly, attempt a one-time force reload
              const hasReloaded = typeof window !== 'undefined' && sessionStorage.getItem('chunk_reload_flag')
              if (!hasReloaded && typeof window !== 'undefined') {
                sessionStorage.setItem('chunk_reload_flag', 'true')
                window.location.reload()
                return
              }
              reject(error)
            }
          })
      }

      tryImport()
    })
  })
}
