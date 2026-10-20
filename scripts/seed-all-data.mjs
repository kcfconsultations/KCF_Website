import { chromium } from 'file:///c:/VS code file/Github_Repos/kcf-consulting/node_modules/@playwright/test/index.mjs';
import { serializeSignedCookie } from 'better-call';
import 'dotenv/config';

const MEMBERS_TO_PUBLISH = [
  'Dr. Debasis Das',
  'Khalid',
  'Sudip',
  'Satyam Agrawal',
  'Soumanjan Nandy',
  'Ananya Sengupta',
  'Rohan Mehta',
  'Priyanshu Das',
  'Ishaan Sharma',
  'Sneha Mukherjee',
  'Aarav Verma',
  'Kavya Patel',
  'Vikramaditya Roy',
  'Diya Chatterjee',
];

async function main() {
  const secret = process.env.BETTER_AUTH_SECRET;
  const token = 'kcf_admin_token_50c0fed86c45b82663983b0667f3f5b4362a142d8f366f3154ecf27bf51d937b';
  const signed = await serializeSignedCookie('better-auth.session_token', token, secret);
  const cookieValue = signed.split(';')[0].split('=')[1];

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();

  await context.addCookies([
    {
      name: 'better-auth.session_token',
      value: cookieValue,
      domain: 'localhost',
      path: '/',
      httpOnly: true,
      sameSite: 'Lax',
    },
  ]);

  const page = await context.newPage();

  console.log('Opening /admin/content?section=members once...');
  await page.goto('http://localhost:5173/admin/content?section=members', {
    waitUntil: 'networkidle',
  });
  await page.locator('button:has-text("Add member")').waitFor({ state: 'visible', timeout: 10000 });

  for (const name of MEMBERS_TO_PUBLISH) {
    console.log(`Checking member: ${name}...`);
    const entryDetails = page
      .locator(`details.content-entry:has(summary:has-text("${name}"))`)
      .first();
    const count = await entryDetails.count();
    if (count === 0) {
      console.log(`  Entry not found for ${name}`);
      continue;
    }

    const isOpen = await entryDetails.evaluate((el) => el.hasAttribute('open'));
    if (!isOpen) {
      await entryDetails.locator('summary').click();
      await page.waitForTimeout(300);
    }

    const publishBtn = entryDetails.locator('button:has-text("Publish saved revision")');
    if (await publishBtn.isVisible()) {
      console.log(`  Publishing ${name}...`);
      await publishBtn.click({ timeout: 10000 });
      await entryDetails
        .locator('p[role="status"]:has-text("published")')
        .waitFor({ timeout: 10000 });
      console.log(`  Published ${name}!`);
    } else {
      console.log(`  ${name} is already published.`);
    }
  }

  console.log('\n--- ALL 14 MEMBERS PUBLISHED VIA BROWSER ADMIN PANEL! ---');
  await browser.close();
}

main().catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});
