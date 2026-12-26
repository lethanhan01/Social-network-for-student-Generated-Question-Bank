import type { ReactNode } from 'react'
import { Drawer, Modal, Stack, Text } from '@mantine/core'

interface PortalDialogProps {
  title: string
  description: string
  onClose: () => void
  children: ReactNode
  drawer?: boolean
}

export function PortalDialog({
  title,
  description,
  onClose,
  children,
  drawer = false,
}: Readonly<PortalDialogProps>) {
  const body = (
    <Stack gap="md">
      {description ? (
        <Text size="sm" c="dimmed">
          {description}
        </Text>
      ) : null}
      {children}
    </Stack>
  )

  if (drawer) {
    return (
      <Drawer
        opened
        onClose={onClose}
        position="right"
        title={title}
        size="md"
      >
        {body}
      </Drawer>
    )
  }

  return (
    <Modal opened onClose={onClose} centered title={title} size="md">
      {body}
    </Modal>
  )
}
