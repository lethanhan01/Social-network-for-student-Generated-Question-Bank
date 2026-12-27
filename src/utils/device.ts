/**
 * Quản lý định danh thiết bị duy nhất (Device Fingerprint) cho Client Web.
 */
const DEVICE_KEY = 'sqb_web_device_id'
const deviceIdCache = new Map<string, string>()

export function getDeviceId(): string {
  const cached = deviceIdCache.get(DEVICE_KEY)
  if (cached) {
    return cached
  }
  const existing = localStorage.getItem(DEVICE_KEY)
  if (existing) {
    deviceIdCache.set(DEVICE_KEY, existing)
    return existing
  }
  const newId = `web-${crypto.randomUUID()}`
  localStorage.setItem(DEVICE_KEY, newId)
  deviceIdCache.set(DEVICE_KEY, newId)
  return newId
}
