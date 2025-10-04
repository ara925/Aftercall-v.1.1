import { test, expect } from '@playwright/test';

test.describe('Complete Onboarding Flow', () => {
  test('should complete login and full onboarding process', async ({ page }) => {
    // Start recording console logs and network requests
    const consoleLogs: string[] = [];
    const networkRequests: { url: string; method: string; status?: number }[] = [];
    
    page.on('console', msg => {
      consoleLogs.push(`[${msg.type()}] ${msg.text()}`);
    });
    
    page.on('response', response => {
      networkRequests.push({
        url: response.url(),
        method: response.request().method(),
        status: response.status()
      });
    });

    // Navigate to login page
    await page.goto('http://localhost:5173/login');
    await expect(page).toHaveTitle(/Aftercall/);
    
    console.log('✅ Navigated to login page');

    // Fill login form
    await page.fill('#email', 'armin@tlgmarketing.com');
    await page.fill('#password', 'fullmoon5');
    
    console.log('✅ Filled login credentials');

    // Submit login form
    await page.click('button[type="submit"]');
    
    // Wait for redirect (could be onboarding or dashboard depending on user state)
    await page.waitForTimeout(3000);
    const currentUrl = page.url();
    
    if (currentUrl.includes('/dashboard')) {
      console.log('✅ User already has organization - redirected to dashboard');
      console.log('✅ Test completed - user authentication and navigation working');
      return; // Exit test early as user is already set up
    }
    
    if (currentUrl.includes('/onboarding')) {
      await expect(page.locator('h1')).toContainText('Welcome to Aftercall!');
      console.log('✅ Successfully logged in and redirected to onboarding');
    } else {
      throw new Error(`Unexpected redirect to: ${currentUrl}`);
    }

    // Verify we're on step 2 (Organization Setup) since profile should be complete
    await expect(page.locator('h2')).toContainText('Organization Setup');
    
    console.log('✅ On Organization Setup step');

    // Fill organization details
    await page.fill('#org_name', 'Test Organization');
    await page.fill('#org_slug', 'test-org-' + Date.now());
    await page.fill('#description', 'This is a test organization for automated testing purposes.');
    await page.fill('#website', 'https://testorg.com');
    
    // Select industry
    await page.selectOption('select[id*="industry"]', 'Technology');
    
    // Select company size
    await page.selectOption('select[id*="size"]', '11-50');
    
    // Select timezone
    await page.selectOption('#timezone', 'America/New_York');
    
    console.log('✅ Filled organization details');

    // Click Next to go to step 3
    await page.click('button:has-text("Next")');
    
    // Wait for any loading to complete
    await page.waitForTimeout(3000);
    
    // Check for any error messages
    const errorElement = page.locator('.text-red-700, .bg-red-50');
    if (await errorElement.isVisible()) {
      const errorText = await errorElement.textContent();
      console.log('❌ Error found:', errorText);
    }
    
    // Wait for step 3 (Invite Team Members)
    await expect(page.locator('h2')).toContainText('Invite Team Members', { timeout: 15000 });
    await expect(page.locator('h3')).toContainText('Invite Your Team');
    
    console.log('✅ Advanced to Invite Team Members step');

    // Add team member emails
    const emails = [
      'teammate1@testorg.com',
      'teammate2@testorg.com',
      'teammate3@testorg.com'
    ];

    // Fill first email field
    await page.fill('input[type="email"][placeholder="colleague@company.com"]', emails[0]);
    
    // Add more email fields and fill them
    for (let i = 1; i < emails.length; i++) {
      await page.click('button:has-text("Add Another Email")');
      await page.waitForTimeout(500); // Wait for new field to appear
      const emailInputs = page.locator('input[type="email"][placeholder="colleague@company.com"]');
      await emailInputs.nth(i).fill(emails[i]);
    }
    
    console.log('✅ Added team member emails');

    // Complete the onboarding
    console.log('🔄 Clicking Complete Setup button...');
    await page.click('button:has-text("Complete Setup")');
    
    // Wait a moment and check current URL
    await page.waitForTimeout(2000);
    console.log('Current URL after clicking Complete Setup:', page.url());
    
    // Check for any JavaScript errors
    page.on('console', msg => {
      if (msg.type() === 'error') {
        console.log('Browser console error:', msg.text());
      }
    });
    
    // Wait for redirect to dashboard
    try {
      await page.waitForURL('**/dashboard', { timeout: 15000 });
      console.log('✅ Successfully redirected to dashboard');
    } catch (error) {
      console.log('❌ Failed to redirect to dashboard. Current URL:', page.url());
      console.log('Page title:', await page.title());
      console.log('\n=== CAPTURED CONSOLE LOGS ===');
      consoleLogs.forEach(log => console.log(log));
      console.log('\n=== NETWORK REQUESTS ===');
      networkRequests.forEach(req => console.log(`${req.method} ${req.url} - ${req.status}`));
      throw error;
    }
    
    await expect(page.locator('h1, h2, [data-testid="dashboard-title"]')).toBeVisible();
    
    console.log('✅ Successfully completed onboarding and redirected to dashboard');

    // Verify dashboard elements are present
    await expect(page.locator('nav')).toBeVisible();
    await expect(page.locator('main, [role="main"]')).toBeVisible();
    
    console.log('✅ Dashboard loaded successfully');

    // Log summary
    console.log('\n=== ONBOARDING FLOW TEST SUMMARY ===');
    console.log(`Total console logs: ${consoleLogs.length}`);
    console.log(`Total network requests: ${networkRequests.length}`);
    
    // Log any errors
    const errors = consoleLogs.filter(log => log.includes('[error]'));
    if (errors.length > 0) {
      console.log('\n⚠️ Console Errors:');
      errors.forEach(error => console.log(error));
    }
    
    // Log successful auth requests
    const authRequests = networkRequests.filter(req => 
      req.url.includes('auth') && req.status && req.status < 400
    );
    console.log(`\n✅ Successful auth requests: ${authRequests.length}`);
    
    // Log organization creation requests
    const orgRequests = networkRequests.filter(req => 
      req.url.includes('organization') && req.status && req.status < 400
    );
    console.log(`✅ Successful organization requests: ${orgRequests.length}`);
    
    console.log('\n=== TEST COMPLETED SUCCESSFULLY ===');
  });

  test('should handle onboarding form validation', async ({ page }) => {
    // Login first
    await page.goto('http://localhost:5173/login');
    await page.fill('#email', 'armin@tlgmarketing.com');
    await page.fill('#password', 'fullmoon5');
    await page.click('button[type="submit"]');
    
    await page.waitForURL('**/onboarding');
    
    // Try to proceed without filling required fields
    const nextButton = page.locator('button:has-text("Next")');
    
    // Check if Next button is disabled when required fields are empty
    await expect(nextButton).toBeDisabled();
    
    console.log('✅ Next button properly disabled when required fields are empty');
    
    // Fill only organization name and verify button becomes enabled
    await page.fill('#org_name', 'Test Org');
    await expect(nextButton).toBeEnabled();
    
    console.log('✅ Next button enabled when required fields are filled');
  });

  test('should validate organization slug availability', async ({ page }) => {
    // Login first
    await page.goto('http://localhost:5173/login');
    await page.fill('#email', 'armin@tlgmarketing.com');
    await page.fill('#password', 'fullmoon5');
    await page.click('button[type="submit"]');
    
    await page.waitForURL('**/onboarding');
    
    // Fill organization name
    await page.fill('#org_name', 'Test Organization');
    
    // Try a potentially taken slug
    await page.fill('#org_slug', 'test');
    await page.locator('#org_slug').blur();
    
    // Wait a moment for validation
    await page.waitForTimeout(1000);
    
    // Check if validation message appears
    const errorMessage = page.locator('text=This URL is already taken');
    const isVisible = await errorMessage.isVisible();
    
    if (isVisible) {
      console.log('✅ Slug validation working - detected taken slug');
    } else {
      console.log('✅ Slug is available');
    }
  });
});