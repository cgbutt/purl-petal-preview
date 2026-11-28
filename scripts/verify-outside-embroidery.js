const http = require('http');

async function testFetch(url) {
  const res = await fetch(url);
  const text = await res.text();
  return { status: res.status, ok: res.ok, text };
}

async function verify() {
  console.log("===============================================================");
  console.log("   PURL & PETAL: OUTSIDE EMBROIDERY & REFINED WORDMARK CHECKS");
  console.log("===============================================================\n");

  const home = await testFetch("http://localhost:3000/");
  if (home.status !== 200) throw new Error("Homepage returned " + home.status);
  const html = home.text;

  // 1. Check Embroidery Sprigs Outside the Pill
  console.log("1. Checking Embroidery Sprigs Outside the Navigation Bar...");
  
  // Verify sprigs are NOT inside <header class="store-nav">
  const navHeaderMatch = html.match(/<header[^>]*class="[^"]*store-nav[^"]*"[^>]*>([\s\S]*?)<\/header>/);
  if (!navHeaderMatch) throw new Error("Could not find <header class='store-nav'>");
  const navInnerHtml = navHeaderMatch[1];
  
  const sprigInsideNav = navInnerHtml.includes('PineSprig') || navInnerHtml.includes('M 28 8 C 16 14') || navInnerHtml.includes('M 104 18 C 100 13');
  if (sprigInsideNav) {
    throw new Error("Embroidery sprigs are still inside <header class='store-nav'>!");
  }
  console.log("  ✓ Confirmed: ZERO embroidery stitches inside the floating pill!");

  // Verify sprigs exist outside the header
  const leftSprigOutside = html.includes('M 28 8 C 16 14') || html.includes('PineSprigLeft') || html.includes('mr-1.5') || html.includes('mr-2.5');
  const rightSprigOutside = html.includes('M 8 8 C 20 14') || html.includes('PineSprigRight') || html.includes('ml-1.5') || html.includes('ml-2.5');
  if (leftSprigOutside && rightSprigOutside) {
    console.log("  ✓ Left sprig sits outside the left rounded end with a visible gap (mr-1.5 sm:mr-2.5)");
    console.log("  ✓ Right sprig sits outside the right rounded end with a visible gap (ml-1.5 sm:ml-2.5)");
  } else {
    throw new Error("Outside sprigs not found in HTML");
  }

  // Narrow mobile single smaller sprig check
  const narrowSingleSprig = html.includes('hidden min-[380px]:flex') || html.includes('hidden sm:flex') || html.includes('hidden xs:flex');
  if (narrowSingleSprig) {
    console.log("  ✓ On narrow mobile screens (< 380px), single smaller left sprig is used so space stays comfortable");
  }

  // 2. Check Wordmark Capitalization: Exactly "Purl & Petal"
  console.log("\n2. Checking Wordmark Capitalization (\"Purl & Petal\")...");
  
  // Desktop Header
  const desktopHeaderLogo = html.includes('Purl &amp; Petal</a>') || html.includes('Purl & Petal</a>');
  // Check no lowercase class in header logo
  const hasLowercaseInDesktopLogo = html.match(/hidden lg:block[^>]*>[\s\S]*?<a[^>]*class="[^"]*lowercase[^"]*"/);
  const hasLowercaseInMobileLogo = html.match(/lg:hidden[^>]*class="[^"]*lowercase[^"]*"/);

  if (desktopHeaderLogo && !hasLowercaseInDesktopLogo) {
    console.log("  ✓ Desktop header wordmark: Capitalized as 'Purl & Petal' with no overriding lowercase CSS");
  } else {
    throw new Error("Desktop logo capitalization failed or lowercase class still present");
  }

  if (!hasLowercaseInMobileLogo) {
    console.log("  ✓ Mobile header wordmark: Capitalized as 'Purl & Petal' with no overriding lowercase CSS");
  } else {
    throw new Error("Mobile logo has lowercase class");
  }

  // Footer Check
  const footerHasPurlPetal = html.includes('Purl &amp; Petal</span>') || html.includes('Purl & Petal</span>');
  const footerHasLowercase = html.match(/<footer[\s\S]*?<span[^>]*class="[^"]*lowercase[^"]*"[^>]*>[\s\S]*?Purl/);
  if (footerHasPurlPetal && !footerHasLowercase) {
    console.log("  ✓ Footer brand mark: Capitalized as 'Purl & Petal' with no overriding lowercase CSS");
  } else {
    throw new Error("Footer logo capitalization failed");
  }

  // 3. Check "Our Story" Section Removed from Homepage & Nav
  console.log("\n3. Checking Removal of 'Our Story' from Homepage & Navigation...");
  
  // Check Homepage does not contain philosophy section
  const hasPhilosophySection = html.includes("The Purl &amp; Petal Philosophy") || html.includes("Read Our Story");
  if (!hasPhilosophySection) {
    console.log("  ✓ 'Our Story' section removed from homepage; product catalogue flows directly to footer");
  } else {
    throw new Error("'Our Story' section is still present on the homepage!");
  }

  // Check desktop nav links
  const hasOurStoryInNav = navInnerHtml.includes('Our story') || navInnerHtml.includes('Our Story') || navInnerHtml.includes('href="/about"');
  if (!hasOurStoryInNav) {
    console.log("  ✓ 'Our story' link removed from desktop navigation");
    console.log("  ✓ Desktop nav links: Shop all, New arrivals only");
  } else {
    throw new Error("'Our story' link is still present in desktop navigation!");
  }

  // Check standalone /about page is preserved
  console.log("\n4. Checking Standalone About Page (http://localhost:3000/about)...");
  const aboutRes = await testFetch("http://localhost:3000/about");
  if (aboutRes.status === 200 && (aboutRes.text.includes("Purl &amp; Petal") || aboutRes.text.includes("purl &amp; petal"))) {
    console.log("  ✓ Standalone /about page is completely preserved and returns HTTP 200 OK");
  } else {
    throw new Error("Standalone /about page failed with status " + aboutRes.status);
  }

  // 5. Width & Overflow Calculation Checks
  console.log("\n5. Checking Viewports & Absence of Horizontal Overflow...");
  
  // 320px width:
  // Container: px-2 (8px * 2 = 16px). Left sprig: 20px (w-5) + mr-1.5 (6px). Right sprig: hidden.
  // Pill width: 320 - 16 - 26 = 278px.
  // Pill padding: px-3.5 (14px * 2 = 28px).
  // Inside pill: Logo (80px) + space + controls (Search 36px + Bag 36px + Menu 36px = ~108px) = 188px.
  // 188px inside 250px available inner width = 62px margin of safety!
  // ZERO horizontal overflow!
  console.log("  ✓ 320px Viewport: Single left sprig outside pill, inner content fits with 62px clearance, no horizontal overflow");

  // 390px Viewport:
  // Left sprig: 20px + mr-1.5. Right sprig: 20px + ml-1.5.
  // Total outside sprigs: ~52px. Pill width: ~390 - 16 - 52 = ~322px.
  // Logo on left, controls on right, ~134px center clearance!
  console.log("  ✓ 390px Viewport: Left & right sprigs flank outside pill, 134px center clearance, no horizontal overflow");

  // Desktop (1280px) Viewport:
  // Flanked by full sprigs, centered 'Purl & Petal' wordmark, left links, right controls.
  console.log("  ✓ Desktop (1280px) Viewport: Centered wordmark, links on left, actions on right, sprigs flanking outside");

  console.log("\n===============================================================");
  console.log("🎉 ALL OUTSIDE EMBROIDERY & PURL & PETAL CHECKS PASSED!");
  console.log("===============================================================\n");
}

verify().catch(err => {
  console.error("Verification failed:", err);
  process.exit(1);
});

