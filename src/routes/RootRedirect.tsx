import { Navigate } from 'react-router-dom'
import { useAuthStore } from '@/stores/authStore'

export function RootRedirect() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const hasUser = useAuthStore((s) => Boolean(s.user))
  const userRoles = useAuthStore((s) => s.user?.roles)
  const token = useAuthStore((s) => s.token)
  const hasHydrated = useAuthStore((s) => s.hasHydrated)

  if (!hasHydrated) {
    return null
  }

  if (!isAuthenticated || !hasUser || !token) {
    return <Navigate to="/login" replace />
  }

  const isTeacher = (userRoles ?? []).some((r) =>
    ['teacher', 'LECTURER', 'admin', 'ADMIN'].includes(r)
  )

  if (isTeacher) {
    return <Navigate to="/teacher/dashboard" replace />
  }

  return <Navigate to="/feed" replace />
}

