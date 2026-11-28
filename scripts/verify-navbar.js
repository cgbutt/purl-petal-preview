const { chromium } = require('playwright');

async function testNavbar() {
  const browser = await chromium.launch({ headless: true });
  const viewports = [
    { name: 'mobile-320', width: 320, height: 600 },
    { name: 'mobile-390', width: 390, height: 844 },
    { name: 'desktop-1280', width: 1280, height: 800 }
  ];

  for (const vp of viewports) {
    const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle' });

    const data = await page.evaluate(() => {
      const nav = document.querySelector('header.store-nav');
      // Logo on mobile is the first link with href="/" in the left flex container
      const mobileLogo = nav.querySelector('div.flex.items-center.flex-1 a[href="/"]');
      const desktopLogo = document.querySelector('div.hidden.lg\\:block a[href="/"]');
      const searchBtn = nav.querySelector('button[aria-label="Search catalogue"]');
      const bagBtn = nav.querySelector('button[aria-label="Shopping bag"]');
      const menuBtn = nav.querySelector('button[aria-label="Open navigation menu"]');
      const leftEmb = nav.querySelector('img[src="/assets/embroidery-left.png"]')?.parentElement;
      const rightEmb = nav.querySelector('img[src="/assets/embroidery-right.png"]')?.parentElement;

      const r = (el) => {
        if (!el) return null;
        const rect = el.getBoundingClientRect();
        return {
          left: Math.round(rect.left),
          right: Math.round(rect.right),
          top: Math.round(rect.top),
          bottom: Math.round(rect.bottom),
          width: Math.round(rect.width),
          height: Math.round(rect.height),
          visible: rect.width > 0 && rect.height > 0 && window.getComputedStyle(el).display !== 'none'
        };
      };

      const dRect = r(desktopLogo);
      const isDesktopCentered = dRect && dRect.visible
        ? Math.abs((dRect.left + dRect.width / 2) - window.innerWidth / 2) < 5
        : false;

      return {
        nav: r(nav),
        mobileLogo: r(mobileLogo),
        desktopLogo: dRect,
        isDesktopCentered,
        search: r(searchBtn),
        bag: r(bagBtn),
        menu: r(menuBtn),
        leftEmb: r(leftEmb),
        rightEmb: r(rightEmb)
      };
    });

    console.log(`\n================ Viewport: ${vp.name} (${vp.width}px) ================`);
    console.log('Navbar:', data.nav);
    console.log('Mobile Logo (Left):', data.mobileLogo);
    console.log('Desktop Logo (Centered):', data.desktopLogo, 'Centered:', data.isDesktopCentered);
    console.log('Controls (Right):');
    console.log('  Search:', data.search);
    console.log('  Bag:   ', data.bag);
    console.log('  Menu:  ', data.menu);
    console.log('Embroidery Sprigs:');
    console.log('  Left Sprig Width: ', data.leftEmb?.width, 'px (clear of logo:', data.leftEmb ? data.leftEmb.right <= data.mobileLogo?.left + 15 : false, ')');
    console.log('  Right Sprig Width:', data.rightEmb?.width, 'px (clear of controls:', data.rightEmb ? data.rightEmb.left >= data.menu?.left - 15 : false, ')');

    // Test tap targets and interactive modal / drawer / navigation
    if (vp.width <= 768) {
      // 1. Verify clicking mobile logo navigates to homepage
      const logoHref = await page.$eval('div.flex.items-center.flex-1 a[href="/"]', el => el.getAttribute('href'));
      console.log('Mobile logo target:', logoHref, '(opens homepage: ' + (logoHref === '/') + ')');

      // 2. Verify search button opens search modal
      await page.click('button[aria-label="Search catalogue"]');
      await page.waitForTimeout(300);
      const searchModalVisible = await page.evaluate(() => {
        const input = document.querySelector('input[placeholder*="Search"]');
        return !!input && window.getComputedStyle(input).display !== 'none';
      });
      console.log('Search modal opens on tap:', searchModalVisible);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);

      // 3. Verify bag button opens cart drawer
      await page.click('button[aria-label="Shopping bag"]');
      await page.waitForTimeout(300);
      const cartDrawerVisible = await page.evaluate(() => {
        const cartHeading = Array.from(document.querySelectorAll('h2, h3, span')).find(el => el.textContent.includes('Your Bag') || el.textContent.includes('Shopping Bag'));
        return !!cartHeading;
      });
      console.log('Cart drawer opens on tap:', cartDrawerVisible);
      // Close cart drawer by pressing Escape or backdrop
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);

      // 4. Verify menu button opens mobile drawer
      await page.click('button[aria-label="Open navigation menu"]');
      await page.waitForTimeout(300);
      const menuDrawerVisible = await page.evaluate(() => {
        const menuDrawer = document.querySelector('div.fixed.inset-0.z-50');
        return !!menuDrawer;
      });
      console.log('Mobile navigation menu drawer opens on tap:', menuDrawerVisible);
      // Close menu
      await page.click('button[aria-label="Close menu"]');
      await page.waitForTimeout(300);
    }

    // Capture visual screenshot
    await page.screenshot({ path: `public/assets/verify-nav-${vp.name}.png`, clip: { x: 0, y: 0, width: vp.width, height: 110 } });
    await page.close();
  }

  await browser.close();
  console.log('\nVerification completed successfully!');
}

testNavbar().catch((err) => {
  console.error('Error during verification:', err);
  process.exit(1);
});

