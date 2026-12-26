import { Suspense } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { AppShell } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { Topbar } from '@/components/shared/topbar/Topbar'
import { BottomNavBar } from '@/components/shared/navigation/BottomNavBar'
import { MobileNavDrawer } from '@/components/shared/navigation/MobileNavDrawer'
import { PageLoader } from '@/components/shared/spinner/Spinner'
import { ErrorBoundary } from '@/components/shared/error-boundary/ErrorBoundary'
import layout from '@/styles/layout.module.css'
import classes from './DashboardLayout.module.css'

export default function DashboardLayout() {
  const [mobileOpened, { toggle: toggleMobile, close: closeMobile }] =
    useDisclosure(false)
  const location = useLocation()
  const isMessagesRoute = /^\/messages(?:\/\d+)?$/.test(location.pathname)

  return (
    <AppShell
      header={{ height: 60 }}
      padding={isMessagesRoute ? 0 : 'md'}
    >
      <AppShell.Header component="div">
        <Topbar
          isMobileMenuOpen={mobileOpened}
          onToggleMobileMenu={toggleMobile}
        />
      </AppShell.Header>

      <MobileNavDrawer isOpen={mobileOpened} onClose={closeMobile} />

      <AppShell.Main
        className={
          isMessagesRoute ? layout.fullHeightShell : classes.mainWithBottomNav
        }
      >
        <ErrorBoundary>
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </AppShell.Main>

      {isMessagesRoute ? null : <BottomNavBar />}
    </AppShell>
  )
}
