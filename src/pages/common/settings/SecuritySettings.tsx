import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Box, Button, Divider, PasswordInput, Stack, Title } from '@mantine/core'
import { useForm, schemaResolver } from '@mantine/form'
import { z } from 'zod'
import { passwordSchema } from '@/components/portal/portal.schemas'
import { usePasswordMutation } from '@/queries/usePortalQuery'
import { getApiError } from '@/lib/api-error'
import { toast } from '@/lib/toast'
import { AccountDeletionSection } from './AccountDeletionSection'
import { EmailVerificationSection } from './EmailVerificationSection'

interface SecurityFormValues {
  oldPassword: string
  password: string
  confirmation: string
}

export function SecuritySettings() {
  const { t } = useTranslation('portal')
  const mutation = usePasswordMutation()

  const schema = useMemo(
    () =>
      z
        .object({
          oldPassword: z.string().min(1, t('security.invalid')),
          password: passwordSchema.refine(() => true, {
            message: t('security.invalid'),
          }),
          confirmation: z.string(),
        })
        .refine((val) => val.password === val.confirmation, {
          path: ['confirmation'],
          message: t('security.mismatch'),
        }),
    [t]
  )

  const form = useForm<SecurityFormValues>({
    mode: 'uncontrolled',
    initialValues: {
      oldPassword: '',
      password: '',
      confirmation: '',
    },
    validate: schemaResolver(schema, { sync: true }),
  })

  async function handleSubmit(values: SecurityFormValues) {
    try {
      await mutation.mutateAsync({
        old_password: values.oldPassword,
        new_password: values.password,
      })
      form.reset()
      toast.success(t('saved'))
    } catch (cause) {
      form.setFieldError('confirmation', getApiError(cause, t('error')))
    }
  }

  return (
    <Stack gap="lg">
      <Stack component="section" gap="md">
        <Title order={2} size="h3">
          {t('security.title')}
        </Title>

        <Box
          component="form"
          noValidate
          aria-label={t('security.title')}
          maw={480}
          onSubmit={form.onSubmit((values) => void handleSubmit(values))}
        >
          <Stack gap="md">
            <PasswordInput
              label={t('security.old')}
              aria-label={t('security.old')}
              autoComplete="current-password"
              withAsterisk
              key={form.key('oldPassword')}
              {...form.getInputProps('oldPassword')}
            />

            <PasswordInput
              label={t('security.new')}
              description={t('security.hint')}
              aria-label={t('security.new')}
              autoComplete="new-password"
              withAsterisk
              key={form.key('password')}
              {...form.getInputProps('password')}
            />

            <PasswordInput
              label={t('security.confirm')}
              aria-label={t('security.confirm')}
              autoComplete="new-password"
              withAsterisk
              key={form.key('confirmation')}
              {...form.getInputProps('confirmation')}
            />

            <Button
              type="submit"
              color="brand"
              w="fit-content"
              loading={mutation.isPending}
            >
              {t('security.change')}
            </Button>
          </Stack>
        </Box>
      </Stack>

      <Divider />

      <EmailVerificationSection />

      <Divider />

      <AccountDeletionSection />
    </Stack>
  )
}
