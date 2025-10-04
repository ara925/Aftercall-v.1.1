import { test, expect } from '@playwright/test'

test.describe('Authentication Flow', () => {
  test('should allow user to sign up', async ({ page }) => {
    // Listen to console logs
    page.on('console', msg => console.log('BROWSER:', msg.text()))
    
    // Listen to network requests
    page.on('request', request => {
      if (request.url().includes('auth') || request.url().includes('signup') || request.url().includes('supabase')) {
        console.log('REQUEST:', request.method(), request.url());
      }
    });

    page.on('response', response => {
      if (response.url().includes('auth') || response.url().includes('signup') || response.url().includes('supabase')) {
        console.log('RESPONSE:', response.status(), response.url());
      }
    });
    
    await page.goto('/signup')

    // Fill out signup form
    await page.fill('input[name="email"]', 'armin@tlgmarketing.com')
    await page.fill('input[name="password"]', 'fullmoon5')
    await page.fill('input[name="confirmPassword"]', 'fullmoon5')
    await page.fill('input[name="firstName"]', 'Armin')
    await page.fill('input[name="lastName"]', 'Test')
    // Organization field removed from signup form

    // Submit form
    await page.click('button[type="submit"]')

    // Wait a bit for the submission to process
    await page.waitForTimeout(3000)

    // Check if we're on verification step (step 2) or redirected
    const currentUrl = page.url()
    console.log('Current URL after submission:', currentUrl)
    
    // Check if we're on step 2 (verification) or redirected to login/dashboard
    const isOnVerificationStep = await page.locator('text=Account Created Successfully!').isVisible().catch(() => false)
    const isRedirected = currentUrl.includes('/login') || currentUrl.includes('/dashboard') || currentUrl.includes('/onboarding')
    
    // Debug: Check what step we're on and what text is visible
    const stepText = await page.locator('h3').allTextContents()
    const allText = await page.textContent('body')
    console.log('Step text:', stepText)
    console.log('All visible text contains "Account Created":', allText?.includes('Account Created'))
    console.log('Is on verification step:', isOnVerificationStep)
    console.log('Is redirected:', isRedirected)
    
    // Should either be on verification step or redirected
    expect(isOnVerificationStep || isRedirected).toBeTruthy()
  })

  test('should allow user to sign in', async ({ page }) => {
    await page.goto('/login')

    // Fill out login form
    await page.fill('input[name="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'password123')

    // Submit form
    await page.click('button[type="submit"]')

    // Should redirect to dashboard
    await expect(page).toHaveURL('/dashboard')
  })

  test('should show error for invalid credentials', async ({ page }) => {
    await page.goto('/login')

    // Fill out login form with wrong credentials
    await page.fill('input[name="email"]', 'wrong@example.com')
    await page.fill('input[name="password"]', 'wrongpassword')

    // Submit form
    await page.click('button[type="submit"]')

    // Should show error message
    await expect(page.locator('text=Invalid credentials')).toBeVisible()
  })

  test('should allow password reset', async ({ page }) => {
    await page.goto('/forgot-password')

    // Fill out email
    await page.fill('input[name="email"]', 'test@example.com')

    // Submit form
    await page.click('button[type="submit"]')

    // Should show success message
    await expect(page.locator('text=Password reset email sent')).toBeVisible()
  })

  test('should protect authenticated routes', async ({ page }) => {
    // Try to access protected route without authentication
    await page.goto('/dashboard')

    // Should redirect to login
    await expect(page).toHaveURL('/login')
  })

  test('should allow user to sign out', async ({ page }) => {
    // First sign in
    await page.goto('/login')
    await page.fill('input[name="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'password123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL('/dashboard')

    // Find and click sign out button
    await page.click('button[title="Sign out"]')

    // Should redirect to login
    await expect(page).toHaveURL('/login')
  })
})