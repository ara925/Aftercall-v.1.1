// Simple debug script to test signup
import { test, expect } from '@playwright/test';

test('debug signup', async ({ page }) => {
  // Listen to all console messages
  page.on('console', msg => {
    console.log(`BROWSER [${msg.type()}]:`, msg.text());
  });

  // Listen to page errors
  page.on('pageerror', error => {
    console.log('PAGE ERROR:', error.message);
  });

  // Listen to network requests
  page.on('request', request => {
    if (request.url().includes('auth') || request.url().includes('signup')) {
      console.log('REQUEST:', request.method(), request.url());
    }
  });

  page.on('response', response => {
    if (response.url().includes('auth') || response.url().includes('signup')) {
      console.log('RESPONSE:', response.status(), response.url());
    }
  });

  await page.goto('/signup');
  
  // Fill form
  await page.fill('input[name="email"]', 'test@example.com');
  await page.fill('input[name="password"]', 'password123');
  await page.fill('input[name="confirmPassword"]', 'password123');
  await page.fill('input[name="firstName"]', 'Test');
  await page.fill('input[name="lastName"]', 'User');
  // Organization field removed from signup form

  // Submit
  await page.click('button[type="submit"]');
  
  // Wait and see what happens
  await page.waitForTimeout(5000);
  
  console.log('Final URL:', page.url());
});