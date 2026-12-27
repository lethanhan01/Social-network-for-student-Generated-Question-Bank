import { useEffect, useRef } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuthStore, type Role } from '@/stores/authStore'
import { toast } from '@/lib/toast'
import type { ProtectedRouteProps } from './protected-route.types'

export function ProtectedRoute({
  allowedRoles,
  children,
}: Readonly<ProtectedRouteProps> = {}) {
  const { t } = useTranslation('common')
  const hasUser = useAuthStore((state) => Boolean(state.user))
  const userRoles = useAuthStore((state) => state.user?.roles)
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const token = useAuthStore((state) => state.token)
  const hasHydrated = useAuthStore((state) => state.hasHydrated)
  const hasWarnedRef = useRef(false)

  const isRoleDenied = Boolean(
    hasUser &&
      userRoles &&
      allowedRoles &&
      allowedRoles.length > 0 &&
      !userRoles.some((r) => allowedRoles.includes(r as Role))
  )

  useEffect(() => {
    if (isRoleDenied && !hasWarnedRef.current) {
      hasWarnedRef.current = true
      toast.error(
        t('errors.forbidden', 'Bạn không có quyền truy cập chức năng này.')
      )
    }
  }, [isRoleDenied, t])

  if (!hasHydrated) {
    return null
  }

  if (!isAuthenticated || !hasUser || !token) {
    return <Navigate to="/login" replace />
  }

  if (isRoleDenied) {
    const isTeacher = (userRoles ?? []).some((r) =>
      ['teacher', 'LECTURER', 'admin', 'ADMIN'].includes(r)
    )
    const fallbackPath = isTeacher ? '/teacher/dashboard' : '/feed'
    return <Navigate to={fallbackPath} replace />
  }

  return children ? <>{children}</> : <Outlet />
}

export type { ProtectedRouteProps } from './protected-route.types'
