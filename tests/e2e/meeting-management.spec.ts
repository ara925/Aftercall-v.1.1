import { test, expect } from '@playwright/test'

test.describe('Meeting Management', () => {
  test.beforeEach(async ({ page }) => {
    // Sign in first
    await page.goto('/login')
    await page.fill('input[name="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'password123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL('/dashboard')
  })

  test('should create a new meeting', async ({ page }) => {
    await page.goto('/meetings/new')

    // Fill out meeting form
    await page.fill('input[name="title"]', 'Test Meeting')
    await page.fill('textarea[name="description"]', 'This is a test meeting')
    await page.fill('input[name="scheduled_at"]', '2024-12-31T10:00')
    await page.fill('input[name="duration_minutes"]', '60')
    await page.selectOption('select[name="meeting_type"]', 'internal')
    await page.check('input[name="is_public"]')

    // Submit form
    await page.click('button[type="submit"]')

    // Should redirect to meeting detail or meeting list
    await expect(page).toHaveURL(/\/meetings/)
    await expect(page.locator('text=Test Meeting')).toBeVisible()
  })

  test('should display meeting list', async ({ page }) => {
    await page.goto('/meetings')

    // Should show meeting list
    await expect(page.locator('text=Meetings')).toBeVisible()

    // Should have filters
    await expect(page.locator('text=All Meetings')).toBeVisible()
    await expect(page.locator('text=Scheduled')).toBeVisible()
    await expect(page.locator('text=In Progress')).toBeVisible()
    await expect(page.locator('text=Completed')).toBeVisible()
  })

  test('should filter meetings by status', async ({ page }) => {
    await page.goto('/meetings')

    // Click on status filter
    await page.click('text=Scheduled')

    // Should filter meetings
    await expect(page.locator('text=Scheduled Meetings')).toBeVisible()
  })

  test('should view meeting details', async ({ page }) => {
    await page.goto('/meetings')

    // Click on a meeting
    await page.click('text=Test Meeting')

    // Should show meeting details
    await expect(page.locator('text=Test Meeting')).toBeVisible()
    await expect(page.locator('text=This is a test meeting')).toBeVisible()
  })

  test('should join meeting', async ({ page }) => {
    await page.goto('/meetings')

    // Click on a meeting
    await page.click('text=Test Meeting')

    // Click join button
    await page.click('button[title="Join meeting"]')

    // Should show meeting interface
    await expect(page.locator('text=Meeting in progress')).toBeVisible()
  })

  test('should add participant to meeting', async ({ page }) => {
    await page.goto('/meetings')

    // Click on a meeting
    await page.click('text=Test Meeting')

    // Add participant
    await page.click('button[title="Add participant"]')
    await page.fill('input[name="email"]', 'participant@example.com')
    await page.click('button[type="submit"]')

    // Should show participant
    await expect(page.locator('text=participant@example.com')).toBeVisible()
  })

  test('should update meeting notes', async ({ page }) => {
    await page.goto('/meetings')

    // Click on a meeting
    await page.click('text=Test Meeting')

    // Add notes
    await page.fill('textarea[name="notes"]', 'Meeting notes here')
    await page.click('button[title="Save notes"]')

    // Should show notes
    await expect(page.locator('text=Meeting notes here')).toBeVisible()
  })

  test('should end meeting', async ({ page }) => {
    await page.goto('/meetings')

    // Click on a meeting
    await page.click('text=Test Meeting')

    // Click end meeting button
    await page.click('button[title="End meeting"]')

    // Confirm
    await page.click('button[title="Confirm end meeting"]')

    // Should show completed status
    await expect(page.locator('text=Meeting completed')).toBeVisible()
  })

  test('should delete meeting', async ({ page }) => {
    await page.goto('/meetings')

    // Click on a meeting
    await page.click('text=Test Meeting')

    // Click delete button
    await page.click('button[title="Delete meeting"]')

    // Confirm deletion
    await page.click('button[title="Confirm delete"]')

    // Should redirect to meeting list
    await expect(page).toHaveURL('/meetings')
    await expect(page.locator('text=Test Meeting')).not.toBeVisible()
  })
})