const puppeteer = require('puppeteer');

async function testLoginFlow() {
  console.log('=== LOGIN FLOW TEST ===');
  console.log('Testing login with credentials: armin@tlgmarketing.com / fullmoon5');
  
  const browser = await puppeteer.launch({
    headless: false,
    defaultViewport: null,
    args: ['--start-maximized']
  });
  
  const page = await browser.newPage();
  
  // Enable detailed console logging
  page.on('console', msg => {
    const type = msg.type();
    const text = msg.text();
    console.log(`BROWSER CONSOLE [${type.toUpperCase()}]:`, text);
  });
  
  // Monitor all network requests
  page.on('request', request => {
    const url = request.url();
    if (url.includes('supabase') || url.includes('auth') || url.includes('login') || url.includes('signin')) {
      console.log('NETWORK REQUEST:', request.method(), url);
      
      // Log request headers for auth requests
      if (url.includes('auth')) {
        const headers = request.headers();
        console.log('REQUEST HEADERS:', JSON.stringify(headers, null, 2));
      }
    }
  });
  
  page.on('response', response => {
    const url = response.url();
    if (url.includes('supabase') || url.includes('auth') || url.includes('login') || url.includes('signin')) {
      console.log('NETWORK RESPONSE:', response.status(), response.statusText(), url);
      
      // Log response details for failed requests
      if (response.status() >= 400) {
        console.log('ERROR RESPONSE STATUS:', response.status());
        response.text().then(body => {
          console.log('ERROR RESPONSE BODY:', body);
        }).catch(() => {});
      }
    }
  });
  
  // Monitor page errors
  page.on('pageerror', error => {
    console.log('PAGE ERROR:', error.message);
  });
  
  page.on('requestfailed', request => {
    console.log('REQUEST FAILED:', request.url(), request.failure().errorText);
  });
  
  try {
    console.log('\n1. Navigating to login page...');
    await page.goto('http://localhost:5174/login', { 
      waitUntil: 'networkidle2',
      timeout: 30000 
    });
    
    console.log('Page loaded. Current URL:', page.url());
    console.log('Page title:', await page.title());
    
    // Wait for page to fully load
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    console.log('\n2. Looking for login form elements...');
    
    // Check for email input
    const emailInput = await page.$('#email, input[type="email"], input[name="email"]');
    if (emailInput) {
      console.log('✓ Email input found');
    } else {
      console.log('❌ Email input NOT found');
      // Try to find any input fields
      const allInputs = await page.$$('input');
      console.log(`Found ${allInputs.length} input fields total`);
      for (let i = 0; i < allInputs.length; i++) {
        const input = allInputs[i];
        const type = await input.evaluate(el => el.type);
        const name = await input.evaluate(el => el.name);
        const id = await input.evaluate(el => el.id);
        const placeholder = await input.evaluate(el => el.placeholder);
        console.log(`Input ${i + 1}: type=${type}, name=${name}, id=${id}, placeholder=${placeholder}`);
      }
    }
    
    // Check for password input
    const passwordInput = await page.$('#password, input[type="password"], input[name="password"]');
    if (passwordInput) {
      console.log('✓ Password input found');
    } else {
      console.log('❌ Password input NOT found');
    }
    
    // Check for submit button
    let submitButton = await page.$('button[type="submit"], .btn-primary');
    
    // If not found, search for buttons by text content
    if (!submitButton) {
      const buttons = await page.$$('button');
      for (const button of buttons) {
        const text = await button.evaluate(el => el.textContent?.trim().toLowerCase());
        if (text.includes('sign in') || text.includes('login') || text.includes('submit')) {
          submitButton = button;
          break;
        }
      }
    }
    
    if (submitButton) {
      console.log('✓ Submit button found');
    } else {
      console.log('❌ Submit button NOT found');
      // Try to find any buttons
      const allButtons = await page.$$('button');
      console.log(`Found ${allButtons.length} buttons total`);
      for (let i = 0; i < allButtons.length; i++) {
        const button = allButtons[i];
        const text = await button.evaluate(el => el.textContent?.trim());
        const type = await button.evaluate(el => el.type);
        const className = await button.evaluate(el => el.className);
        console.log(`Button ${i + 1}: text="${text}", type=${type}, class=${className}`);
      }
    }
    
    if (!emailInput || !passwordInput) {
      console.log('\n❌ CRITICAL: Cannot find login form elements');
      console.log('Current page HTML structure:');
      const bodyHTML = await page.evaluate(() => document.body.innerHTML);
      console.log(bodyHTML.substring(0, 2000) + '...');
      
      console.log('\nKeeping browser open for manual inspection...');
      await new Promise(resolve => setTimeout(resolve, 30000));
      return;
    }
    
    console.log('\n3. Filling login form...');
    
    // Clear and fill email
    await emailInput.click({ clickCount: 3 });
    await emailInput.type('armin@tlgmarketing.com');
    console.log('✓ Email filled');
    
    // Clear and fill password
    await passwordInput.click({ clickCount: 3 });
    await passwordInput.type('fullmoon5');
    console.log('✓ Password filled');
    
    // Wait a moment
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    console.log('\n4. Submitting login form...');
    
    // Try to submit the form
    if (submitButton) {
      await submitButton.click();
      console.log('✓ Submit button clicked');
    } else {
      // Try pressing Enter on password field
      await passwordInput.press('Enter');
      console.log('✓ Enter pressed on password field');
    }
    
    console.log('\n5. Waiting for login response...');
    
    // Wait for potential navigation or auth state change
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    const currentUrl = page.url();
    console.log('Current URL after login attempt:', currentUrl);
    
    // Check if we're redirected (successful login)
    if (currentUrl !== 'http://localhost:5174/login' && !currentUrl.includes('/login')) {
      console.log('✅ LOGIN SUCCESSFUL - Redirected away from login page');
      console.log('Final URL:', currentUrl);
      
      // Check for dashboard or authenticated content
      const pageContent = await page.evaluate(() => document.body.innerText);
      if (pageContent.includes('Dashboard') || pageContent.includes('Welcome')) {
        console.log('✅ Dashboard/Welcome content detected');
      }
      
    } else {
      console.log('❌ LOGIN FAILED - Still on login page');
      
      // Look for error messages
      const errorSelectors = [
        '.error', '.alert-error', '.text-red', '.text-danger',
        '[data-testid="error"]', '.error-message', '.alert',
        '.notification', '.toast'
      ];
      
      for (const selector of errorSelectors) {
        const errorElement = await page.$(selector);
        if (errorElement) {
          const errorText = await errorElement.evaluate(el => el.textContent?.trim());
          if (errorText) {
            console.log('ERROR MESSAGE FOUND:', errorText);
          }
        }
      }
      
      // Check for validation errors on form fields
      const emailError = await page.$('#email + .error, #email ~ .error, .email-error');
      if (emailError) {
        const emailErrorText = await emailError.evaluate(el => el.textContent?.trim());
        console.log('EMAIL VALIDATION ERROR:', emailErrorText);
      }
      
      const passwordError = await page.$('#password + .error, #password ~ .error, .password-error');
      if (passwordError) {
        const passwordErrorText = await passwordError.evaluate(el => el.textContent?.trim());
        console.log('PASSWORD VALIDATION ERROR:', passwordErrorText);
      }
      
      // Check current form values
      const currentEmail = await emailInput.evaluate(el => el.value);
      const currentPassword = await passwordInput.evaluate(el => el.value);
      console.log('Current form values:');
      console.log('  Email:', currentEmail);
      console.log('  Password:', currentPassword ? '[FILLED]' : '[EMPTY]');
    }
    
    console.log('\n6. Checking authentication state...');
    
    // Wait for auth state to settle
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Check localStorage for auth tokens
    const authData = await page.evaluate(() => {
      const keys = Object.keys(localStorage);
      const authKeys = keys.filter(key => 
        key.includes('supabase') || 
        key.includes('auth') || 
        key.includes('token') ||
        key.includes('session')
      );
      
      const result = {};
      authKeys.forEach(key => {
        try {
          const value = localStorage.getItem(key);
          result[key] = value ? JSON.parse(value) : value;
        } catch {
          result[key] = localStorage.getItem(key);
        }
      });
      
      return result;
    });
    
    console.log('Auth data in localStorage:');
    console.log(JSON.stringify(authData, null, 2));
    
    console.log('\n=== LOGIN FLOW TEST COMPLETE ===');
    console.log('Keeping browser open for 20 seconds for manual review...');
    
    await new Promise(resolve => setTimeout(resolve, 20000));
    
  } catch (error) {
    console.error('\n❌ ERROR during login test:', error.message);
    console.error('Stack trace:', error.stack);
    
    console.log('\nKeeping browser open for error inspection...');
    await new Promise(resolve => setTimeout(resolve, 30000));
  } finally {
    await browser.close();
  }
}

// Run the test
testLoginFlow().catch(console.error);