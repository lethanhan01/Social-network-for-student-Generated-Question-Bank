import { lazy, type ComponentType } from 'react'
import { Navigate, type RouteObject } from 'react-router-dom'
import { ProtectedRoute } from '@/components/shared/protected-route/ProtectedRoute'
import { preloadNamespaces, type AppNamespace } from '@/lib/i18n'
import { LegacyRedirect } from './LegacyRedirect'

const lazyWithNs = <T extends { default: ComponentType }>(
  loader: () => Promise<T>,
  ns: AppNamespace[]
) => lazy(() => Promise.all([loader(), preloadNamespaces(ns)]).then(([mod]) => mod))

const DashboardLayout = lazy(() => import('@/layouts/DashboardLayout'))

const DashboardPage = lazyWithNs(() => import('@/pages/student/dashboard/DashboardPage'), ['academic'])
const PracticePage = lazyWithNs(() => import('@/pages/student/practice/PracticePage'), ['academic', 'portal'])
const ProposalsPage = lazyWithNs(() => import('@/pages/student/proposals/ProposalsPage'), ['academic', 'portal'])
const SubjectsPage = lazyWithNs(() => import('@/pages/student/subjects/SubjectsPage'), ['academic', 'portal'])
const QuestionAnalyticsPage = lazyWithNs(() => import('@/pages/student/questions/QuestionAnalyticsPage'), ['academic', 'portal'])
const LeaderboardPage = lazyWithNs(() => import('@/pages/student/gamification/LeaderboardPage'), ['gamification'])
const MinigamesPage = lazyWithNs(() => import('@/pages/student/gamification/MinigamesPage'), ['gamification'])
const ShopPage = lazyWithNs(() => import('@/pages/student/gamification/ShopPage'), ['gamification'])

export const studentRoutes: RouteObject[] = [
  {
    element: <ProtectedRoute allowedRoles={['STUDENT', 'student']} />,
    children: [
      {
        element: <DashboardLayout />,
        children: [
          { path: '/student/dashboard', element: <DashboardPage /> },
          { path: '/student/practice', element: <PracticePage /> },
          { path: '/student/practice/:sessionId', element: <PracticePage /> },
          { path: '/student/proposals', element: <ProposalsPage /> },
          { path: '/student/subjects', element: <SubjectsPage /> },
          { path: '/student/questions/:id/analytics', element: <QuestionAnalyticsPage /> },
          { path: '/student/gamification/leaderboard', element: <LeaderboardPage /> },
          { path: '/student/gamification/minigames', element: <MinigamesPage /> },
          { path: '/student/shop', element: <ShopPage /> },
        ],
      },
    ],
  },
  // Legacy Redirects
  { path: '/practice', element: <LegacyRedirect to="/student/practice" /> },
  { path: '/practice/:sessionId', element: <LegacyRedirect to="/student/practice/:sessionId" /> },
  { path: '/proposals', element: <LegacyRedirect to="/student/proposals" /> },
  { path: '/subjects', element: <Navigate to="/student/subjects" replace /> },
  { path: '/questions', element: <Navigate to="/student/subjects" replace /> },
  { path: '/questions/:id/analytics', element: <LegacyRedirect to="/student/questions/:id/analytics" /> },
  { path: '/gamification/leaderboard', element: <Navigate to="/student/gamification/leaderboard" replace /> },
  { path: '/gamification/minigames', element: <Navigate to="/student/gamification/minigames" replace /> },
  { path: '/shop', element: <Navigate to="/student/shop" replace /> },
]
