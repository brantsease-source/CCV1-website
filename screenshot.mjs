import puppeteer from 'puppeteer-core';
import { existsSync, mkdirSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const screenshotsDir = join(__dirname, 'temporary screenshots');
if (!existsSync(screenshotsDir)) mkdirSync(screenshotsDir);

const url   = process.argv[2] || 'http://localhost:3000';
const label = process.argv[3] || '';

// Auto-increment screenshot number
const existing = readdirSync(screenshotsDir).filter(f => f.endsWith('.png'));
const nums = existing.map(f => parseInt(f.match(/screenshot-(\d+)/)?.[1] ?? '0')).filter(n => !isNaN(n));
const n = nums.length ? Math.max(...nums) + 1 : 1;
const filename = label ? `screenshot-${n}-${label}.png` : `screenshot-${n}.png`;
const filepath = join(screenshotsDir, filename);

// Try common Chrome locations on Windows
const chromePaths = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Users/brant/.cache/puppeteer/chrome/win64-133.0.6943.53/chrome-win64/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  `${process.env.LOCALAPPDATA}/Google/Chrome/Application/chrome.exe`,
  // Fallback: let puppeteer auto-detect
  null,
];

let browser;
for (const executablePath of chromePaths) {
  try {
    const opts = { headless: 'new', args: ['--no-sandbox', '--disable-setuid-sandbox'] };
    if (executablePath && existsSync(executablePath)) opts.executablePath = executablePath;
    else if (executablePath) continue;
    browser = await puppeteer.launch(opts);
    break;
  } catch { /* try next */ }
}

if (!browser) {
  console.error('Could not launch Chrome. Install puppeteer or ensure Chrome is installed.');
  process.exit(1);
}

const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
await page.screenshot({ path: filepath, fullPage: true });
await browser.close();

console.log(`Saved: ${filepath}`);
