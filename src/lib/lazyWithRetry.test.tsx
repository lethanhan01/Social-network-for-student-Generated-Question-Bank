import { Suspense } from 'react'
import { Text } from '@mantine/core'
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@test-utils'
import { lazyWithRetry } from './lazyWithRetry'

const DummyComponent = () => <Text>Loaded Chunk Content</Text>

describe('Lazy Loading with Retry (lazyWithRetry.tsx)', () => {
  it('renders successfully on first load', async () => {
    const importFn = vi.fn().mockResolvedValue({ default: DummyComponent })
    const LazyComp = lazyWithRetry(importFn)

    render(
      <Suspense fallback={<Text>Loading...</Text>}>
        <LazyComp />
      </Suspense>
    )

    expect(await screen.findByText('Loaded Chunk Content')).toBeInTheDocument()
    expect(importFn).toHaveBeenCalledTimes(1)
  })

  it('retries when first import fails and succeeds on second attempt', async () => {
    let callCount = 0
    const importFn = vi.fn().mockImplementation(() => {
      callCount++
      if (callCount === 1) {
        return Promise.reject(new Error('Failed to fetch dynamically imported module'))
      }
      return Promise.resolve({ default: DummyComponent })
    })

    const LazyComp = lazyWithRetry(importFn, 2, 50)

    render(
      <Suspense fallback={<Text>Loading...</Text>}>
        <LazyComp />
      </Suspense>
    )

    expect(await screen.findByText('Loaded Chunk Content')).toBeInTheDocument()
    expect(importFn).toHaveBeenCalledTimes(2)
  })
})
