import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Box,
  Button,
  Center,
  Container,
  Paper,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core'
import { IconFileUnknown, IconHome } from '@tabler/icons-react'
import { useAuthStore } from '@/stores/authStore'

export default function NotFoundPage() {
  const { t } = useTranslation('common')
  const user = useAuthStore((s) => s.user)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  const isTeacher = user?.roles?.some((r) =>
    ['teacher', 'LECTURER', 'admin', 'ADMIN'].includes(r)
  )

  const homeHref = !isAuthenticated
    ? '/login'
    : isTeacher
      ? '/teacher/dashboard'
      : '/feed'

  return (
    <Center component="main" mih="100dvh" p="md" w="100%">
      <Container size="sm" w="100%">
        <Paper component="section" withBorder shadow="sm" p="xl" radius="lg">
          <Stack align="center" gap="md">
            <ThemeIcon size={64} radius="xl" variant="light" color="brand">
              <IconFileUnknown size={32} />
            </ThemeIcon>

            <Stack component="header" align="center" gap="xs">
              <Title order={1} ta="center">
                404
              </Title>
              <Title order={2} size="h4" ta="center">
                {t('errors.pageNotFound')}
              </Title>
              <Text size="sm" c="dimmed" ta="center">
                {t('errors.pageNotFoundDesc')}
              </Text>
            </Stack>

            <Box component="nav" aria-label={t('errors.backHome')} pt="xs">
              <Button
                component={Link}
                to={homeHref}
                color="brand"
                size="md"
                leftSection={<IconHome size={18} />}
              >
                {t('errors.backHome')}
              </Button>
            </Box>
          </Stack>
        </Paper>
      </Container>
    </Center>
  )
}
