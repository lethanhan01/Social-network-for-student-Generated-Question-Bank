import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Box, Button, Divider, SimpleGrid, Stack, Switch } from '@mantine/core'
import { TimePicker } from '@mantine/dates'
import { DatesScope } from '@/components/shared/DatesScope'
import { useForm, schemaResolver } from '@mantine/form'
import { z } from 'zod'
import { useUpdatePushMutation } from '@/queries/usePortalQuery'
import { getApiError } from '@/lib/api-error'
import { toast } from '@/lib/toast'
import type { QuietHoursDto } from '@/types/api.generated'

interface QuietHoursValues {
  enabled: boolean
  start: string
  end: string
}

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/

export function QuietHoursForm({ initial }: Readonly<{ initial?: QuietHoursDto }>) {
  const { t } = useTranslation('portal')
  const mutation = useUpdatePushMutation()

  const schema = useMemo(
    () =>
      z
        .object({
          enabled: z.boolean(),
          start: z.string().regex(TIME_RE, t('push.invalidTime')),
          end: z.string().regex(TIME_RE, t('push.invalidTime')),
        })
        .refine((val) => val.start !== val.end, {
          path: ['end'],
          message: t('push.invalidTime'),
        }),
    [t]
  )

  const form = useForm<QuietHoursValues>({
    mode: 'uncontrolled',
    initialValues: {
      enabled: initial?.enabled ?? false,
      start: initial?.start_time ?? '22:00',
      end: initial?.end_time ?? '07:00',
    },
    validate: schemaResolver(schema, { sync: true }),
  })

  async function handleSubmit(values: QuietHoursValues) {
    try {
      await mutation.mutateAsync({
        quiet_hours: {
          enabled: values.enabled,
          start_time: values.start,
          end_time: values.end,
        },
      })
      toast.success(t('saved'))
    } catch (cause) {
      form.setFieldError('end', getApiError(cause, t('error')))
    }
  }

  return (
    <Box
      component="form"
      noValidate
      aria-label={t('push.quietHours')}
      onSubmit={form.onSubmit((values) => void handleSubmit(values))}
    >
      <Stack gap="md">
        <Divider />
        <Switch
          label={t('push.quietHours')}
          key={form.key('enabled')}
          {...form.getInputProps('enabled', { type: 'checkbox' })}
        />

        <DatesScope>
          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md" maw={480}>
            <TimePicker
              label={t('push.start')}
              aria-label={t('push.start')}
              withDropdown
              key={form.key('start')}
              {...form.getInputProps('start')}
            />
            <TimePicker
              label={t('push.end')}
              aria-label={t('push.end')}
              withDropdown
              key={form.key('end')}
              {...form.getInputProps('end')}
            />
          </SimpleGrid>
        </DatesScope>

        <Button
          type="submit"
          variant="default"
          w="fit-content"
          loading={mutation.isPending}
        >
          {t('save')}
        </Button>
      </Stack>
    </Box>
  )
}
