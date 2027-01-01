const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'docs', 'screenshots');
const targets = [
  ['app-main', 'image', '.fm-preview-frame[data-side="split"] img'],
  ['dropzone', 'dropzone', '.media-fan img'],
  ['settings', 'settings', '.fm-settings .fm-landscape'],
  ['express', 'express', '.fm-express-stack img'],
  ['pdf-compression', 'pdf', '.fm-preview-frame img'],
  ['pdf-to-image', 'pdf-to-image', '.fm-pdf-card:nth-child(3) img'],
  ['results-summary', 'results', '.fm-result-value'],
];

async function capture(browser, base, [name, demo, ready]) {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 820 },
    reducedMotion: 'reduce',
    colorScheme: 'dark',
  });
  try {
    await page.goto(`${base}/?demo=${demo}&lang=en&theme=dark`);
    await page.locator(ready).first().waitFor({ state: 'visible', timeout: 15000 });
    await page.evaluate(async () => {
      await document.fonts.ready;
      const visible = Array.from(document.images).filter((image) => image.offsetWidth);
      await Promise.all(visible.map((image) => image.decode()));
    });
    const file = path.join(output, `${name}.png`);
    await page.screenshot({ path: file, animations: 'disabled' });
    console.log(`Saved ${path.relative(root, file)}`);
  } finally {
    await page.close();
  }
}

async function main() {
  // Use the same browser as the contributor's desktop. No browser binaries are shipped.
  const { build, preview } = await import('vite');
  // Keep fixtures and generated screenshots separate from the Tauri frontend.
  await build({ root, mode: 'demo', logLevel: 'warn' });
  fs.mkdirSync(output, { recursive: true });
  const browser = await chromium.launch(process.env.FILEMINT_BROWSER
    ? { executablePath: process.env.FILEMINT_BROWSER }
    : { channel: process.platform === 'win32' ? 'msedge' : 'chrome' });
  try {
    const server = await preview({ root, mode: 'demo', preview: { host: '127.0.0.1', port: 0, open: false } });
    try {
      const base = `http://127.0.0.1:${server.httpServer.address().port}`;
      for (const target of targets) await capture(browser, base, target);
    } finally {
      await server.close();
    }
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
