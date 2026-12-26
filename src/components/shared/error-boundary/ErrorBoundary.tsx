import { Component, type ErrorInfo } from 'react'
import {
  Box,
  Button,
  Center,
  Code,
  Container,
  Group,
  Paper,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core'
import {
  IconAlertTriangle,
  IconChevronDown,
  IconHome,
  IconRefresh,
} from '@tabler/icons-react'
import { logger } from '@/lib/logger'
import type { ErrorBoundaryProps, ErrorBoundaryState } from './error-boundary.types'

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    error: null,
    errorInfo: null,
    showDetails: false,
  }

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      error,
      errorInfo: null,
      showDetails: false,
    }
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({ errorInfo })
    logger.error('[ErrorBoundary caught error]', error, errorInfo)
    if (this.props.onError) {
      this.props.onError(error, errorInfo)
    }
  }

  public componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (this.state.hasError && this.props.resetKeys) {
      const hasResetKeyChanged = this.props.resetKeys.some(
        (key, idx) => key !== prevProps.resetKeys?.[idx]
      )
      if (hasResetKeyChanged) {
        this.resetState()
      }
    }
  }

  public resetState = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      showDetails: false,
    })
  }

  private handleReset = () => {
    if (this.props.onReset) {
      this.props.onReset()
      this.resetState()
    } else {
      this.resetState()
      window.location.reload()
    }
  }

  private handleNavigateHome = () => {
    this.resetState()
    if (this.props.onNavigateHome) {
      this.props.onNavigateHome()
    } else {
      window.location.href = '/'
    }
  }

  public render() {
    if (this.state.hasError) {
      const isDev = import.meta.env.DEV

      return (
        <Center mih="50vh" p="md" w="100%">
          <Container size="sm" w="100%">
            <Paper
              role="alert"
              aria-live="assertive"
              withBorder
              shadow="sm"
              p="xl"
              radius="lg"
            >
              <Stack align="center" gap="md">
                <ThemeIcon size={64} radius="xl" variant="light" color="danger">
                  <IconAlertTriangle size={32} />
                </ThemeIcon>

                <Title order={2} size="h3" ta="center">
                  {this.props.fallbackTitle ||
                    'Đã có sự cố xảy ra / An unexpected error occurred'}
                </Title>

                <Text size="sm" c="dimmed" ta="center" maw={440}>
                  {this.props.fallbackMessage ||
                    'Đã xảy ra lỗi không mong muốn khi hiển thị nội dung này. Vui lòng thử tải lại trang.'}
                </Text>

                <Group justify="center" gap="sm" mt="xs">
                  <Button
                    variant="default"
                    leftSection={<IconRefresh size={16} />}
                    onClick={this.handleReset}
                  >
                    Thử tải lại / Reload
                  </Button>

                  <Button
                    color="brand"
                    leftSection={<IconHome size={16} />}
                    onClick={this.handleNavigateHome}
                  >
                    Về trang chủ / Home
                  </Button>
                </Group>

                {isDev && this.state.error && (
                  <Box w="100%" mt="sm">
                    <Button
                      variant="subtle"
                      color="danger"
                      size="xs"
                      leftSection={<IconChevronDown size={14} />}
                      onClick={() =>
                        this.setState((s) => ({ showDetails: !s.showDetails }))
                      }
                    >
                      Chi tiết lỗi (Chỉ hiển thị ở chế độ DEV)
                    </Button>
                    {this.state.showDetails && (
                      <Code block mt="xs" mah={240}>
                        {this.state.error.toString()}
                        {'\n\n'}
                        {this.state.errorInfo?.componentStack}
                      </Code>
                    )}
                  </Box>
                )}
              </Stack>
            </Paper>
          </Container>
        </Center>
      )
    }

    return this.props.children
  }
}

export type { ErrorBoundaryProps, ErrorBoundaryState } from './error-boundary.types'
