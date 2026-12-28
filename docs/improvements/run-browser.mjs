import { mkdir, writeFile } from 'node:fs/promises';
import fixtures from './browser-smoke.mjs';
import integration from './browser-local-integration.mjs';
import repSmoke from './browser-course-rep.mjs';
import layoutSmoke from './browser-programme-layout.mjs';
import sidebarThemeSmoke from './browser-sidebar-theme.mjs';
import mobileNavigationSmoke from './browser-mobile-navigation.mjs';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });
const dir='docs/improvements/evidence'; await mkdir(dir,{recursive:true});
try {
  const context=await browser.newContext();const page=await context.newPage();page.setDefaultTimeout(30000);
  const result=await (process.argv.includes('--mobile-nav')?mobileNavigationSmoke:process.argv.includes('--sidebar')?sidebarThemeSmoke:process.argv.includes('--layout')?layoutSmoke:process.argv.includes('--rep')?repSmoke:process.argv.includes('--integration')?integration:fixtures)(page,dir);
  await writeFile(dir+(process.argv.includes('--mobile-nav')?'/mobile-navigation-result.json':process.argv.includes('--sidebar')?'/sidebar-theme-result.json':process.argv.includes('--layout')?'/programme-layout-result.json':process.argv.includes('--rep')?'/course-rep-smoke-result.json':process.argv.includes('--integration')?'/local-integration-result.json':'/fixture-result.json'),JSON.stringify(result,null,2));
  console.log(JSON.stringify(result,null,2));
} finally { await browser.close(); }
