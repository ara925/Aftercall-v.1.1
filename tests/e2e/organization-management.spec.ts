import { test, expect } from '@playwright/test'

test.describe('Organization Management', () => {
  test.beforeEach(async ({ page }) => {
    // Sign in first
    await page.goto('/login')
    await page.fill('input[name="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'password123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL('/dashboard')
  })

  test('should display organization page', async ({ page }) => {
    await page.goto('/organization')

    // Should show organization info
    await expect(page.locator('text=Organization')).toBeVisible()
    await expect(page.locator('text=Test Organization')).toBeVisible()
  })

  test('should update organization settings', async ({ page }) => {
    await page.goto('/organization/settings')

    // Update organization name
    await page.fill('input[name="name"]', 'Updated Organization Name')
    await page.fill('textarea[name="description"]', 'Updated description')

    // Submit form
    await page.click('button[type="submit"]')

    // Should show success message
    await expect(page.locator('text=Organization updated successfully')).toBeVisible()
  })

  test('should invite new member', async ({ page }) => {
    await page.goto('/organization/invite')

    // Fill out invitation form
    await page.fill('input[name="email"]', 'newmember@example.com')
    await page.selectOption('select[name="role_id"]', 'member')
    await page.selectOption('select[name="department_id"]', 'engineering')

    // Submit form
    await page.click('button[type="submit"]')

    // Should show success message
    await expect(page.locator('text=Invitation sent successfully')).toBeVisible()
  })

  test('should display members list', async ({ page }) => {
    await page.goto('/organization')

    // Should show members section
    await expect(page.locator('text=Members')).toBeVisible()
    await expect(page.locator('text=test@example.com')).toBeVisible()
  })

  test('should update member role', async ({ page }) => {
    await page.goto('/organization')

    // Find member and update role
    await page.click('button[title="Edit member"]')
    await page.selectOption('select[name="role_id"]', 'admin')
    await page.click('button[type="submit"]')

    // Should show updated role
    await expect(page.locator('text=Admin')).toBeVisible()
  })

  test('should remove member', async ({ page }) => {
    await page.goto('/organization')

    // Find member and remove
    await page.click('button[title="Remove member"]')
    await page.click('button[title="Confirm remove"]')

    // Should show success message
    await expect(page.locator('text=Member removed successfully')).toBeVisible()
  })

  test('should create department', async ({ page }) => {
    await page.goto('/organization')

    // Click add department
    await page.click('button[title="Add department"]')

    // Fill out form
    await page.fill('input[name="name"]', 'New Department')
    await page.fill('textarea[name="description"]', 'Department description')

    // Submit
    await page.click('button[type="submit"]')

    // Should show new department
    await expect(page.locator('text=New Department')).toBeVisible()
  })

  test('should update department', async ({ page }) => {
    await page.goto('/organization')

    // Click edit department
    await page.click('button[title="Edit department"]')

    // Update name
    await page.fill('input[name="name"]', 'Updated Department')

    // Submit
    await page.click('button[type="submit"]')

    // Should show updated department
    await expect(page.locator('text=Updated Department')).toBeVisible()
  })

  test('should delete department', async ({ page }) => {
    await page.goto('/organization')

    // Click delete department
    await page.click('button[title="Delete department"]')
    await page.click('button[title="Confirm delete"]')

    // Should show success message
    await expect(page.locator('text=Department deleted successfully')).toBeVisible()
  })

  test('should create role', async ({ page }) => {
    await page.goto('/organization')

    // Click add role
    await page.click('button[title="Add role"]')

    // Fill out form
    await page.fill('input[name="name"]', 'New Role')
    await page.fill('textarea[name="description"]', 'Role description')
    await page.check('input[name="permissions"][value="manage_users"]')

    // Submit
    await page.click('button[type="submit"]')

    // Should show new role
    await expect(page.locator('text=New Role')).toBeVisible()
  })

  test('should update role permissions', async ({ page }) => {
    await page.goto('/organization')

    // Click edit role
    await page.click('button[title="Edit role"]')

    // Update permissions
    await page.check('input[name="permissions"][value="view_reports"]')

    // Submit
    await page.click('button[type="submit"]')

    // Should show updated permissions
    await expect(page.locator('text=view_reports')).toBeVisible()
  })
})