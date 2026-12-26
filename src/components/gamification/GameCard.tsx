import type { ReactNode } from 'react'
import { Box, Button, Card, Group, Stack, Text, ThemeIcon, Title } from '@mantine/core'
import { IconPlayerPlay } from '@tabler/icons-react'

interface GameCardProps {
  icon: ReactNode
  title: string
  description: string
  joinLabel: string
  onJoin: () => void
}

export function GameCard({ icon, title, description, joinLabel, onJoin }: Readonly<GameCardProps>) {
  return (
    <Card component="article" withBorder radius="md" p="lg" h="100%">
      <Stack gap="md" h="100%" justify="space-between">
        <Group component="header" align="flex-start" wrap="nowrap" gap="sm">
          <ThemeIcon size="xl" radius="md" variant="light" color="brand" aria-hidden="true">
            {icon}
          </ThemeIcon>
          <Stack gap={4} flex={1} miw={0}>
            <Title order={3} size="h5">
              {title}
            </Title>
            <Text size="sm" c="dimmed">
              {description}
            </Text>
          </Stack>
        </Group>
        <Box component="footer" mt="auto">
          <Button
            color="brand"
            leftSection={<IconPlayerPlay size={16} stroke={1.5} />}
            onClick={onJoin}
            aria-label={`${joinLabel}: ${title}`}
          >
            {joinLabel}
          </Button>
        </Box>
      </Stack>
    </Card>
  )
}
