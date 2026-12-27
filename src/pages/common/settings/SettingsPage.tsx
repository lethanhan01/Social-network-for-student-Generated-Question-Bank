import { lazy, Suspense } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Center,
  Container,
  Loader,
  Select,
  Paper,
  SegmentedControl,
  Stack,
  Tabs,
  Text,
  Title,
  useMantineColorScheme,
  type MantineColorScheme,
} from '@mantine/core'
import { useMediaQuery } from '@mantine/hooks'
import {
  IconBan,
  IconBell,
  IconDeviceDesktop,
  IconPalette,
  IconShieldCheck,
} from '@tabler/icons-react'
import { useLanguageSwitch } from '@/hooks/useLanguageSwitch'

const LazyBlockedSettings = lazy(() =>
  import('./BlockedSettings').then((m) => ({ default: m.BlockedSettings }))
)
const LazyDeviceSettings = lazy(() =>
  import('./DeviceSettings').then((m) => ({ default: m.DeviceSettings }))
)
const LazySecuritySettings = lazy(() =>
  import('./SecuritySettings').then((m) => ({ default: m.SecuritySettings }))
)
const LazyPushSettings = lazy(() =>
  import('./PushSettings').then((m) => ({ default: m.PushSettings }))
)

const TAB_FALLBACK = (
  <Center py="md">
    <Loader size="sm" color="brand" />
  </Center>
)

const SETTINGS_TABS = [
  { key: 'appearance', icon: IconPalette },
  { key: 'security', icon: IconShieldCheck },
  { key: 'notifications', icon: IconBell },
  { key: 'devices', icon: IconDeviceDesktop },
  { key: 'blocked', icon: IconBan },
] as const

type SettingsTabKey = (typeof SETTINGS_TABS)[number]['key']

function AppearanceSettings() {
  const { t } = useTranslation('portal')
  const { colorScheme, setColorScheme } = useMantineColorScheme()
  const { currentLanguage, changeLanguage } = useLanguageSwitch()

  return (
    <Stack component="section" gap="md">
      <Stack gap={4}>
        <Title order={2} size="h3">
          {t('settings.appearance')}
        </Title>
        <Text size="sm" c="dimmed">
          {t('settings.appearanceDescription')}
        </Text>
      </Stack>

      <Stack gap="xs" maw={420}>
        <Text size="sm" fw={500}>
          {t('settings.theme')}
        </Text>
        <SegmentedControl
          aria-label={t('settings.theme')}
          value={colorScheme}
          onChange={(value) => setColorScheme(value as MantineColorScheme)}
          data={[
            { value: 'light', label: t('settings.themes.light') },
            { value: 'dark', label: t('settings.themes.dark') },
            { value: 'auto', label: t('settings.themes.system') },
          ]}
        />
      </Stack>

      <Select
        id="portal-settingspage-language"
        label={t('settings.language')}
        aria-label={t('settings.language')}
        maw={320}
        allowDeselect={false}
        value={currentLanguage.startsWith('ja') ? 'ja' : 'vi'}
        onChange={(value) => {
          if (value) void changeLanguage(value === 'ja' ? 'ja' : 'vi')
        }}
        data={[
          { value: 'vi', label: t('settings.languages.vi') },
          { value: 'ja', label: t('settings.languages.ja') },
        ]}
      />
    </Stack>
  )
}

export default function SettingsPage() {
  const { t } = useTranslation('portal')
  const [params, setParams] = useSearchParams()
  const isDesktop = useMediaQuery('(min-width: 48em)')
  const active: SettingsTabKey =
    SETTINGS_TABS.find((tab) => tab.key === params.get('tab'))?.key ??
    'appearance'

  return (
    <Container size="lg" py="sm">
      <Stack gap="lg">
        <Stack component="header" gap={4}>
          <Text size="xs" fw={600} c="brand" tt="uppercase">
            {t('eyebrow')}
          </Text>
          <Title order={1} size="h2">
            {t('settings.title')}
          </Title>
          <Text size="sm" c="dimmed">
            {t('settings.description')}
          </Text>
        </Stack>

        <Paper withBorder p="lg">
          <Tabs
            value={active}
            keepMounted={false}
            onChange={(value) => {
              if (value) setParams({ tab: value }, { replace: true })
            }}
            orientation={isDesktop ? 'vertical' : 'horizontal'}
            variant="pills"
          >
            <Tabs.List mr={isDesktop ? 'lg' : 0} mb={isDesktop ? 0 : 'md'}>
              {SETTINGS_TABS.map(({ key, icon: Icon }) => (
                <Tabs.Tab
                  key={key}
                  value={key}
                  leftSection={<Icon size={18} />}
                >
                  {t(`settings.${key}`)}
                </Tabs.Tab>
              ))}
            </Tabs.List>

            <Tabs.Panel value="appearance" flex={1}>
              <AppearanceSettings />
            </Tabs.Panel>
            <Tabs.Panel value="security" flex={1}>
              <Suspense fallback={TAB_FALLBACK}>
                <LazySecuritySettings />
              </Suspense>
            </Tabs.Panel>
            <Tabs.Panel value="notifications" flex={1}>
              <Suspense fallback={TAB_FALLBACK}>
                <LazyPushSettings />
              </Suspense>
            </Tabs.Panel>
            <Tabs.Panel value="devices" flex={1}>
              <Suspense fallback={TAB_FALLBACK}>
                <LazyDeviceSettings />
              </Suspense>
            </Tabs.Panel>
            <Tabs.Panel value="blocked" flex={1}>
              <Suspense fallback={TAB_FALLBACK}>
                <LazyBlockedSettings />
              </Suspense>
            </Tabs.Panel>
          </Tabs>
        </Paper>
      </Stack>
    </Container>
  )
}
