import { mkdir, writeFile } from 'node:fs/promises';
import fixtures from './browser-smoke.mjs';
import integration from './browser-local-integration.mjs';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
const dir='docs/improvements/evidence'; await mkdir(dir,{recursive:true});
try {
  const context=await browser.newContext();const page=await context.newPage();page.setDefaultTimeout(30000);
  const result=await (process.argv.includes('--integration')?integration:fixtures)(page,dir);
  await writeFile(dir+(process.argv.includes('--integration')?'/local-integration-result.json':'/fixture-result.json'),JSON.stringify(result,null,2));
  console.log(JSON.stringify(result,null,2));
} finally { await browser.close(); }
