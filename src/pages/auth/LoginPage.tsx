import { useState } from 'react'
import { useNavigate, Navigate } from 'react-router-dom'
import {
  Box,
  Button,
  Paper,
  PasswordInput,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core'
import { useForm, schemaResolver } from '@mantine/form'
import { IconLock, IconMail } from '@tabler/icons-react'
import { z } from 'zod'
import { BrandLogo } from '@/components/shared/BrandLogo'
import { useAuthStore } from '@/stores/authStore'
import { authService } from '@/services/auth.service'
import { toast } from '@/lib/toast'
import { getApiError } from '@/lib/api-error'

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập email SIS HUST')
    .email('Email không đúng định dạng'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
})

type LoginFormValues = z.infer<typeof loginSchema>

export default function LoginPage() {
  const [loading, setLoading] = useState(false)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const currentUser = useAuthStore((s) => s.user)
  const setAuth = useAuthStore((s) => s.setAuth)
  const navigate = useNavigate()

  const form = useForm<LoginFormValues>({
    mode: 'uncontrolled',
    initialValues: {
      email: 'an.lt235631@sis.hust.edu.vn',
      password: '20235631',
    },
    validate: schemaResolver(loginSchema, { sync: true }),
  })

  if (isAuthenticated && currentUser) {
    return (
      <Navigate
        to={currentUser.role === 'ADMIN' ? '/admin/users' : '/feed'}
        replace
      />
    )
  }

  async function handleSubmit(values: LoginFormValues) {
    setLoading(true)
    try {
      const res = await authService.login({
        email: values.email.trim(),
        password: values.password,
      })
      setAuth(
        {
          user_id: res.user_id,
          username: res.username,
          role: res.role,
          avatar_url: res.avatar_url,
          cover_url: res.cover_url,
          frame_url: res.frame_url,
          verified: res.verified,
          profile_completed: res.profile_completed,
          fullName: res.username,
          email: res.username,
        },
        res.access_token || '',
        res.refresh_token
      )
      toast.success('Đăng nhập thành công!', {
        description: `Chào mừng trở lại, ${res.username}`,
      })
      if (res.role === 'ADMIN') {
        navigate('/admin/users', { replace: true })
      } else {
        navigate('/feed', { replace: true })
      }
    } catch (err: unknown) {
      const errorMsg = getApiError(
        err,
        'Đăng nhập không thành công. Vui lòng kiểm tra lại thông tin.'
      )
      form.setFieldError('password', errorMsg)
      toast.error('Lỗi đăng nhập', { description: errorMsg })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Paper withBorder shadow="md" p="xl" radius="lg">
      <Stack gap="lg">
        <Stack component="header" align="center" gap="xs">
          <Title order={1} size="h3" ta="center">
            <BrandLogo h={48} />
          </Title>
          <Text size="sm" c="dimmed" ta="center">
            Hệ Thống Mạng Xã Hội Học Tập & Ngân Hàng Đề Thi
          </Text>
        </Stack>

        <Box
          component="form"
          onSubmit={form.onSubmit(handleSubmit)}
          noValidate
        >
          <Stack gap="md">
            <TextInput
              id="login-email"
              label="Email SIS HUST"
              placeholder="an.lt235631@sis.hust.edu.vn"
              type="email"
              autoComplete="email"
              withAsterisk
              leftSection={<IconMail size={16} />}
              key={form.key('email')}
              {...form.getInputProps('email')}
            />

            <PasswordInput
              id="login-password"
              label="Mật khẩu"
              placeholder="••••••••"
              autoComplete="current-password"
              withAsterisk
              leftSection={<IconLock size={16} />}
              key={form.key('password')}
              {...form.getInputProps('password')}
            />

            <Button
              type="submit"
              color="brand"
              fullWidth
              loading={loading}
              mt="xs"
            >
              Đăng nhập hệ thống
            </Button>
          </Stack>
        </Box>
      </Stack>
    </Paper>
  )
}
