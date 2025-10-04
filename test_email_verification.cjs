const puppeteer = require('puppeteer');

async function testEmailVerification() {
  console.log('=== EMAIL VERIFICATION TEST ===');
  
  const browser = await puppeteer.launch({
    headless: false,
    defaultViewport: null,
    args: ['--start-maximized']
  });
  
  const page = await browser.newPage();
  
  // Enable console logging
  page.on('console', msg => {
    console.log('BROWSER CONSOLE:', msg.type(), msg.text());
  });
  
  // Monitor network requests
  page.on('request', request => {
    if (request.url().includes('supabase') || request.url().includes('auth')) {
      console.log('NETWORK REQUEST:', request.method(), request.url());
    }
  });
  
  page.on('response', response => {
    if (response.url().includes('supabase') || response.url().includes('auth')) {
      console.log('NETWORK RESPONSE:', response.status(), response.url());
    }
  });
  
  try {
    console.log('Navigating to verification link...');
    
    // Navigate to the verification URL
    const verificationUrl = 'https://rtyeofhisvsllzuvbzuu.supabase.co/auth/v1/verify?token=2170dd0971af7d59509b204d428b11a39ecf51b80ceea21f7aeb17e9&type=signup&redirect_to=http://localhost:5174/';
    
    await page.goto(verificationUrl, { 
      waitUntil: 'networkidle2',
      timeout: 30000 
    });
    
    console.log('Page loaded. Current URL:', page.url());
    
    // Wait for potential redirects
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    const finalUrl = page.url();
    console.log('Final URL after redirects:', finalUrl);
    
    // Check if we're redirected to the main application
    if (finalUrl.includes('localhost:5174')) {
      console.log('✅ Successfully redirected to application');
      
      // Check if we're on the dashboard or signed in
      const pageTitle = await page.title();
      console.log('Page title:', pageTitle);
      
      // Look for signs of successful authentication
      try {
        // Wait for auth state to settle
        await new Promise(resolve => setTimeout(resolve, 5000));
        
        // Check for dashboard elements or user profile
        const isDashboard = await page.$('.dashboard, [data-testid="dashboard"], .main-content');
        const isSignedIn = await page.$('.user-menu, .profile-dropdown, [data-testid="user-menu"]');
        
        if (isDashboard || isSignedIn) {
          console.log('✅ User appears to be signed in successfully');
        } else {
          console.log('⚠️  User authentication status unclear');
        }
        
        // Check current page content
        const bodyText = await page.evaluate(() => document.body.innerText);
        if (bodyText.includes('Welcome') || bodyText.includes('Dashboard')) {
          console.log('✅ Welcome/Dashboard content detected');
        }
        
      } catch (error) {
        console.log('Note: Could not determine authentication status:', error.message);
      }
      
    } else if (finalUrl.includes('supabase.co')) {
      console.log('⚠️  Still on Supabase domain - verification may have failed');
      
      // Check for error messages
      const pageContent = await page.content();
      if (pageContent.includes('error') || pageContent.includes('expired') || pageContent.includes('invalid')) {
        console.log('❌ Verification appears to have failed');
      }
    } else {
      console.log('⚠️  Unexpected redirect location');
    }
    
    console.log('\n=== EMAIL VERIFICATION TEST COMPLETE ===');
    console.log('Keeping browser open for 15 seconds for review...');
    
    await new Promise(resolve => setTimeout(resolve, 15000));
    
  } catch (error) {
    console.error('Error during verification test:', error);
  } finally {
    await browser.close();
  }
}

// Run the test
testEmailVerification().catch(console.error);