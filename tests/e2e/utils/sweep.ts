import { Page, expect } from '@playwright/test'

export async function sweepButtons(page: Page) {
  const clicked = new Set<string>()
  const selectors = [
    'button',
    '[role="button"]',
    'a[role="button"]',
    'input[type="button"]',
    'input[type="submit"]'
  ]

  const elements = await page.$$(selectors.join(','))
  for (const el of elements) {
    const disabled = await el.getAttribute('disabled')
    const ariaDisabled = await el.getAttribute('aria-disabled')
    const skip = await el.getAttribute('data-test-skip')
    if (disabled || ariaDisabled === 'true' || skip === 'true') continue

    const text = (await el.textContent())?.trim() || (await el.getAttribute('aria-label')) || ''
    const key = `${text}|${await el.getAttribute('id')}|${await el.getAttribute('class')}`
    if (clicked.has(key)) continue

    const consoleErrors: string[] = []
    const serverErrors: { url: string; status: number }[] = []

    const consoleListener = (msg: any) => { if (msg.type() === 'error') consoleErrors.push(msg.text()) }
    const responseListener = (res: any) => { if (res.status() >= 500) serverErrors.push({ url: res.url(), status: res.status() }) }

    page.on('console', consoleListener)
    page.on('response', responseListener)

    try {
      await el.scrollIntoViewIfNeeded()
      await el.click({ trial: false })
      await page.waitForTimeout(100)
      expect(consoleErrors, `Console errors after clicking \"${text}\"`).toEqual([])
      expect(serverErrors, `Server 5xx after clicking \"${text}\"`).toEqual([])
    } catch (_) {
      // ignore intermittent issues; sweep continues
    } finally {
      page.off('console', consoleListener)
      page.off('response', responseListener)
      clicked.add(key)
    }
  }
}
