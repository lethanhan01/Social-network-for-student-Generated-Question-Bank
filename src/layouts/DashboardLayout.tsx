import { Suspense } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Anchor, AppShell } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { useTranslation } from 'react-i18next'
import { Topbar } from '@/components/shared/topbar/Topbar'
import { BottomNavBar } from '@/components/shared/navigation/BottomNavBar'
import { MobileNavDrawer } from '@/components/shared/navigation/MobileNavDrawer'
import { PageLoader } from '@/components/shared/spinner/Spinner'
import { ErrorBoundary } from '@/components/shared/error-boundary/ErrorBoundary'
import layout from '@/styles/layout.module.css'
import surfaces from '@/styles/surfaces.module.css'
import classes from './DashboardLayout.module.css'

export default function DashboardLayout() {
  const { t } = useTranslation('common')
  const [mobileOpened, { toggle: toggleMobile, close: closeMobile }] =
    useDisclosure(false)
  const location = useLocation()
  const isMessagesRoute = /^\/messages(?:\/\d+)?$/.test(location.pathname)
  const isFeedRoute = location.pathname === '/feed'

  const mainClassName = isMessagesRoute
    ? layout.viewportLockedShell
    : isFeedRoute
      ? `${classes.mainWithBottomNav} ${surfaces.subtleSurface}`
      : classes.mainWithBottomNav

  return (
    <AppShell
      header={{ height: 56 }}
      padding={isMessagesRoute ? 0 : isFeedRoute ? 'xs' : 'md'}
    >
      <Anchor href="#main-content" className={classes.skipLink}>
        {t('nav.skipToContent')}
      </Anchor>

      <AppShell.Header component="div">
        <Topbar
          isMobileMenuOpen={mobileOpened}
          onToggleMobileMenu={toggleMobile}
        />
      </AppShell.Header>

      <MobileNavDrawer isOpen={mobileOpened} onClose={closeMobile} />

      <AppShell.Main id="main-content" className={mainClassName}>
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
