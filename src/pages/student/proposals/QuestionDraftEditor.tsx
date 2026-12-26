import {
  ActionIcon,
  Checkbox,
  Group,
  Paper,
  Radio,
  Select,
  SimpleGrid,
  Stack,
  TextInput,
  Textarea,
  Title,
} from '@mantine/core'
import { IconTrash } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import surfaces from '@/styles/surfaces.module.css'
import type { DraftQuestion } from './proposal-draft'

export function QuestionDraftEditor({
  question,
  index,
  onChange,
  onRemove,
  canRemove,
  disabled = false,
}: Readonly<{
  question: DraftQuestion
  index: number
  onChange: (question: DraftQuestion) => void
  onRemove: () => void
  canRemove: boolean
  disabled?: boolean
}>) {
  const { t } = useTranslation('academic')

  return (
    <Paper withBorder radius="md" p="md" className={surfaces.subtleSurface}>
      <Stack gap="md">
        <Group justify="space-between" wrap="nowrap">
          <Title order={3} size="h5">
            {t('composer.question', { number: index + 1 })}
          </Title>
          {canRemove ? (
            <ActionIcon
              type="button"
              variant="subtle"
              color="danger"
              disabled={disabled}
              aria-label={t('composer.remove')}
              onClick={onRemove}
            >
              <IconTrash size={16} stroke={1.5} aria-hidden="true" />
            </ActionIcon>
          ) : null}
        </Group>

        <Textarea
          label={t('composer.questionContent')}
          withAsterisk
          autosize
          minRows={3}
          disabled={disabled}
          value={question.content}
          onChange={(event) => onChange({ ...question, content: event.currentTarget.value })}
        />

        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="sm">
          {question.options.map((option, optionIndex) => (
            <TextInput
              key={option.key}
              label={t('composer.option', { key: option.key })}
              withAsterisk
              disabled={disabled}
              value={option.text ?? ''}
              onChange={(event) =>
                onChange({
                  ...question,
                  options: question.options.map((item, idx) =>
                    idx === optionIndex ? { ...item, text: event.currentTarget.value } : item
                  ),
                })
              }
            />
          ))}
        </SimpleGrid>

        <Radio.Group
          label={t('composer.correct')}
          aria-label={t('composer.correctFor', { number: index + 1 })}
          value={question.options.find((option) => option.is_correct)?.key ?? ''}
          onChange={(key) =>
            onChange({
              ...question,
              options: question.options.map((option) => ({
                ...option,
                is_correct: option.key === key,
              })),
            })
          }
        >
          <Group gap="md" mt="xs">
            {question.options.map((option) => (
              <Radio
                key={option.key}
                value={option.key ?? ''}
                label={option.key}
                disabled={disabled}
              />
            ))}
          </Group>
        </Radio.Group>

        <Textarea
          label={t('composer.explanation')}
          autosize
          minRows={2}
          disabled={disabled}
          value={question.explanation ?? ''}
          onChange={(event) => onChange({ ...question, explanation: event.currentTarget.value })}
        />

        <Select
          label={t('composer.confidence')}
          allowDeselect={false}
          disabled={disabled}
          value={String(question.confidence)}
          onChange={(value) => {
            if (value !== null) onChange({ ...question, confidence: Number(value) })
          }}
          data={([0, 1, 2, 3, 4] as const).map((value) => ({
            value: String(value),
            label: t(`rating.${value}`),
          }))}
        />

        <Checkbox
          label={t('composer.ai')}
          disabled={disabled}
          checked={question.llm_generated}
          onChange={(event) =>
            onChange({ ...question, llm_generated: event.currentTarget.checked })
          }
        />
      </Stack>
    </Paper>
  )
}
