import 'dayjs/locale/vi'
import '@mantine/dates/styles.layer.css'
import type { ReactNode } from 'react'
import { DatesProvider } from '@mantine/dates'

const DATES_SETTINGS = { locale: 'vi', firstDayOfWeek: 1 } as const

export function DatesScope({ children }: Readonly<{ children: ReactNode }>) {
  return <DatesProvider settings={DATES_SETTINGS}>{children}</DatesProvider>
}
