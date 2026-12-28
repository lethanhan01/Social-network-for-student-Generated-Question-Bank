import { test, expect } from '@playwright/test'

test('Friends and all chat entry points use the restored interface', async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('sqb-auth-storage', JSON.stringify({ state: {
      user: { user_id: 1, fullName: 'Nguyễn Minh Anh', roles: ['STUDENT'], role: 'STUDENT' },
      token: 'layout-test', isAuthenticated: true,
    }, version: 0 }))
    localStorage.setItem('gym-locale', 'vi')
    localStorage.setItem('rogym-theme', JSON.stringify({ state: { theme: 'dark' }, version: 0 }))
  })
  await page.routeWebSocket('**/ws/**', socket => socket.close())
  const targets = []
  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname
    const pagination = { has_next: false }
    let data = { items: [], pagination }
    if (path.endsWith('/friendships')) data = {
      items: [{ user_id: 2, full_name: 'Trần Tuấn Anh', mutual_friends_count: 4 }], pagination,
    }
    else if (path.endsWith('/friendships/requests/received')) data = {
      items: [{ requester: { user_id: 3, full_name: 'Vũ Thị Hạnh' } }], pagination,
    }
    else if (path.endsWith('/conversations/presence')) data = []
    else if (path.endsWith('/conversations')) data = {
      items: [{ conversation_id: 7, type: 'DIRECT', display_name: 'Trần Tuấn Anh',
        last_message: { message_id: 2, content: 'Cùng ôn tập Công nghệ Web nhé!' } }], pagination,
    }
    else if (path.endsWith('/conversations/direct')) {
      targets.push(route.request().postDataJSON().target_user_id)
      data = { conversation_id: 7 }
    }
    else if (path.endsWith('/conversations/7/messages')) data = {
      conversation_id: 7, pagination,
      messages: [
        { message_id: 2, sender_id: 2, sender_name: 'Trần Tuấn Anh', content: 'Cùng ôn tập Công nghệ Web nhé!', created_at: '2026-11-03T08:00:00Z' },
        { message_id: 1, sender_id: 1, sender_name: 'Nguyễn Minh Anh', content: 'Mình vừa chia sẻ tài liệu trên bảng tin.', created_at: '2026-11-03T07:55:00Z' },
      ],
    }
    await route.fulfill({ json: { code: 200, data } })
  })

  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/friends')
    await expect(page.getByRole('heading', { name: 'Bạn bè & Kết nối', level: 1 })).toBeVisible()
    await expect(page.getByText('4 bạn chung')).toBeVisible()
    await expect(page.getByRole('tab', { name: /Bạn bè/, selected: true })).toBeVisible()
    await page.screenshot({ path: test.info().outputPath(`friends-${width}.png`), fullPage: true })
    await page.getByRole('tab', { name: /Lời mời nhận/ }).click()
    await expect(page.getByText('Vũ Thị Hạnh')).toBeVisible()
    await page.getByRole('tab', { name: /^Bạn bè/ }).click()
    await page.getByRole('button', { name: 'Nhắn tin' }).click()
    await expect(page).toHaveURL(/messages\/7/)
    await expect(page.getByText('Cùng ôn tập Công nghệ Web nhé!', { exact: true }).last()).toBeVisible()
    expect(targets.splice(0)).toEqual([2])
    const composer = page.getByRole('textbox', { name: 'Nhập tin nhắn…' })
    await expect(composer).toBeVisible()
    const box = await composer.boundingBox()
    expect(box.y + box.height).toBeLessThanOrEqual(900)
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.screenshot({ path: test.info().outputPath(`chat-${width}.png`), fullPage: true })

    await page.goto('/messages?conversation=7')
    await expect(page.getByRole('textbox', { name: 'Nhập tin nhắn…' })).toBeVisible()
    if (width < 768) {
      await page.getByRole('button', { name: 'Danh sách đoạn chat', exact: true }).click()
      await expect(page.getByRole('heading', { name: 'Đoạn chat', level: 1 })).toBeVisible()
    }
  }
})

test('Chat image triggers hug portrait and landscape images without empty space or overflow', async ({
  page,
}) => {
  await page.addInitScript(() => {
    sessionStorage.setItem(
      'sqb-auth-storage',
      JSON.stringify({
        state: {
          user: { user_id: 1, fullName: 'Nguyễn Minh Anh', roles: ['STUDENT'], role: 'STUDENT' },
          token: 'layout-test',
          isAuthenticated: true,
        },
        version: 0,
      })
    )
    localStorage.setItem('gym-locale', 'vi')
    localStorage.setItem('mantine-color-scheme-value', 'dark')
  })

  await page.routeWebSocket('**/ws/**', (socket) => socket.close())

  await page.route('https://mock-media.local/**', async (route) => {
    const isPortrait = route.request().url().includes('portrait')
    const [w, h, fill] = isPortrait ? [720, 1280, '#228be6'] : [1600, 900, '#40c057']
    await route.fulfill({
      status: 200,
      contentType: 'image/svg+xml',
      body: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="${fill}"/></svg>`,
    })
  })

  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname
    const pagination = { has_next: false }
    let data = { items: [], pagination }
    if (path.includes('/presence')) {
      data = []
    } else if (path.endsWith('/users/me')) {
      data = { user_id: 1, full_name: 'Nguyễn Minh Anh', role: 'STUDENT' }
    } else if (path.endsWith('/conversations')) {
      data = {
        items: [
          {
            conversation_id: 7,
            type: 'DIRECT',
            display_name: 'Trần Tuấn Anh',
            last_message: { message_id: 103, content: 'đã gửi một ảnh' },
          },
        ],
        pagination,
      }
    } else if (path.endsWith('/conversations/7/messages')) {
      data = {
        conversation_id: 7,
        pagination,
        messages: [
          {
            message_id: 103,
            sender_id: 1,
            sender_name: 'Nguyễn Minh Anh',
            content: 'đã gửi một ảnh',
            media_urls: ['https://mock-media.local/landscape-reply.svg'],
            reply_to_message: {
              message_id: 101,
              sender_name: 'Trần Tuấn Anh',
              content_preview:
                'Đây là nội dung tin nhắn được trích dẫn rất dài để kiểm tra giới hạn chiều rộng và chống tràn màn hình trên mobile',
            },
            created_at: '2026-11-03T08:02:00Z',
          },
          {
            message_id: 102,
            sender_id: 1,
            sender_name: 'Nguyễn Minh Anh',
            content: 'đã gửi một ảnh',
            media_urls: ['https://mock-media.local/landscape.svg'],
            created_at: '2026-11-03T08:01:00Z',
          },
          {
            message_id: 101,
            sender_id: 1,
            sender_name: 'Nguyễn Minh Anh',
            content: 'đã gửi một ảnh',
            media_urls: ['https://mock-media.local/portrait.svg'],
            created_at: '2026-11-03T08:00:00Z',
          },
        ],
      }
    }
    await route.fulfill({ json: { code: 200, data } })
  })

  await page.goto('/messages/7')

  const viewport = page.viewportSize()
  for (const id of [101, 102, 103]) {
    const row = page.locator(`[data-message-id="${id}"]`)
    const trigger = row.getByRole('button', { name: 'Xem ảnh' })
    const img = trigger.locator('img')
    await expect(img).toBeVisible()
    await expect
      .poll(() => img.evaluate((el) => el.complete && el.naturalWidth > 0))
      .toBe(true)

    const triggerBox = await trigger.boundingBox()
    const imgBox = await img.boundingBox()
    expect(Math.abs(triggerBox.width - imgBox.width)).toBeLessThanOrEqual(4)
    expect(Math.abs(triggerBox.height - imgBox.height)).toBeLessThanOrEqual(4)
    expect(triggerBox.width).toBeLessThanOrEqual(402)
    expect(triggerBox.x).toBeGreaterThanOrEqual(0)
    expect(triggerBox.x + triggerBox.width).toBeLessThanOrEqual(viewport.width)

    // Verify hover actions stay snug next to the media stack (no bloated bubble wrapper)
    const replyAction = row.getByRole('button', { name: 'Trả lời' })
    const recallAction = row.getByRole('button', { name: 'Thu hồi tin nhắn' })
    const actionsRight = Math.max(
      (await replyAction.boundingBox()).x + (await replyAction.boundingBox()).width,
      (await recallAction.boundingBox()).x + (await recallAction.boundingBox()).width
    )
    expect(triggerBox.x - actionsRight).toBeLessThanOrEqual(16)
  }

  // Landscape image utilizes the 400px desktop width cap
  if (viewport.width >= 1024) {
    const landscapeImgBox = await page
      .locator('[data-message-id="102"]')
      .getByRole('button', { name: 'Xem ảnh' })
      .locator('img')
      .boundingBox()
    expect(landscapeImgBox.width).toBeGreaterThanOrEqual(380)
    expect(landscapeImgBox.width).toBeLessThanOrEqual(400)
  }

  // Long reply quote in media stack must stay within 400px and inside viewport
  const replyQuote = page
    .locator('[data-message-id="103"] button')
    .filter({ hasText: 'Trần Tuấn Anh' })
  const replyBox = await replyQuote.boundingBox()
  expect(replyBox.width).toBeLessThanOrEqual(402)
  expect(replyBox.x).toBeGreaterThanOrEqual(0)
  expect(replyBox.x + replyBox.width).toBeLessThanOrEqual(viewport.width)

  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    .toBe(true)
})
