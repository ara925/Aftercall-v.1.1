import { test, expect } from '@playwright/test'

test.describe('Task Management', () => {
  test.beforeEach(async ({ page }) => {
    // Sign in first
    await page.goto('/login')
    await page.fill('input[name="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'password123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL('/dashboard')
  })

  test('should create a new task', async ({ page }) => {
    await page.goto('/tasks/new')

    // Fill out task form
    await page.fill('input[name="title"]', 'Test Task')
    await page.fill('textarea[name="description"]', 'This is a test task')
    await page.selectOption('select[name="priority"]', 'high')
    await page.fill('input[name="due_date"]', '2024-12-31')

    // Submit form
    await page.click('button[type="submit"]')

    // Should redirect to task detail or task list
    await expect(page).toHaveURL(/\/tasks/)
    await expect(page.locator('text=Test Task')).toBeVisible()
  })

  test('should display task list', async ({ page }) => {
    await page.goto('/tasks')

    // Should show task list
    await expect(page.locator('text=Tasks')).toBeVisible()

    // Should have filters
    await expect(page.locator('text=All Tasks')).toBeVisible()
    await expect(page.locator('text=Todo')).toBeVisible()
    await expect(page.locator('text=In Progress')).toBeVisible()
    await expect(page.locator('text=Completed')).toBeVisible()
  })

  test('should filter tasks by status', async ({ page }) => {
    await page.goto('/tasks')

    // Click on status filter
    await page.click('text=Todo')

    // Should filter tasks
    await expect(page.locator('text=Todo Tasks')).toBeVisible()
  })

  test('should view task details', async ({ page }) => {
    await page.goto('/tasks')

    // Click on a task
    await page.click('text=Test Task')

    // Should show task details
    await expect(page.locator('text=Test Task')).toBeVisible()
    await expect(page.locator('text=This is a test task')).toBeVisible()
  })

  test('should update task status', async ({ page }) => {
    await page.goto('/tasks')

    // Click on a task
    await page.click('text=Test Task')

    // Change status
    await page.selectOption('select[name="status"]', 'in_progress')

    // Should update status
    await expect(page.locator('text=In Progress')).toBeVisible()
  })

  test('should add comment to task', async ({ page }) => {
    await page.goto('/tasks')

    // Click on a task
    await page.click('text=Test Task')

    // Add comment
    await page.fill('textarea[name="comment"]', 'This is a test comment')
    await page.click('button[type="submit"]')

    // Should show comment
    await expect(page.locator('text=This is a test comment')).toBeVisible()
  })

  test('should assign task to user', async ({ page }) => {
    await page.goto('/tasks')

    // Click on a task
    await page.click('text=Test Task')

    // Assign to user
    await page.selectOption('select[name="assigned_to"]', 'user-2')

    // Should show assignee
    await expect(page.locator('text=Assigned to')).toBeVisible()
  })

  test('should delete task', async ({ page }) => {
    await page.goto('/tasks')

    // Click on a task
    await page.click('text=Test Task')

    // Click delete button
    await page.click('button[title="Delete task"]')

    // Confirm deletion
    await page.click('button[title="Confirm delete"]')

    // Should redirect to task list
    await expect(page).toHaveURL('/tasks')
    await expect(page.locator('text=Test Task')).not.toBeVisible()
  })
})