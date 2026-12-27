import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios'
import api, { refreshAccessToken } from './api'
import { useAuthStore } from '@/stores/authStore'

const originalAdapter = api.defaults.adapter
function unauthorized(config: InternalAxiosRequestConfig): never {
  throw new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, undefined, {
    status: 401, statusText: 'Unauthorized', headers: {}, config,
    data: { code: '9998', message: 'Invalid credentials', data: null },
  })
}
describe('Authentication refresh boundaries', () => {
  beforeEach(() => {
    useAuthStore.getState().setAuth({ user_id: 1, roles: ['STUDENT'] }, 'expired', 'expired-refresh')
  })
  afterEach(() => {
    api.defaults.adapter = originalAdapter
    useAuthStore.getState().clearAuth()
    vi.restoreAllMocks()
  })
  it('TC-AUTH-01: returns login failure directly without replaying with a stale refresh token', async () => {
    const adapter = vi.fn<AxiosAdapter>(async (config) => unauthorized(config))
    api.defaults.adapter = adapter
    await expect(api.post('/auth/login', { email: 'test@example.test', password: 'test-only' }))
      .rejects.toMatchObject({ response: { status: 401 } })
    expect(adapter).toHaveBeenCalledTimes(1)
    expect(adapter.mock.calls[0][0].headers.get('Authorization')).toBeUndefined()
  }, 2000)
  it('TC-AUTH-02: rejects and clears the expired session when refresh also fails instead of deadlocking', async () => {
    const urls: Array<string | undefined> = []
    api.defaults.adapter = async (config) => {
      urls.push(config.url)
      return unauthorized(config)
    }
    await expect(api.get('/users/me')).rejects.toMatchObject({ response: { status: 401 } })
    expect(urls).toEqual(['/users/me', '/auth/refresh'])
    expect(useAuthStore.getState().token).toBeNull()
    expect(useAuthStore.getState().refreshToken).toBeNull()
  }, 2000)
  it('TC-AUTH-03: deduplicates concurrent Axios 401 and SSE refreshAccessToken into one /auth/refresh call', async () => {
    let refreshCalls = 0
    api.defaults.adapter = async (config) => {
      if (config.url === '/auth/refresh') {
        refreshCalls += 1
        await new Promise((r) => setTimeout(r, 20))
        return {
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
          data: { code: '1000', message: 'OK', data: { access_token: 'rotated-token' } },
        }
      }
      if (config.headers.get('Authorization') === 'Bearer rotated-token') {
        return {
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
          data: { code: '1000', message: 'OK', data: { ok: true } },
        }
      }
      return unauthorized(config)
    }

    const [axiosRes, sseToken] = await Promise.all([api.get('/users/me'), refreshAccessToken()])
    expect(refreshCalls).toBe(1)
    expect(sseToken).toBe('rotated-token')
    expect(axiosRes.data.data).toEqual({ ok: true })
    expect(useAuthStore.getState().token).toBe('rotated-token')
  }, 2000)
})
