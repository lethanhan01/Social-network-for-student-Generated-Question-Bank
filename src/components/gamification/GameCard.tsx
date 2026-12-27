import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Button, Card, Group, Stack, Text, ThemeIcon, Title } from '@mantine/core'
import { IconPlayerPlay } from '@tabler/icons-react'
import type { SemanticColor } from '@/theme'
import styles from './minigames.module.css'

interface GameCardSecondaryAction {
  label: string
  onClick: () => void
}

interface GameCardProps {
  icon: ReactNode
  title: string
  description: string
  joinLabel: string
  accent?: SemanticColor
  cadenceLabel?: string
  actionIcon?: ReactNode
  to?: string
  onJoin?: () => void
  secondaryAction?: GameCardSecondaryAction
}

export function GameCard({
  icon,
  title,
  description,
  joinLabel,
  accent = 'brand',
  cadenceLabel,
  actionIcon,
  to,
  onJoin,
  secondaryAction,
}: Readonly<GameCardProps>) {
  const ctaIcon = actionIcon ?? <IconPlayerPlay size={16} stroke={1.5} />

  return (
    <Card
      component="article"
      withBorder
      p="lg"
      h="100%"
      className={styles.gameCard}
      mod={{ accent }}
    >
      <Stack gap="md" h="100%" justify="space-between">
        <Stack component="header" gap="sm">
          <Group justify="space-between" align="center" wrap="nowrap" gap="sm">
            <ThemeIcon size="xl" variant="light" color={accent} aria-hidden="true">
              {icon}
            </ThemeIcon>
            {cadenceLabel ? (
              <Badge variant="light" color={accent} size="sm">
                {cadenceLabel}
              </Badge>
            ) : null}
          </Group>
          <Stack gap={4}>
            <Title order={3} size="h5">
              {title}
            </Title>
            <Text size="sm" c="dimmed">
              {description}
            </Text>
          </Stack>
        </Stack>

        <Group component="footer" mt="auto" gap="xs" wrap="wrap">
          {to ? (
            <Button
              component={Link}
              to={to}
              color={accent}
              leftSection={ctaIcon}
              aria-label={`${joinLabel}: ${title}`}
            >
              {joinLabel}
            </Button>
          ) : (
            <Button
              color={accent}
              leftSection={ctaIcon}
              onClick={onJoin}
              aria-label={`${joinLabel}: ${title}`}
            >
              {joinLabel}
            </Button>
          )}

          {secondaryAction ? (
            <Button variant="subtle" color="neutral" onClick={secondaryAction.onClick}>
              {secondaryAction.label}
            </Button>
          ) : null}
        </Group>
      </Stack>
    </Card>
  )
}
