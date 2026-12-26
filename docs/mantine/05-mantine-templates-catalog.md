# Catalog 7 Nhóm Giao Diện Mẫu: Mantine UI v9 (`ui.mantine.dev`) + TanStack Query v5 (`@sqb/frontend`)

Tài liệu này cung cấp **7 nhóm Full-Stack UI Templates** cho **SQB HUST Frontend (`@sqb/frontend`)**, chuyển đổi theo quy trình 4 bước Zero-Hex bắt buộc từ [`https://ui.mantine.dev/`](https://ui.mantine.dev/) và [`https://mantine.dev/`](https://mantine.dev/), kết nối trực tiếp với **TanStack Query v5 (`queryOptions()`, `useQuery`, `useMutation`, `keepPreviousData`)**, **`react-router-dom` v6 (`Link`, `useLocation`)**, và **`@mantine/form` (`mode: 'uncontrolled'`) + Zod v4**.

Mọi mẫu dưới đây **tự chứa 100% (Zero Client Code Extraction)** và tách bạch rõ 2 lớp theo quy chuẩn `API-007`:

1. **Tầng Dữ liệu & Query Options Factory (`queryOptions` + Typed Axios Service + Zod v4):** Đóng gói `queryKey`, `queryFn` (nhận `{ signal }`), `staleTime` và hàm mutation.
2. **Tầng Giao diện Mantine v9:** Chỉ tiêu thụ `useQuery(...)` và `useMutation(...)`, tuyệt đối không chứa endpoint URL thô trong thân JSX.

---

## MỤC LỤC

1. [Nhóm 1 — Workspace `AppShell`, Navbar & UserMenu (`AppShell` + `queryClient.clear()`)](#1-nhóm-1-workspace-appshell-navbar-usermenu-appshell-queryclientclear)
2. [Nhóm 2 — Authentication & Password Strength (`@mantine/form` + `useMutation`)](#2-nhóm-2-authentication-password-strength-mantineform-usemutation)
3. [Nhóm 3 — Student Dashboard, StatsGrid & Exam/Practice Card (`queryOptions` + `useQuery` + `Skeleton`)](#3-nhóm-3-student-dashboard-statsgrid-exampractice-card-queryoptions-usequery-skeleton)
4. [Nhóm 4 — Question Proposal Wizard (`Stepper` + `Dropzone` + Subject Search)](#4-nhóm-4-question-proposal-wizard-stepper-dropzone-subject-search)
5. [Nhóm 5 — Practice/Exam Split-View & Result Review (`RingProgress` + `Accordion`)](#5-nhóm-5-practiceexam-split-view-result-review-ringprogress-accordion)
6. [Nhóm 6 — Lecturer Review Master-Detail & Server-Paginated Table (`Table.ScrollContainer` + `Drawer`)](#6-nhóm-6-lecturer-review-master-detail-server-paginated-table-tablescrollcontainer-drawer)
7. [Nhóm 7 — Social Feed Header & Offline Banner (`useNetwork`)](#7-nhóm-7-social-feed-header-offline-banner-usenetwork)

---

## 1. Nhóm 1 — Workspace `AppShell`, Navbar & UserMenu (`AppShell` + `queryClient.clear()`)

Tham chiếu [`ui.mantine.dev/category/navbars/`](https://ui.mantine.dev/category/navbars/) và [`mantine.dev/core/app-shell/`](https://mantine.dev/core/app-shell/). Tích hợp điều hướng `<NavLink component={Link} to="...">` của `react-router-dom`, chuyển đổi Light/Dark qua `useMantineColorScheme()`, và xóa sạch bộ nhớ đệm `queryClient.clear()` khi đăng xuất (`SEC-010`).

```tsx
import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  ActionIcon,
  AppShell,
  Avatar,
  Burger,
  Group,
  Menu,
  NavLink,
  Stack,
  Text,
  Title,
  UnstyledButton,
  useMantineColorScheme,
} from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import {
  IconBook,
  IconChecklist,
  IconFileText,
  IconLogout,
  IconMessages,
  IconMoon,
  IconSun,
  IconUser,
} from '@tabler/icons-react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'

// --- Tầng 1: Domain Mutation Service ---
async function requestServerLogout(): Promise<void> {
  await axios.post(
    '/api/v1/auth/logout',
    {},
    { headers: { 'Idempotency-Key': crypto.randomUUID() } }
  )
}

const SQB_NAV_ITEMS = [
  {
    to: '/feed',
    label: 'Bảng tin học tập',
    icon: IconMessages,
  },
  {
    to: '/questions',
    label: 'Ngân hàng câu hỏi',
    icon: IconBook,
  },
  {
    to: '/practice',
    label: 'Luyện tập & Thi thử',
    icon: IconChecklist,
  },
  {
    to: '/exams',
    label: 'Bộ đề thi',
    icon: IconFileText,
  },
  {
    to: '/profile',
    label: 'Hồ sơ sinh viên',
    icon: IconUser,
  },
] as const

export interface SqbWorkspaceShellProps {
  userName: string
  userEmail: string
  onLoggedOut: () => void
  children: ReactNode
}

// --- Tầng 2: Mantine v9 AppShell Component ---
export function SqbWorkspaceShell({
  userName,
  userEmail,
  onLoggedOut,
  children,
}: SqbWorkspaceShellProps) {
  const { pathname } = useLocation()
  const [mobileOpened, { toggle: toggleMobile, close: closeMobile }] =
    useDisclosure(false)
  const { colorScheme, toggleColorScheme } = useMantineColorScheme()
  const queryClient = useQueryClient()

  const logoutMutation = useMutation({
    mutationFn: requestServerLogout,
    onSettled: () => {
      queryClient.clear()
      onLoggedOut()
    },
  })

  return (
    <AppShell
      header={{ height: 60 }}
      navbar={{
        width: 260,
        breakpoint: 'sm',
        collapsed: { mobile: !mobileOpened },
      }}
      padding="md"
    >
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between">
          <Group gap="sm">
            <Burger
              opened={mobileOpened}
              onClick={toggleMobile}
              hiddenFrom="sm"
              size="sm"
              aria-label="Mở menu điều hướng"
            />
            <Title order={1} size="h4">
              SQB HUST
            </Title>
          </Group>

          <Group gap="sm">
            <ActionIcon
              variant="default"
              size="lg"
              onClick={toggleColorScheme}
              aria-label="Chuyển đổi giao diện sáng tối"
            >
              {colorScheme === 'dark' ? (
                <IconSun size={18} stroke={1.5} aria-hidden="true" />
              ) : (
                <IconMoon size={18} stroke={1.5} aria-hidden="true" />
              )}
            </ActionIcon>

            <Menu shadow="md" width={220} position="bottom-end">
              <Menu.Target>
                <UnstyledButton aria-label="Mở menu tài khoản">
                  <Group gap="xs">
                    <Avatar color="brand" radius="xl" name={userName} />
                    <Stack gap={0} visibleFrom="xs">
                      <Text size="sm" fw={600}>
                        {userName}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {userEmail}
                      </Text>
                    </Stack>
                  </Group>
                </UnstyledButton>
              </Menu.Target>

              <Menu.Dropdown>
                <Menu.Label>Tài khoản SQB HUST</Menu.Label>
                <Menu.Item
                  component={Link}
                  to="/profile"
                  leftSection={
                    <IconUser size={16} stroke={1.5} aria-hidden="true" />
                  }
                >
                  Hồ sơ cá nhân
                </Menu.Item>
                <Menu.Divider />
                <Menu.Item
                  color="danger"
                  leftSection={
                    <IconLogout size={16} stroke={1.5} aria-hidden="true" />
                  }
                  onClick={() => logoutMutation.mutate()}
                >
                  Đăng xuất
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar p="sm">
        <Stack gap="xs">
          {SQB_NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const isActive =
              pathname === item.to || pathname.startsWith(`${item.to}/`)
            return (
              <NavLink
                key={item.to}
                component={Link}
                to={item.to}
                label={item.label}
                active={isActive}
                color="brand"
                onClick={closeMobile}
                leftSection={<Icon size={18} stroke={1.5} aria-hidden="true" />}
              />
            )
          })}
        </Stack>
      </AppShell.Navbar>

      <AppShell.Main>{children}</AppShell.Main>
    </AppShell>
  )
}
```

---

## 2. Nhóm 2 — Authentication & Password Strength (`@mantine/form` + `useMutation`)

Tham chiếu [`ui.mantine.dev/category/authentication/`](https://ui.mantine.dev/category/authentication/) và [`mantine.dev/form/values/`](https://mantine.dev/form/values/). Dùng `@mantine/form` (`mode: 'uncontrolled'`, `onValuesChange` để tính độ mạnh mật khẩu mà không cần re-render toàn form), thanh `<Progress>`, và `useMutation` ánh xạ lỗi trường từ server vào `form.setErrors`.

```tsx
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Alert,
  Anchor,
  Box,
  Button,
  Container,
  Group,
  Paper,
  PasswordInput,
  Progress,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core'
import { schemaResolver, useForm } from '@mantine/form'
import { IconAlertCircle, IconCheck } from '@tabler/icons-react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { z } from 'zod'

// --- Tầng 1: Schema Zod v4, Lỗi Validation & Mutation Service ---
const registerFormSchema = z.object({
  fullName: z.string().trim().min(2, 'Họ và tên cần tối thiểu 2 ký tự'),
  email: z.string().trim().email('Địa chỉ email HUST không hợp lệ'),
  password: z
    .string()
    .min(8, 'Mật khẩu tối thiểu 8 ký tự')
    .regex(/[A-Z]/, 'Cần ít nhất 1 chữ cái viết hoa')
    .regex(/[0-9]/, 'Cần ít nhất 1 chữ số'),
})

export type RegisterFormValues = z.infer<typeof registerFormSchema>

export class AuthValidationError extends Error {
  constructor(
    message: string,
    public readonly fieldErrors?: Record<string, string[]>
  ) {
    super(message)
    this.name = 'AuthValidationError'
  }
}

export const authSessionKeys = {
  session: () => ['auth', 'session'] as const,
}

async function submitRegisterAccount(
  payload: RegisterFormValues
): Promise<void> {
  await axios.post('/api/v1/auth/register', payload, {
    headers: { 'Idempotency-Key': crypto.randomUUID() },
  })
}

function calculatePasswordStrength(password: string): number {
  let score = 0
  if (password.length >= 8) score += 34
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 33
  if (/[0-9]/.test(password)) score += 33
  return score
}

// --- Tầng 2: Mantine v9 Authentication Component ---
export function SqbRegisterCard({
  onRegistered,
}: {
  onRegistered: () => void
}) {
  const queryClient = useQueryClient()
  const [passwordStrength, setPasswordStrength] = useState(0)

  const form = useForm<RegisterFormValues>({
    mode: 'uncontrolled',
    initialValues: {
      fullName: '',
      email: '',
      password: '',
    },
    validate: schemaResolver(registerFormSchema, { sync: true }),
    onValuesChange: (values) => {
      setPasswordStrength(calculatePasswordStrength(values.password))
    },
  })

  const registerMutation = useMutation({
    mutationFn: submitRegisterAccount,
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: authSessionKeys.session(),
      })
      onRegistered()
    },
    onError: (err) => {
      if (err instanceof AuthValidationError && err.fieldErrors) {
        const mapped: Record<string, string> = {}
        for (const [key, messages] of Object.entries(err.fieldErrors)) {
          if (messages[0]) mapped[key] = messages[0]
        }
        form.setErrors(mapped)
      }
    },
  })

  const strengthColor =
    passwordStrength === 100
      ? 'success'
      : passwordStrength >= 60
        ? 'warning'
        : 'danger'

  return (
    <Container size={440} py="xl">
      <Stack gap="md">
        <Stack gap={4} align="center">
          <Title order={1} size="h2" ta="center">
            Tạo tài khoản SQB HUST
          </Title>
          <Text c="dimmed" size="sm" ta="center">
            Đã có tài khoản?{' '}
            <Anchor component={Link} to="/login" size="sm" c="brand">
              Đăng nhập ngay
            </Anchor>
          </Text>
        </Stack>

        <Paper withBorder shadow="sm" p="xl" radius="md">
          <Box
            component="form"
            onSubmit={form.onSubmit((values) =>
              registerMutation.mutate(values)
            )}
            noValidate
          >
            <Stack gap="md">
              {registerMutation.isError ? (
                <Alert
                  color="danger"
                  variant="light"
                  title="Đăng ký không thành công"
                  icon={
                    <IconAlertCircle
                      size={18}
                      stroke={1.5}
                      aria-hidden="true"
                    />
                  }
                >
                  {registerMutation.error instanceof Error
                    ? registerMutation.error.message
                    : 'Vui lòng kiểm tra lại thông tin đăng ký.'}
                </Alert>
              ) : null}

              <TextInput
                withAsterisk
                label="Họ và tên sinh viên"
                placeholder="Nguyễn Minh An"
                key={form.key('fullName')}
                {...form.getInputProps('fullName')}
              />

              <TextInput
                withAsterisk
                type="email"
                label="Email HUST"
                placeholder="an.nm210001@sis.hust.edu.vn"
                key={form.key('email')}
                {...form.getInputProps('email')}
              />

              <Stack gap="xs">
                <PasswordInput
                  withAsterisk
                  label="Mật khẩu"
                  placeholder="Tối thiểu 8 ký tự, gồm chữ hoa và số"
                  key={form.key('password')}
                  {...form.getInputProps('password')}
                />
                <Progress
                  value={passwordStrength}
                  color={strengthColor}
                  size="sm"
                  radius="xl"
                  aria-label="Độ mạnh mật khẩu"
                />
                <Group gap={6}>
                  <IconCheck size={14} stroke={1.5} aria-hidden="true" />
                  <Text size="xs" c="dimmed">
                    Kết hợp chữ hoa, chữ thường và chữ số để bảo mật tài khoản.
                  </Text>
                </Group>
              </Stack>

              <Button
                type="submit"
                color="brand"
                fullWidth
                mt="xs"
                loading={registerMutation.isPending}
              >
                Đăng ký tài khoản
              </Button>
            </Stack>
          </Box>
        </Paper>
      </Stack>
    </Container>
  )
}
```

---

## 3. Nhóm 3 — Student Dashboard, StatsGrid & Exam/Practice Card (`queryOptions` + `useQuery` + `Skeleton`)

Tham chiếu [`ui.mantine.dev/category/stats/`](https://ui.mantine.dev/category/stats/) và [`ui.mantine.dev/category/cards/`](https://ui.mantine.dev/category/cards/). Sử dụng `<UnstyledButton mod={{ active }}>` bọc `<Paper withBorder>` cho thẻ đề thi/luyện tập, kết hợp `useQuery(studentExamQueries.list())` và Derived State thuần.

```tsx
import { useState } from 'react'
import {
  Badge,
  Group,
  Paper,
  SegmentedControl,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  TextInput,
  Title,
  UnstyledButton,
} from '@mantine/core'
import { IconSearch } from '@tabler/icons-react'
import { queryOptions, useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { z } from 'zod'
import classes from './student-dashboard.module.css'

// --- Tầng 1: Schema & queryOptions() Factory ---
const examCardSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  subjectCode: z.string(),
  status: z.enum(['IN_PROGRESS', 'COMPLETED', 'UPCOMING']),
  bestScorePercent: z.number().nullable(),
})

export type StudentExamDto = z.infer<typeof examCardSchema>

async function fetchStudentExams(
  signal?: AbortSignal
): Promise<StudentExamDto[]> {
  const { data } = await axios.get<unknown>('/api/v1/exams', { signal })
  return z.object({ items: z.array(examCardSchema) }).parse(data).items
}

export const studentExamQueries = {
  all: () => ['exams'] as const,
  list: () =>
    queryOptions({
      queryKey: ['exams', 'list'] as const,
      queryFn: ({ signal }) => fetchStudentExams(signal),
      staleTime: 15_000,
    }),
}

const STATUS_FILTER_DATA = [
  { label: 'Tất cả', value: 'ALL' },
  { label: 'Đang luyện', value: 'IN_PROGRESS' },
  { label: 'Hoàn thành', value: 'COMPLETED' },
]

// --- Tầng 2: Mantine v9 Student Dashboard Component ---
export function StudentExamDashboard({
  selectedId,
  onSelectExam,
}: {
  selectedId: number | null
  onSelectExam: (id: number) => void
}) {
  const [statusFilter, setStatusFilter] = useState<string>('ALL')
  const [keyword, setKeyword] = useState('')

  const { data: exams = [], isPending } = useQuery(studentExamQueries.list())

  const completedCount = exams.filter((e) => e.status === 'COMPLETED').length
  const activeCount = exams.filter((e) => e.status === 'IN_PROGRESS').length

  const filteredExams = exams.filter((exam) => {
    const matchesStatus = statusFilter === 'ALL' || exam.status === statusFilter
    const normalizedKeyword = keyword.trim().toLowerCase()
    const matchesKeyword =
      !normalizedKeyword ||
      exam.title.toLowerCase().includes(normalizedKeyword) ||
      exam.subjectCode.toLowerCase().includes(normalizedKeyword)
    return matchesStatus && matchesKeyword
  })

  return (
    <Stack gap="lg">
      <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
        <Paper withBorder p="md" radius="md">
          <Text size="xs" c="dimmed" tt="uppercase" fw={700}>
            Tổng bộ đề
          </Text>
          <Title order={2} size="h2" mt="xs">
            {exams.length}
          </Title>
        </Paper>
        <Paper withBorder p="md" radius="md">
          <Text size="xs" c="dimmed" tt="uppercase" fw={700}>
            Đang luyện tập
          </Text>
          <Title order={2} size="h2" mt="xs">
            {activeCount}
          </Title>
        </Paper>
        <Paper withBorder p="md" radius="md">
          <Text size="xs" c="dimmed" tt="uppercase" fw={700}>
            Đã hoàn thành
          </Text>
          <Title order={2} size="h2" mt="xs">
            {completedCount}
          </Title>
        </Paper>
      </SimpleGrid>

      <Group justify="space-between" wrap="wrap" gap="sm">
        <TextInput
          placeholder="Tìm theo tên đề hoặc mã học phần..."
          value={keyword}
          onChange={(e) => setKeyword(e.currentTarget.value)}
          leftSection={<IconSearch size={16} stroke={1.5} aria-hidden="true" />}
        />
        <SegmentedControl
          value={statusFilter}
          onChange={setStatusFilter}
          data={STATUS_FILTER_DATA}
        />
      </Group>

      {isPending ? (
        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
          <Skeleton height={110} radius="md" />
          <Skeleton height={110} radius="md" />
        </SimpleGrid>
      ) : (
        <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
          {filteredExams.map((exam) => (
            <UnstyledButton
              key={exam.id}
              onClick={() => onSelectExam(exam.id)}
              className={classes.examCardTrigger}
              mod={{ active: selectedId === exam.id }}
              w="100%"
            >
              <Paper
                withBorder
                p="md"
                radius="md"
                className={classes.examCardBody}
              >
                <Group justify="space-between" align="flex-start">
                  <Stack gap={4}>
                    <Title order={3} size="h5">
                      {exam.title}
                    </Title>
                    <Text size="sm" c="dimmed">
                      Học phần: {exam.subjectCode}
                    </Text>
                  </Stack>
                  <Badge
                    color={
                      exam.status === 'COMPLETED'
                        ? 'success'
                        : exam.status === 'IN_PROGRESS'
                          ? 'brand'
                          : 'neutral'
                    }
                    variant="light"
                  >
                    {exam.status}
                  </Badge>
                </Group>
              </Paper>
            </UnstyledButton>
          ))}
        </SimpleGrid>
      )}
    </Stack>
  )
}
```

```css
/* student-dashboard.module.css */
.examCardTrigger {
  display: block;
  text-align: start;
  border-radius: var(--mantine-radius-md);

  &:focus-visible {
    outline: rem(2px) solid var(--mantine-primary-color-filled);
    outline-offset: rem(2px);
  }
}

.examCardBody {
  background-color: light-dark(
    var(--mantine-color-gray-0),
    var(--mantine-color-dark-6)
  );
  transition: border-color 150ms ease;

  @mixin hover {
    background-color: var(--mantine-color-default-hover);
  }

  .examCardTrigger[data-active] & {
    background-color: var(--mantine-primary-color-light);
    border-color: var(--mantine-primary-color-filled);
  }
}
```

---

## 4. Nhóm 4 — Question Proposal Wizard (`Stepper` + `Dropzone` + Subject Search)

Tham chiếu [`mantine.dev/core/stepper/`](https://mantine.dev/core/stepper/) và [`mantine.dev/x/dropzone/`](https://mantine.dev/x/dropzone/). Đặt `pointer-events: none` cho nội dung bên trong `<Dropzone>` qua class `.dropzoneInner` trong CSS Module (tuân thủ `SEM-TOKEN-003` cấm `style={{}}`).

```tsx
import { useState } from 'react'
import {
  Button,
  Group,
  Loader,
  Paper,
  Radio,
  Select,
  Stack,
  Stepper,
  Text,
  Title,
} from '@mantine/core'
import { Dropzone, IMAGE_MIME_TYPE } from '@mantine/dropzone'
import { useDebouncedValue } from '@mantine/hooks'
import { notifications } from '@mantine/notifications'
import { IconFileCheck, IconUpload, IconX } from '@tabler/icons-react'
import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import axios from 'axios'
import { z } from 'zod'
import classes from './question-proposal.module.css'

// --- Tầng 1: Schema, queryOptions() Factory & Mutation Service ---
const wizardSubjectSchema = z.object({
  id: z.number().int(),
  code: z.string(),
  name: z.string(),
})

export type WizardSubjectOption = z.infer<typeof wizardSubjectSchema>

async function searchWizardSubjects(
  query: string,
  signal?: AbortSignal
): Promise<WizardSubjectOption[]> {
  const { data } = await axios.get<unknown>('/api/v1/subjects/search', {
    params: { q: query, limit: 15 },
    signal,
  })
  return z.array(wizardSubjectSchema).parse(data)
}

async function submitQuestionProposalRequest(payload: {
  subjectId: number
  questionType: 'SINGLE_CHOICE' | 'MULTI_CHOICE'
}): Promise<{ id: number }> {
  const { data } = await axios.post<unknown>('/api/v1/questions', payload, {
    headers: { 'Idempotency-Key': crypto.randomUUID() },
  })
  return z.object({ id: z.number().int() }).parse(data)
}

export const proposalWizardQueries = {
  questionsAll: () => ['questions'] as const,
  subjectSearch: (query: string) =>
    queryOptions({
      queryKey: ['subjects', 'search', { query, limit: 15 }] as const,
      queryFn: ({ signal }) => searchWizardSubjects(query, signal),
      staleTime: 60_000,
    }),
}

// --- Tầng 2: Mantine v9 Stepper + Dropzone Component ---
export function QuestionProposalWizard({
  onProposalSubmitted,
}: {
  onProposalSubmitted: (questionId: number) => void
}) {
  const queryClient = useQueryClient()
  const [activeStep, setActiveStep] = useState(0)
  const [attachmentName, setAttachmentName] = useState<string | null>(null)
  const [subjectId, setSubjectId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch] = useDebouncedValue(searchQuery.trim(), 300)
  const [questionType, setQuestionType] = useState<
    'SINGLE_CHOICE' | 'MULTI_CHOICE'
  >('SINGLE_CHOICE')

  const { data: subjectList = [], isFetching: isSearchingSubjects } = useQuery(
    proposalWizardQueries.subjectSearch(debouncedSearch)
  )

  const submitMutation = useMutation({
    mutationFn: () =>
      submitQuestionProposalRequest({
        subjectId: Number(subjectId),
        questionType,
      }),
    onSuccess: async (created) => {
      await queryClient.invalidateQueries({
        queryKey: proposalWizardQueries.questionsAll(),
      })
      notifications.show({
        color: 'success',
        title: 'Gửi đề xuất câu hỏi thành công',
        message: 'Câu hỏi đã được chuyển tới hàng đợi kiểm duyệt của giảng viên.',
      })
      onProposalSubmitted(created.id)
    },
  })

  return (
    <Paper withBorder p="xl" radius="md">
      <Stack gap="xl">
        <Title order={2} size="h3">
          Đề xuất câu hỏi mới vào ngân hàng đề
        </Title>

        <Stepper active={activeStep} onStepClick={setActiveStep} color="brand">
          <Stepper.Step label="Bước 1" description="Hình minh họa (tùy chọn)">
            <Stack gap="md" mt="md">
              <Dropzone
                onDrop={(files) => {
                  if (files[0]) setAttachmentName(files[0].name)
                }}
                maxSize={5 * 1024 * 1024}
                accept={IMAGE_MIME_TYPE}
              >
                <Group
                  justify="center"
                  gap="md"
                  mih={140}
                  className={classes.dropzoneInner}
                >
                  <Dropzone.Accept>
                    <IconUpload size={36} stroke={1.5} aria-hidden="true" />
                  </Dropzone.Accept>
                  <Dropzone.Reject>
                    <IconX size={36} stroke={1.5} aria-hidden="true" />
                  </Dropzone.Reject>
                  <Dropzone.Idle>
                    <IconFileCheck size={36} stroke={1.5} aria-hidden="true" />
                  </Dropzone.Idle>
                  <Stack gap={4}>
                    <Text size="md" fw={600}>
                      Kéo thả ảnh sơ đồ/đề bài vào đây hoặc nhấn để chọn tệp
                    </Text>
                    <Text size="xs" c="dimmed">
                      Hỗ trợ PNG/JPEG/WebP tối đa 5MB
                    </Text>
                  </Stack>
                </Group>
              </Dropzone>
              {attachmentName ? (
                <Text size="sm" c="brand" fw={500}>
                  Đã đính kèm tệp: {attachmentName}
                </Text>
              ) : null}
            </Stack>
          </Stepper.Step>

          <Stepper.Step label="Bước 2" description="Chọn học phần">
            <Stack gap="md" mt="md">
              <Select
                searchable
                label="Học phần HUST"
                placeholder="Tìm kiếm mã hoặc tên học phần..."
                value={subjectId}
                onChange={setSubjectId}
                searchValue={searchQuery}
                onSearchChange={setSearchQuery}
                data={subjectList.map((s) => ({
                  value: String(s.id),
                  label: `${s.code} — ${s.name}`,
                }))}
                rightSection={
                  isSearchingSubjects ? <Loader size="xs" /> : null
                }
              />
            </Stack>
          </Stepper.Step>

          <Stepper.Step label="Bước 3" description="Loại câu hỏi">
            <Stack gap="md" mt="md">
              <Radio.Group
                value={questionType}
                onChange={(val) =>
                  setQuestionType(
                    val === 'MULTI_CHOICE' ? 'MULTI_CHOICE' : 'SINGLE_CHOICE'
                  )
                }
                name="questionType"
                label="Chọn định dạng chấm điểm câu hỏi"
              >
                <Stack gap="sm" mt="xs">
                  <Radio
                    value="SINGLE_CHOICE"
                    label="Trắc nghiệm một đáp án đúng"
                  />
                  <Radio
                    value="MULTI_CHOICE"
                    label="Trắc nghiệm nhiều đáp án đúng"
                  />
                </Stack>
              </Radio.Group>
            </Stack>
          </Stepper.Step>
        </Stepper>

        <Group justify="space-between">
          <Button
            variant="default"
            disabled={activeStep === 0}
            onClick={() => setActiveStep((s) => Math.max(0, s - 1))}
          >
            Quay lại
          </Button>

          {activeStep < 2 ? (
            <Button
              color="brand"
              onClick={() => setActiveStep((s) => Math.min(2, s + 1))}
            >
              Tiếp tục
            </Button>
          ) : (
            <Button
              color="brand"
              disabled={!subjectId}
              loading={submitMutation.isPending}
              onClick={() => submitMutation.mutate()}
            >
              Gửi giảng viên duyệt
            </Button>
          )}
        </Group>
      </Stack>
    </Paper>
  )
}
```

```css
/* question-proposal.module.css */
.dropzoneInner {
  pointer-events: none;
}
```

---

## 5. Nhóm 5 — Practice/Exam Split-View & Result Review (`RingProgress` + `Accordion`)

Tham chiếu [`ui.mantine.dev/category/stats/`](https://ui.mantine.dev/category/stats/) (`StatsRing`) và [`mantine.dev/core/accordion/`](https://mantine.dev/core/accordion/). Hiển thị kết quả luyện tập/thi thử theo bố cục 2 cột `<Grid>`, `<RingProgress>`, `<Timeline>`, và `<Accordion>` giải thích từng câu hỏi từ `useQuery(practiceResultQueries.bySession(sessionId))`.

```tsx
import {
  Accordion,
  Badge,
  Center,
  Grid,
  Group,
  Paper,
  RingProgress,
  Skeleton,
  Stack,
  Text,
  Timeline,
  Title,
} from '@mantine/core'
import { queryOptions, useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { z } from 'zod'

// --- Tầng 1: Schema Zod v4 & queryOptions() Factory ---
const reviewedAnswerSchema = z.object({
  questionIndex: z.number().int().positive(),
  stem: z.string(),
  isCorrect: z.boolean(),
  selectedAnswer: z.string(),
  correctAnswer: z.string(),
  explanation: z.string(),
})

const practiceResultSchema = z.object({
  sessionId: z.number().int(),
  scorePercent: z.number().min(0).max(100),
  passedLabel: z.enum(['EXCELLENT', 'PASS', 'NEEDS_REVIEW']),
  answers: z.array(reviewedAnswerSchema),
})

export type PracticeResultDto = z.infer<typeof practiceResultSchema>

async function fetchPracticeSessionResult(
  sessionId: number,
  signal?: AbortSignal
): Promise<PracticeResultDto> {
  const { data } = await axios.get<unknown>(
    `/api/v1/practice/sessions/${sessionId}/result`,
    { signal }
  )
  return practiceResultSchema.parse(data)
}

export const practiceResultQueries = {
  bySession: (sessionId: number) =>
    queryOptions({
      queryKey: ['practice', 'session', sessionId, 'result'] as const,
      queryFn: ({ signal }) => fetchPracticeSessionResult(sessionId, signal),
      staleTime: 60_000,
    }),
}

// --- Tầng 2: Mantine v9 Split-View Result Review Component ---
export function PracticeResultSplitView({
  sessionId,
}: {
  sessionId: number
}) {
  const { data: result, isPending } = useQuery(
    practiceResultQueries.bySession(sessionId)
  )

  if (isPending || !result) {
    return (
      <Grid gutter="md">
        <Grid.Col span={{ base: 12, md: 4 }}>
          <Skeleton height={240} radius="md" />
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 8 }}>
          <Skeleton height={240} radius="md" />
        </Grid.Col>
      </Grid>
    )
  }

  const ringColor =
    result.scorePercent >= 80
      ? 'success'
      : result.scorePercent >= 50
        ? 'warning'
        : 'danger'

  return (
    <Grid gutter="lg">
      <Grid.Col span={{ base: 12, md: 4 }}>
        <Paper withBorder p="lg" radius="md">
          <Stack align="center" gap="md">
            <Title order={2} size="h4">
              Kết Quả Phiên Luyện Tập
            </Title>
            <RingProgress
              size={160}
              thickness={14}
              roundCaps
              sections={[{ value: result.scorePercent, color: ringColor }]}
              label={
                <Center>
                  <Text fw={700} size="xl">
                    {result.scorePercent}%
                  </Text>
                </Center>
              }
            />
            <Badge color={ringColor} size="lg" variant="light">
              Đánh giá: {result.passedLabel}
            </Badge>

            <Timeline
              active={result.answers.length}
              bulletSize={20}
              lineWidth={2}
            >
              {result.answers.map((item) => (
                <Timeline.Item
                  key={item.questionIndex}
                  title={`Câu hỏi #${item.questionIndex}`}
                >
                  <Text size="xs" c="dimmed">
                    {item.isCorrect ? 'Trả lời chính xác' : 'Cần ôn tập lại'}
                  </Text>
                </Timeline.Item>
              ))}
            </Timeline>
          </Stack>
        </Paper>
      </Grid.Col>

      <Grid.Col span={{ base: 12, md: 8 }}>
        <Paper withBorder p="lg" radius="md">
          <Stack gap="md">
            <Title order={2} size="h4">
              Giải Thích Chi Tiết Từng Câu Hỏi
            </Title>
            <Accordion variant="separated" radius="md">
              {result.answers.map((item) => (
                <Accordion.Item
                  key={item.questionIndex}
                  value={`q-${item.questionIndex}`}
                >
                  <Accordion.Control>
                    <Group justify="space-between" pr="sm">
                      <Text fw={600} size="sm">
                        Câu {item.questionIndex}: {item.stem}
                      </Text>
                      <Badge
                        color={item.isCorrect ? 'success' : 'danger'}
                        variant="light"
                      >
                        {item.isCorrect ? 'Đúng' : 'Sai'}
                      </Badge>
                    </Group>
                  </Accordion.Control>
                  <Accordion.Panel>
                    <Stack gap="xs">
                      <Text size="sm">
                        Đáp án đã chọn: {item.selectedAnswer}
                      </Text>
                      <Text size="sm" fw={600}>
                        Đáp án chuẩn: {item.correctAnswer}
                      </Text>
                      <Text size="sm" c="dimmed">
                        Giải thích: {item.explanation}
                      </Text>
                    </Stack>
                  </Accordion.Panel>
                </Accordion.Item>
              ))}
            </Accordion>
          </Stack>
        </Paper>
      </Grid.Col>
    </Grid>
  )
}
```

---

## 6. Nhóm 6 — Lecturer Review Master-Detail & Server-Paginated Table (`Table.ScrollContainer` + `Drawer`)

Tham chiếu [`ui.mantine.dev/category/tables/`](https://ui.mantine.dev/category/tables/) và [`tanstack.com/query/v5/docs/framework/react/guides/paginated-queries`](https://tanstack.com/query/v5/docs/framework/react/guides/paginated-queries). Bọc bảng duyệt câu hỏi của giảng viên trong `<Table.ScrollContainer minWidth={720}>` (`MOB-005`), dùng `placeholderData: keepPreviousData` ngay trong `queryOptions()`, và mở `<Drawer>` để xem nội dung đầy đủ trước khi phê duyệt hoặc từ chối.

```tsx
import { useState } from 'react'
import {
  Badge,
  Button,
  Drawer,
  Group,
  Pagination,
  Paper,
  Skeleton,
  Stack,
  Table,
  Text,
  TextInput,
  Title,
} from '@mantine/core'
import { useDebouncedValue } from '@mantine/hooks'
import { IconSearch } from '@tabler/icons-react'
import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query'
import axios from 'axios'
import { z } from 'zod'

// --- Tầng 1: Schema & Paginated queryOptions() Factory ---
const pendingSubmissionRowSchema = z.object({
  id: z.number().int(),
  subjectCode: z.string(),
  stem: z.string(),
  authorName: z.string(),
  difficulty: z.enum(['EASY', 'MEDIUM', 'HARD']),
  explanation: z.string(),
})

const paginatedSubmissionsSchema = z.object({
  items: z.array(pendingSubmissionRowSchema),
  totalPages: z.number().int().positive(),
})

export type PendingSubmissionRow = z.infer<typeof pendingSubmissionRowSchema>
export type PaginatedSubmissionsResponse = z.infer<
  typeof paginatedSubmissionsSchema
>

export interface PendingReviewFilters {
  page: number
  limit: number
  search: string
}

async function fetchPendingSubmissions(
  filters: PendingReviewFilters,
  signal?: AbortSignal
): Promise<PaginatedSubmissionsResponse> {
  const { data } = await axios.get<unknown>('/api/v1/sessions/pending', {
    params: filters,
    signal,
  })
  return paginatedSubmissionsSchema.parse(data)
}

export const lecturerReviewQueries = {
  all: () => ['sessions', 'pending'] as const,
  list: (filters: PendingReviewFilters) =>
    queryOptions({
      queryKey: ['sessions', 'pending', filters] as const,
      queryFn: ({ signal }) => fetchPendingSubmissions(filters, signal),
      placeholderData: keepPreviousData,
      staleTime: 30_000,
    }),
}

// --- Tầng 2: Mantine v9 Master-Detail Table Component ---
export function LecturerReviewMasterDetail({
  onApprove,
  onReject,
}: {
  onApprove: (id: number) => void
  onReject: (id: number) => void
}) {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [debouncedSearch] = useDebouncedValue(search.trim(), 300)
  const [inspectedRow, setInspectedRow] =
    useState<PendingSubmissionRow | null>(null)

  const { data, isPending } = useQuery(
    lecturerReviewQueries.list({
      page,
      limit: 15,
      search: debouncedSearch,
    })
  )

  return (
    <Paper withBorder p="lg" radius="md">
      <Stack gap="md">
        <Group justify="space-between" wrap="wrap">
          <Title order={2} size="h4">
            Hàng Đợi Giảng Viên Duyệt Câu Hỏi
          </Title>
          <TextInput
            placeholder="Tìm theo mã học phần hoặc tác giả..."
            value={search}
            onChange={(e) => {
              setSearch(e.currentTarget.value)
              setPage(1)
            }}
            leftSection={
              <IconSearch size={16} stroke={1.5} aria-hidden="true" />
            }
          />
        </Group>

        {isPending ? (
          <Skeleton height={280} radius="md" />
        ) : (
          <Table.ScrollContainer minWidth={720}>
            <Table striped highlightOnHover verticalSpacing="sm">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Học phần</Table.Th>
                  <Table.Th>Nội dung câu hỏi</Table.Th>
                  <Table.Th>Sinh viên đề xuất</Table.Th>
                  <Table.Th>Độ khó</Table.Th>
                  <Table.Th>Thao tác</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {(data?.items ?? []).map((row) => (
                  <Table.Tr key={row.id}>
                    <Table.Td>
                      <Badge color="brand" variant="light">
                        {row.subjectCode}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm" fw={600} lineClamp={1}>
                        {row.stem}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm" c="dimmed">
                        {row.authorName}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Badge color="neutral" variant="outline">
                        {row.difficulty}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Button
                        size="xs"
                        variant="light"
                        color="brand"
                        onClick={() => setInspectedRow(row)}
                      >
                        Xem & Duyệt
                      </Button>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        )}

        <Group justify="flex-end">
          <Pagination
            total={data?.totalPages ?? 1}
            value={page}
            onChange={setPage}
            color="brand"
          />
        </Group>
      </Stack>

      <Drawer
        opened={inspectedRow !== null}
        onClose={() => setInspectedRow(null)}
        title={
          inspectedRow
            ? `Kiểm duyệt câu hỏi #${inspectedRow.id} (${inspectedRow.subjectCode})`
            : 'Chi tiết đề xuất câu hỏi'
        }
        position="right"
        size="md"
      >
        {inspectedRow ? (
          <Stack gap="md">
            <Badge color="brand" variant="light" size="lg">
              Độ khó: {inspectedRow.difficulty}
            </Badge>
            <Text size="sm" fw={600}>
              {inspectedRow.stem}
            </Text>
            <Text size="sm" c="dimmed">
              Giải thích đề xuất: {inspectedRow.explanation}
            </Text>
            <Group justify="flex-end" mt="md">
              <Button
                color="danger"
                variant="light"
                onClick={() => {
                  onReject(inspectedRow.id)
                  setInspectedRow(null)
                }}
              >
                Từ chối
              </Button>
              <Button
                color="success"
                onClick={() => {
                  onApprove(inspectedRow.id)
                  setInspectedRow(null)
                }}
              >
                Phê duyệt
              </Button>
            </Group>
          </Stack>
        ) : null}
      </Drawer>
    </Paper>
  )
}
```

---

## 7. Nhóm 7 — Social Feed Header & Offline Banner (`useNetwork`)

Tham chiếu [`ui.mantine.dev/category/hero/`](https://ui.mantine.dev/category/hero/) và [`mantine.dev/hooks/use-network/`](https://mantine.dev/hooks/use-network/). Kết hợp đầu trang mạng xã hội học tập SQB HUST, cụm thẻ truy cập nhanh và cảnh báo ngoại tuyến tự động cho phép gọi `queryClient.invalidateQueries()` khi kết nối mạng khôi phục.

```tsx
import { Link } from 'react-router-dom'
import {
  Alert,
  Badge,
  Button,
  Container,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core'
import { useNetwork } from '@mantine/hooks'
import {
  IconBook,
  IconRefresh,
  IconTrophy,
  IconUsersGroup,
  IconWifiOff,
} from '@tabler/icons-react'
import { useQueryClient } from '@tanstack/react-query'

const FEED_HIGHLIGHTS = [
  {
    title: 'Ngân hàng câu hỏi do sinh viên đóng góp',
    description:
      'Tra cứu và thảo luận hàng nghìn câu hỏi trắc nghiệm đã được giảng viên HUST kiểm duyệt.',
    icon: IconBook,
  },
  {
    title: 'Cộng đồng học tập theo lớp học phần',
    description:
      'Kết nối bạn cùng lớp, đặt câu hỏi giải đáp bài tập và trao đổi trực tuyến qua WebSocket.',
    icon: IconUsersGroup,
  },
  {
    title: 'Luyện đề & Bảng xếp hạng Gamification',
    description:
      'Điểm danh mỗi ngày, thi thử tính giờ và tích lũy huy hiệu thành tích học tập.',
    icon: IconTrophy,
  },
] as const

export function SocialFeedHeaderWithOfflineGuard() {
  const network = useNetwork()
  const queryClient = useQueryClient()

  return (
    <Container size="lg" py="xl">
      <Stack gap="xl">
        {!network.online ? (
          <Alert
            color="warning"
            variant="light"
            role="alert"
            title="Mất kết nối Internet"
            icon={<IconWifiOff size={18} stroke={1.5} aria-hidden="true" />}
          >
            <Group justify="space-between" align="center">
              <Text size="sm">
                Ứng dụng đang ở chế độ ngoại tuyến. Dữ liệu trong bộ nhớ đệm
                TanStack Query vẫn được giữ an toàn.
              </Text>
              <Button
                size="xs"
                color="brand"
                variant="light"
                leftSection={
                  <IconRefresh size={14} stroke={1.5} aria-hidden="true" />
                }
                onClick={() => {
                  void queryClient.invalidateQueries()
                }}
              >
                Đồng bộ lại
              </Button>
            </Group>
          </Alert>
        ) : null}

        <Stack align="center" gap="md" py="xl">
          <Badge color="brand" variant="light" size="lg">
            Mạng Xã Hội Ngân Hàng Câu Hỏi Sinh Viên HUST
          </Badge>
          <Title order={1} ta="center">
            Cùng Nhau Xây Dựng & Ôn Luyện Ngân Hàng Đề Thi
          </Title>
          <Text c="dimmed" size="lg" ta="center" maw={680}>
            Chia sẻ câu hỏi ôn tập theo từng mã học phần, thảo luận đáp án trực
            tiếp cùng bạn học và luyện thi bám sát chương trình đào tạo.
          </Text>
          <Group gap="md" mt="xs">
            <Button
              component={Link}
              to="/questions/new"
              size="md"
              color="brand"
            >
              Đề xuất câu hỏi mới
            </Button>
            <Button
              component={Link}
              to="/practice"
              size="md"
              variant="default"
            >
              Bắt đầu luyện đề
            </Button>
          </Group>
        </Stack>

        <SimpleGrid cols={{ base: 1, md: 3 }} spacing="lg">
          {FEED_HIGHLIGHTS.map((item) => {
            const Icon = item.icon
            return (
              <Paper key={item.title} withBorder p="lg" radius="md">
                <Stack gap="sm">
                  <ThemeIcon
                    color="brand"
                    variant="light"
                    size="lg"
                    radius="md"
                  >
                    <Icon size={20} stroke={1.5} aria-hidden="true" />
                  </ThemeIcon>
                  <Title order={2} size="h4">
                    {item.title}
                  </Title>
                  <Text size="sm" c="dimmed">
                    {item.description}
                  </Text>
                </Stack>
              </Paper>
            )
          })}
        </SimpleGrid>
      </Stack>
    </Container>
  )
}
```
