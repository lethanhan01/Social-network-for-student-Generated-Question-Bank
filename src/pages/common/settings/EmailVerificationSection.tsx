import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Alert,
  Badge,
  Box,
  Button,
  Group,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core'
import { useForm, schemaResolver } from '@mantine/form'
import { IconCircleCheck, IconMail } from '@tabler/icons-react'
import { z } from 'zod'
import { useMyProfileQuery } from '@/queries/useProfileQuery'
import {
  useConfirmEmailVerificationMutation,
  useRequestEmailVerificationMutation,
} from '@/queries/usePortalQuery'
import { getApiError } from '@/lib/api-error'
import { toast } from '@/lib/toast'

const RESEND_COOLDOWN_SECONDS = 60

interface EmailVerificationFormValues {
  verifyCode: string
}

export function EmailVerificationSection() {
  const { t } = useTranslation('portal')
  const profileQuery = useMyProfileQuery()
  const requestMutation = useRequestEmailVerificationMutation()
  const confirmMutation = useConfirmEmailVerificationMutation()
  const [countdown, setCountdown] = useState(0)

  const isCoolingDown = countdown > 0

  useEffect(() => {
    if (!isCoolingDown) return undefined
    const timer = globalThis.setInterval(() => {
      setCountdown((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => {
      globalThis.clearInterval(timer)
    }
  }, [isCoolingDown])

  const schema = useMemo(
    () =>
      z.object({
        verifyCode: z
          .string()
          .trim()
          .regex(/^\d{6}$/, t('security.emailVerification.invalidCode')),
      }),
    [t]
  )

  const form = useForm<EmailVerificationFormValues>({
    mode: 'uncontrolled',
    initialValues: {
      verifyCode: '',
    },
    validate: schemaResolver(schema, { sync: true }),
  })

  async function handleSendCode() {
    try {
      await requestMutation.mutateAsync()
      setCountdown(RESEND_COOLDOWN_SECONDS)
      toast.success(t('security.emailVerification.sentSuccess'))
    } catch (cause) {
      toast.error(getApiError(cause, t('error')))
    }
  }

  async function handleConfirm(values: EmailVerificationFormValues) {
    try {
      await confirmMutation.mutateAsync({
        verify_code: values.verifyCode.trim(),
      })
      form.reset()
      toast.success(t('security.emailVerification.verifiedSuccess'))
    } catch (cause) {
      form.setFieldError('verifyCode', getApiError(cause, t('error')))
    }
  }

  const profile = profileQuery.data

  return (
    <Stack component="section" gap="md">
      <Stack gap={4}>
        <Title order={2} size="h3">
          {t('security.emailVerification.title')}
        </Title>
        <Text size="sm" c="dimmed">
          {t('security.emailVerification.description')}
        </Text>
      </Stack>

      {profile?.verified === true ? (
        <Alert
          variant="light"
          color="success"
          icon={<IconCircleCheck size={18} />}
        >
          <Group gap="sm" wrap="wrap">
            <Badge variant="light" color="success">
              {t('security.emailVerification.verifiedBadge')}
            </Badge>
            {profile.email ? (
              <Text size="sm" fw={500}>
                {profile.email}
              </Text>
            ) : null}
          </Group>
        </Alert>
      ) : (
        <Stack gap="md">
          <Group gap="sm" wrap="wrap">
            {profile?.email ? (
              <Text size="sm" fw={500}>
                {profile.email}
              </Text>
            ) : null}
            <Badge variant="light" color="warning">
              {t('security.emailVerification.unverifiedBadge')}
            </Badge>
          </Group>

          <Button
            variant="light"
            color="brand"
            w="fit-content"
            leftSection={<IconMail size={16} />}
            loading={requestMutation.isPending}
            disabled={isCoolingDown}
            onClick={() => void handleSendCode()}
          >
            {isCoolingDown
              ? t('security.emailVerification.resendIn', {
                  seconds: countdown,
                })
              : t('security.emailVerification.sendCode')}
          </Button>

          <Box
            component="form"
            noValidate
            aria-label={t('security.emailVerification.title')}
            maw={480}
            onSubmit={form.onSubmit((values) => void handleConfirm(values))}
          >
            <Stack gap="sm">
              <TextInput
                label={t('security.emailVerification.codeLabel')}
                placeholder={t('security.emailVerification.codePlaceholder')}
                inputMode="numeric"
                maxLength={6}
                autoComplete="one-time-code"
                key={form.key('verifyCode')}
                {...form.getInputProps('verifyCode')}
              />

              <Button
                type="submit"
                color="brand"
                w="fit-content"
                loading={confirmMutation.isPending}
              >
                {t('security.emailVerification.confirmButton')}
              </Button>
            </Stack>
          </Box>
        </Stack>
      )}
    </Stack>
  )
}
