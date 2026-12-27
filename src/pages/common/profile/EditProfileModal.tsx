import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ActionIcon,
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  FileButton,
  Group,
  Image,
  Modal,
  Select,
  Stack,
  Textarea,
  TextInput,
} from '@mantine/core'
import { DateInput } from '@mantine/dates'
import { DatesScope } from '@/components/shared/DatesScope'
import { useForm, schemaResolver } from '@mantine/form'
import { IconCamera } from '@tabler/icons-react'
import { z } from 'zod'
import { useUpdateProfileMutation } from '@/queries/useProfileQuery'
import { uploadSingleMedia } from '@/services/media-upload.service'
import { toast } from '@/lib/toast'
import { getApiError } from '@/lib/api-error'
import type { ProfileResponse } from '@/types'
import classes from './ProfilePage.module.css'

interface EditProfileModalProps {
  isOpen: boolean
  profile: ProfileResponse
  onClose: () => void
}

interface EditProfileValues {
  fullName: string
  bio: string
  gender: 'MALE' | 'FEMALE' | null
  dateOfBirth: string | null
  timezone: string
}

async function uploadProfileMedia(
  avatarFile: File | null,
  coverFile: File | null
) {
  const [avatar, cover] = await Promise.all([
    avatarFile ? uploadSingleMedia(avatarFile, 'AVATAR') : undefined,
    coverFile ? uploadSingleMedia(coverFile, 'COVER') : undefined,
  ])
  return { avatarUrl: avatar?.url, coverUrl: cover?.url }
}

export function EditProfileModal({
  isOpen,
  profile,
  onClose,
}: Readonly<EditProfileModalProps>) {
  const { t } = useTranslation()
  const [coverFile, setCoverFile] = useState<File | null>(null)
  const [coverPreview, setCoverPreview] = useState<string | null>(null)
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [removeAvatar, setRemoveAvatar] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const avatarSrc = removeAvatar
    ? undefined
    : avatarPreview || profile.avatar_url || undefined
  const coverSrc = coverPreview || profile.cover_url || ''
  const updateMutation = useUpdateProfileMutation()

  const schema = useMemo(
    () =>
      z.object({
        fullName: z.string().trim().min(1, t('social.profileNameRequired')),
        bio: z.string().max(300),
        gender: z.enum(['MALE', 'FEMALE']).nullable(),
        dateOfBirth: z.string().nullable(),
        timezone: z.string(),
      }),
    [t]
  )

  const form = useForm<EditProfileValues>({
    mode: 'uncontrolled',
    initialValues: {
      fullName: profile.full_name || '',
      bio: profile.bio || '',
      gender: profile.gender ?? null,
      dateOfBirth: profile.date_of_birth || null,
      timezone: profile.timezone ?? 'Asia/Ho_Chi_Minh',
    },
    validate: schemaResolver(schema, { sync: true }),
  })

  useEffect(
    () => () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview)
    },
    [avatarPreview]
  )

  useEffect(
    () => () => {
      if (coverPreview) URL.revokeObjectURL(coverPreview)
    },
    [coverPreview]
  )

  async function handleSubmit(values: EditProfileValues) {
    if (loading) return
    setLoading(true)
    setError('')
    try {
      const { avatarUrl, coverUrl } = await uploadProfileMedia(
        avatarFile,
        coverFile
      )
      const saved = await updateMutation.mutateAsync({
        full_name: values.fullName.trim(),
        bio: values.bio.trim(),
        gender: values.gender || undefined,
        avatar_url: removeAvatar ? '' : avatarUrl ?? profile.avatar_url,
        cover_url: coverUrl ?? profile.cover_url,
        date_of_birth: values.dateOfBirth || undefined,
        timezone: values.timezone,
      })
      if (removeAvatar && saved.avatar_url) {
        setError(t('profile.resetAvatarFailed'))
        return
      }
      toast.success(t('profile.updateSuccess'))
      onClose()
    } catch (cause) {
      setError(getApiError(cause, t('zone2.actionError')))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      opened={isOpen}
      onClose={() => {
        if (!loading) onClose()
      }}
      title={t('profile.editTitle')}
      size="lg"
      centered
    >
      <Box
        component="form"
        noValidate
        onSubmit={form.onSubmit((values) => void handleSubmit(values))}
      >
        <Stack gap="md">
          <Card withBorder padding="md">
            <Card.Section>
              <Box className={classes.modalCoverBanner}>
                {coverSrc ? (
                  <Image
                    src={coverSrc}
                    alt={t('social.coverUpload')}
                    h="100%"
                    w="100%"
                    fit="cover"
                  />
                ) : null}
                <FileButton
                  accept="image/*"
                  disabled={loading}
                  onChange={(file) => {
                    setCoverFile(file)
                    setCoverPreview(file ? URL.createObjectURL(file) : null)
                    setError('')
                  }}
                >
                  {(props) => (
                    <Button
                      variant="default"
                      size="xs"
                      leftSection={<IconCamera size={14} />}
                      className={classes.coverUploadBtn}
                      {...props}
                    >
                      {t('social.coverUpload')}
                    </Button>
                  )}
                </FileButton>
              </Box>
            </Card.Section>

            <Group align="flex-end" gap="md" mt="xs">
              <Box pos="relative">
                <Avatar
                  src={avatarSrc}
                  alt={profile.full_name || 'HUST'}
                  size={84}
                  color="brand"
                  className={classes.profileAvatar}
                >
                  {(profile.full_name || 'H').charAt(0).toUpperCase()}
                </Avatar>
                <FileButton
                  accept="image/*"
                  disabled={loading}
                  onChange={(file) => {
                    if (!file) return
                    setRemoveAvatar(false)
                    setAvatarFile(file)
                    setAvatarPreview(URL.createObjectURL(file))
                  }}
                >
                  {(props) => (
                    <ActionIcon
                      variant="default"
                      size="md"
                      aria-label={t('profile.edit_profile')}
                      className={classes.avatarEditTrigger}
                      {...props}
                    >
                      <IconCamera size={16} />
                    </ActionIcon>
                  )}
                </FileButton>
              </Box>

              {avatarSrc ? (
                <Button
                  variant="subtle"
                  color="brand"
                  size="xs"
                  disabled={loading}
                  onClick={() => {
                    setAvatarFile(null)
                    setAvatarPreview(null)
                    setRemoveAvatar(true)
                  }}
                >
                  {t('profile.resetAvatar')}
                </Button>
              ) : null}
            </Group>
          </Card>

          <TextInput
            label={t('profile.fullNameLabel')}
            aria-label={t('profile.fullNameLabel')}
            withAsterisk
            disabled={loading}
            key={form.key('fullName')}
            {...form.getInputProps('fullName')}
          />

          <Select
            label={t('profile.genderLabel')}
            aria-label={t('profile.genderLabel')}
            placeholder={t('profile.genderLabel')}
            clearable
            disabled={loading}
            data={[
              { value: 'MALE', label: t('profile.genderMale') },
              { value: 'FEMALE', label: t('profile.genderFemale') },
            ]}
            key={form.key('gender')}
            {...form.getInputProps('gender')}
          />

          <Textarea
            label={t('profile.bioLabel')}
            aria-label={t('profile.bioLabel')}
            autosize
            minRows={3}
            maxLength={300}
            disabled={loading}
            key={form.key('bio')}
            {...form.getInputProps('bio')}
          />

          <DatesScope>
            <DateInput
              label={t('social.birthDate')}
              aria-label={t('social.birthDate')}
              valueFormat="DD/MM/YYYY"
              clearable
              disabled={loading}
              key={form.key('dateOfBirth')}
              {...form.getInputProps('dateOfBirth')}
            />
          </DatesScope>

          <TextInput
            label={t('social.timezone')}
            aria-label={t('social.timezone')}
            disabled={loading}
            key={form.key('timezone')}
            {...form.getInputProps('timezone')}
          />

          {error ? (
            <Alert color="danger" variant="light" role="alert">
              {error}
            </Alert>
          ) : null}

          <Group justify="flex-end" gap="sm" pt="xs">
            <Button variant="default" onClick={onClose} disabled={loading}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" color="brand" loading={loading}>
              {t('common.saveChanges')}
            </Button>
          </Group>
        </Stack>
      </Box>
    </Modal>
  )
}
