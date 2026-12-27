import React from 'react'
import ReactDOM from 'react-dom/client'
import './lib/i18n' // must be before App
import { MantineProvider } from '@mantine/core'
import { ModalsProvider } from '@mantine/modals'
import { Notifications } from '@mantine/notifications'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { onLogout } from './stores/authStore'
import { theme } from './theme'
import './styles/globals.css'

function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (failureCount >= 1) return false
  const status = (error as { response?: { status?: number } })?.response?.status
  if (status != null && status >= 400 && status < 500) return false
  const name = (error as { name?: string })?.name
  if (name === 'CanceledError' || name === 'AbortError') return false
  return true
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: shouldRetryQuery,
      staleTime: 1000 * 60 * 5, // 5 minutes
      gcTime: 1000 * 60 * 30, // 30 minutes garbage collection
      refetchOnWindowFocus: false,
    },
  },
})

// Clear query cache on logout to avoid session leaks; websocket.service registers its own disconnect listener when loaded.
onLogout(() => {
  queryClient.clear()
})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <QueryClientProvider client={queryClient}>
        <MantineProvider theme={theme} defaultColorScheme="auto">
          <ModalsProvider>
            <Notifications />
            <App />
          </ModalsProvider>
        </MantineProvider>
      </QueryClientProvider>
    </BrowserRouter>
  </React.StrictMode>
)
