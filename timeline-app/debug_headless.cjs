const { chromium } = require('playwright');

(async () => {
    const browser = await chromium.launch();
    const page = await browser.newPage();

    page.on('console', msg => {
        if (msg.type() === 'error')
            console.log('BROWSER ERROR:', msg.text(), msg.location());
    });
    page.on('pageerror', err => {
        console.log('PAGE EXCEPTION:', err.message);
    });

    try {
        await page.goto('http://localhost:5173/login', { waitUntil: 'load' });

        await page.fill('input[type="tel"]', '+911234567890');
        await page.click('button:has-text("Send OTP")');
        await page.waitForTimeout(2000);

        await page.fill('input[type="text"]', '111111');
        await page.click('button:has-text("Verify")');

        // Wait for redirect to Dashboard
        await page.waitForNavigation({ waitUntil: 'networkidle' });
        await page.waitForTimeout(1000);

        console.log("Made it to dashboard!");
    } catch (error) {
        console.error('Script Error:', error);
    } finally {
        await browser.close();
    }
})();
