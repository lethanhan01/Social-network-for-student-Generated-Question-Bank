import { useMemo, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Box,
  Button,
  Group,
  Modal,
  NumberInput,
  Paper,
  Select,
  Skeleton,
  Stack,
  Text,
} from '@mantine/core'

export interface PredictionSelectOption {
  value: string
  label: string
  description?: string
  disabled?: boolean
}

export interface NumberPredictionModalProps {
  open: boolean
  onClose: () => void
  formId: string
  title: string
  description: string
  targetLabel: string
  targetPlaceholder: string
  targetRequiredMessage: string
  valueLabel: string
  valueInvalidMessage: string
  options: PredictionSelectOption[]
  optionsLoading?: boolean
  emptyMessage: string
  submitting?: boolean
  /** Gọi khi form hợp lệ; `done` đóng và reset modal sau khi gửi thành công */
  onSubmit: (targetId: number, value: number, done: () => void) => void
}

interface FieldErrors {
  target?: string
  value?: string
}

export function NumberPredictionModal({
  open,
  onClose,
  formId,
  title,
  description,
  targetLabel,
  targetPlaceholder,
  targetRequiredMessage,
  valueLabel,
  valueInvalidMessage,
  options,
  optionsLoading = false,
  emptyMessage,
  submitting = false,
  onSubmit,
}: Readonly<NumberPredictionModalProps>) {
  const { t } = useTranslation('gamification')
  const [targetId, setTargetId] = useState('')
  const [value, setValue] = useState<number | ''>('')
  const [errors, setErrors] = useState<FieldErrors>({})

  const selectData = useMemo(
    () =>
      options.map((item) => ({
        value: item.value,
        label: item.label,
        disabled: item.disabled,
      })),
    [options]
  )

  const optionByValue = useMemo(() => new Map(options.map((item) => [item.value, item])), [options])

  function handleClose() {
    setTargetId('')
    setValue('')
    setErrors({})
    onClose()
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors: FieldErrors = {}
    if (!targetId) nextErrors.target = targetRequiredMessage
    if (value === '' || !Number.isInteger(value) || value < 0) {
      nextErrors.value = valueInvalidMessage
    }
    if (nextErrors.target || nextErrors.value) {
      setErrors(nextErrors)
      return
    }
    onSubmit(Number(targetId), Number(value), handleClose)
  }

  const actions = (
    <Group justify="flex-end" gap="sm" pt="xs">
      <Button variant="default" onClick={handleClose} disabled={submitting}>
        {t('minigames.cancel')}
      </Button>
      <Button
        type="submit"
        form={formId}
        color="brand"
        loading={submitting}
        disabled={optionsLoading || options.length === 0}
      >
        {t('minigames.submit')}
      </Button>
    </Group>
  )

  function renderBody() {
    if (optionsLoading) {
      return (
        <Stack gap="md">
          <Stack gap="sm">
            <Skeleton height={36} radius="sm" />
            <Skeleton height={36} radius="sm" />
          </Stack>
          {actions}
        </Stack>
      )
    }
    if (options.length === 0) {
      return (
        <Stack gap="md">
          <Paper withBorder radius="md" p="lg">
            <Text size="sm" c="dimmed" ta="center">
              {emptyMessage}
            </Text>
          </Paper>
          {actions}
        </Stack>
      )
    }
    return (
      <Box component="form" id={formId} onSubmit={handleSubmit} noValidate aria-label={title}>
        <Stack gap="md">
          <Select
            label={targetLabel}
            placeholder={targetPlaceholder}
            withAsterisk
            allowDeselect={false}
            data={selectData}
            value={targetId || null}
            error={errors.target}
            onChange={(next) => {
              setTargetId(next ?? '')
              if (errors.target) setErrors((prev) => ({ ...prev, target: undefined }))
            }}
            renderOption={({ option }) => {
              const meta = optionByValue.get(option.value)
              return (
                <Stack gap={2}>
                  <Text size="sm">{option.label}</Text>
                  {meta?.description ? (
                    <Text size="xs" c="dimmed">
                      {meta.description}
                    </Text>
                  ) : null}
                </Stack>
              )
            }}
          />
          <NumberInput
            label={valueLabel}
            withAsterisk
            min={0}
            step={1}
            allowDecimal={false}
            value={value}
            error={errors.value}
            onChange={(next) => {
              if (next === '') {
                setValue('')
              } else {
                const parsed = typeof next === 'number' ? next : Number(next)
                setValue(Number.isNaN(parsed) ? '' : parsed)
              }
              if (errors.value) setErrors((prev) => ({ ...prev, value: undefined }))
            }}
          />
          {actions}
        </Stack>
      </Box>
    )
  }

  return (
    <Modal opened={open} onClose={handleClose} title={title} size="md" centered>
      <Stack gap="md">
        <Text size="sm" c="dimmed">
          {description}
        </Text>
        {renderBody()}
      </Stack>
    </Modal>
  )
}
