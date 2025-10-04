import { test } from '@playwright/test'
import { sweepButtons } from './utils/sweep'

// Breadth-first crawl starting at '/'
// Collect internal links and sweep buttons on each visited route.

test('crawl and sweep buttons across routes', async ({ page }) => {
  const startPaths = ['/']
  const visited = new Set<string>()
  const queue: string[] = [...startPaths]
  const maxDepth = 2

  function isInternal(href: string | null) {
    return !!href && href.startsWith('/') && !href.startsWith('//')
  }

  while (queue.length) {
    const current = queue.shift()!
    if (visited.has(current)) continue
    visited.add(current)

    await page.goto(current)
    await page.waitForLoadState('domcontentloaded')

    // Sweep buttons on this route
    await sweepButtons(page)

    // Discover more routes
    const links = await page.$$eval('a[href^="/"], a[href^="http"]', as => as.map(a => (a as HTMLAnchorElement).getAttribute('href')))
    for (const href of links) {
      if (!href) continue
      if (!isInternal(href)) continue
      // Normalize to path only (remove query/hash)
      const path = href.split('#')[0].split('?')[0]
      if (!visited.has(path)) {
        // Limit depth by slash count
        const depth = (path.match(/\//g) || []).length
        if (depth <= maxDepth + 1) queue.push(path)
      }
    }
  }
})
