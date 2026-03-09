import puppeteer from 'puppeteer';

(async () => {
  try {
    const browser = await puppeteer.launch({
      headless: "new",
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--enable-features=NetworkService']
    });
    const page = await browser.newPage();
    await page.setViewport({ width: 2560, height: 1440, deviceScaleFactor: 2 });

    console.log('Navigating to dashboard...');
    await page.goto('http://localhost:5177', { waitUntil: 'networkidle0', timeout: 30000 });

    console.log('Waiting for data to load...');
    await new Promise(r => setTimeout(r, 4000));

    console.log('Clicking the Arabic toggle button...');
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find(el => el.textContent.includes('عربي'));
      if (btn) btn.click();
    });

    console.log('Waiting for layout to flip...');
    await new Promise(r => setTimeout(r, 2000));

    const timestamp = Date.now();
    const screenshotPath = `/Users/anirudhthakur/.gemini/antigravity/brain/210458f7-0f2b-4cf2-bd04-7414dcef1bb9/arabic_layout_${timestamp}.png`;
    await page.screenshot({ path: screenshotPath, fullPage: true });

    console.log(`__SCREENSHOT_PATH__=${screenshotPath}`);
    await browser.close();
  } catch (err) {
    console.error('Screenshot failed:', err);
    process.exit(1);
  }
})();
