const puppeteer = require('puppeteer');

async function testRegistration() {
  console.log('=== AFTERCALL REGISTRATION SIMULATION ===');
  console.log('Starting browser automation...');
  
  const browser = await puppeteer.launch({ 
    headless: false, // Show browser for debugging
    defaultViewport: null,
    args: ['--start-maximized']
  });
  
  try {
    const page = await browser.newPage();
    
    // Monitor console logs
    page.on('console', msg => {
      console.log('BROWSER CONSOLE:', msg.type(), msg.text());
    });
    
    // Monitor network requests
    page.on('request', request => {
      if (request.url().includes('supabase') || request.url().includes('auth')) {
        console.log('NETWORK REQUEST:', request.method(), request.url());
      }
    });
    
    // Monitor responses
    page.on('response', response => {
      if (response.url().includes('supabase') || response.url().includes('auth')) {
        console.log('NETWORK RESPONSE:', response.status(), response.url());
      }
    });
    
    console.log('Navigating to signup page...');
    await page.goto('http://localhost:5174/signup', { waitUntil: 'networkidle0' });
    
    console.log('Page loaded. Current URL:', page.url());
    
    // Wait for signup page content to be visible
    await page.waitForSelector('#firstName', { timeout: 10000 });
    console.log('Registration form found!');
    
    // Fill out the registration form
    const testData = {
      firstName: 'John',
      lastName: 'Doe',
      email: 'armin@tlgmarketing.com',
      password: 'fullmoon5',
      confirmPassword: 'fullmoon5'
    };
    
    console.log('Filling form with test data:', testData);
    
    // Clear and fill first name
    await page.click('#firstName');
    await page.keyboard.down('Control');
    await page.keyboard.press('KeyA');
    await page.keyboard.up('Control');
    await page.type('#firstName', testData.firstName);
    console.log('✓ First name filled');
    
    // Clear and fill last name
    await page.click('#lastName');
    await page.keyboard.down('Control');
    await page.keyboard.press('KeyA');
    await page.keyboard.up('Control');
    await page.type('#lastName', testData.lastName);
    console.log('✓ Last name filled');
    
    // Clear and fill email
    await page.click('#email');
    await page.keyboard.down('Control');
    await page.keyboard.press('KeyA');
    await page.keyboard.up('Control');
    await page.type('#email', testData.email);
    console.log('✓ Email filled');
    
    // Clear and fill password
    await page.click('#password');
    await page.keyboard.down('Control');
    await page.keyboard.press('KeyA');
    await page.keyboard.up('Control');
    await page.type('#password', testData.password);
    console.log('✓ Password filled');
    
    // Clear and fill confirm password
    await page.click('#confirmPassword');
    await page.keyboard.down('Control');
    await page.keyboard.press('KeyA');
    await page.keyboard.up('Control');
    await page.type('#confirmPassword', testData.confirmPassword);
    console.log('✓ Confirm password filled');
    
    // Wait a moment to see the filled form
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    console.log('Form filled successfully. Ready to submit...');
    console.log('Submitting registration form...');
    
    // Submit the form - look for the signup button
    const submitButton = await page.$('.btn-primary');
    if (submitButton) {
      await submitButton.click();
      console.log('✓ Submit button clicked');
    } else {
      console.log('⚠ Submit button not found, trying alternative selectors...');
      // Try clicking any button that might be the submit
      const buttons = await page.$$('button');
      for (const button of buttons) {
        const text = await page.evaluate(el => el.textContent, button);
        if (text && (text.includes('Sign Up') || text.includes('Create') || text.includes('Submit'))) {
          await button.click();
          console.log(`✓ Clicked button with text: ${text}`);
          break;
        }
      }
    }
    
    // Wait for response
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    console.log('Form submitted. Current URL:', page.url());
    
    // Check for success or error messages
    const successMessage = await page.$('.success, .alert-success');
    const errorMessage = await page.$('.error, .alert-error, .alert-danger');
    
    if (successMessage) {
      const text = await page.evaluate(el => el.textContent, successMessage);
      console.log('✓ SUCCESS MESSAGE:', text);
    }
    
    if (errorMessage) {
      const text = await page.evaluate(el => el.textContent, errorMessage);
      console.log('✗ ERROR MESSAGE:', text);
    }
    
    // Check if we're redirected to a success page or login
    if (page.url().includes('login') || page.url().includes('signin')) {
      console.log('✓ Redirected to login page - registration likely successful');
    } else if (page.url().includes('onboarding')) {
      console.log('✓ Redirected to onboarding - registration successful');
    } else {
      console.log('Still on signup page - check for validation errors');
    }
    
    console.log('\n=== REGISTRATION SIMULATION COMPLETE ===');
    
  } catch (error) {
    console.error('Error during registration simulation:', error.message);
  } finally {
    // Keep browser open for 10 seconds to review
    console.log('Keeping browser open for 10 seconds for review...');
    await new Promise(resolve => setTimeout(resolve, 10000));
    await browser.close();
  }
}

// Check if Puppeteer is available
try {
  testRegistration().catch(console.error);
} catch (error) {
  console.error('Puppeteer not available. Installing...');
  console.log('Please run: npm install puppeteer');
  console.log('Then run this script again.');
}