import { Suspense } from 'react'
import { Outlet } from 'react-router-dom'
import {
  ActionIcon,
  Box,
  Center,
  Container,
  Group,
  SegmentedControl,
  useComputedColorScheme,
  useMantineColorScheme,
} from '@mantine/core'
import { IconMoon, IconSun } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import { PageLoader } from '@/components/shared/spinner/Spinner'
import { ErrorBoundary } from '@/components/shared/error-boundary/ErrorBoundary'
import classes from './AuthLayout.module.css'

export default function AuthLayout() {
  const { setColorScheme } = useMantineColorScheme()
  const computedColorScheme = useComputedColorScheme('light', {
    getInitialValueInEffect: true,
  })
  const { t, i18n } = useTranslation('common')
  const currentLang = i18n.language.startsWith('ja') ? 'ja' : 'vi'

  return (
    <Box component="main" mih="100dvh" pos="relative">
      <Group gap="xs" className={classes.topControls}>
        <ActionIcon
          variant="default"
          size="lg"
          radius="md"
          aria-label={t('theme.toggle', 'Toggle color scheme')}
          onClick={() =>
            setColorScheme(computedColorScheme === 'dark' ? 'light' : 'dark')
          }
        >
          {computedColorScheme === 'dark' ? (
            <IconSun size={18} />
          ) : (
            <IconMoon size={18} />
          )}
        </ActionIcon>

        <SegmentedControl
          size="xs"
          value={currentLang}
          onChange={(value) => {
            void i18n.changeLanguage(value)
          }}
          aria-label={t('language.select', 'Select language')}
          data={[
            { label: 'VI', value: 'vi' },
            { label: 'JA', value: 'ja' },
          ]}
        />
      </Group>

      <Center mih="100dvh" p="md">
        <Container size="xs" w="100%">
          <ErrorBoundary>
            <Suspense fallback={<PageLoader />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </Container>
      </Center>
    </Box>
  )
}
