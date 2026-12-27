import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Box, Button, Group, Image, Modal, SimpleGrid, Stack, Text, UnstyledButton } from '@mantine/core'
import surfaces from '@/styles/surfaces.module.css'
import classes from './social.module.css'
import type { MediaItem } from '@/types'

export function PostMediaGrid({ media }: Readonly<{ media?: MediaItem[] | null }>) {
  const { t } = useTranslation()
  const [selected, setSelected] = useState<number>()
  const items = (media ?? []).filter((item) => item.url && /^https?:\/\//i.test(item.url))
  if (items.length === 0) return null

  return (
    <>
      <SimpleGrid
        component="section"
        aria-label={t('social.images')}
        cols={items.length === 1 ? 1 : 2}
        spacing="xs"
      >
        {items.map((item, index) => (
          <Box
            component="figure"
            key={item.key ?? item.url}
            className={`${classes.mediaFigure} ${surfaces.subtleSurface}`}
          >
            {item.type === 'VIDEO' ? (
              <Box
                component="video"
                src={item.url}
                controls
                preload="metadata"
                className={classes.mediaVideo}
                aria-label={item.name ?? t('social.attachment')}
              />
            ) : item.type === 'DOCUMENT' ? (
              <Button
                component="a"
                href={item.url!}
                target="_blank"
                rel="noopener noreferrer"
                variant="outline"
                color="neutral"
                fullWidth
                mih={48}
              >
                {item.name ?? t('social.attachment')}
              </Button>
            ) : (
              <UnstyledButton
                w="100%"
                aria-label={item.name ?? t('social.imageDetail')}
                onClick={() => setSelected(index)}
              >
                <Image
                  src={item.url}
                  alt={item.name ?? t('social.imageDetail')}
                  loading="lazy"
                  decoding="async"
                  className={classes.mediaThumb}
                />
              </UnstyledButton>
            )}
          </Box>
        ))}
      </SimpleGrid>

      {selected !== undefined ? (
        <Modal
          opened
          onClose={() => setSelected(undefined)}
          title={t('social.imageDetail')}
          size="xl"
          centered
        >
          <Stack component="section" gap="md">
            <Image
              src={items[selected]?.url}
              alt={items[selected]?.name ?? t('social.imageDetail')}
              className={classes.mediaLightboxImage}
            />
            <Group component="nav" aria-label={t('social.images')} justify="space-between" gap="xs">
              <Button
                variant="subtle"
                color="neutral"
                disabled={selected === 0}
                onClick={() => setSelected(selected - 1)}
              >
                {t('social.previous')}
              </Button>
              <Text component="output" size="sm" c="dimmed">
                {t('social.mediaCount', { current: selected + 1, total: items.length })}
              </Text>
              <Button
                variant="subtle"
                color="neutral"
                disabled={selected === items.length - 1}
                onClick={() => setSelected(selected + 1)}
              >
                {t('social.next')}
              </Button>
            </Group>
          </Stack>
        </Modal>
      ) : null}
    </>
  )
}
