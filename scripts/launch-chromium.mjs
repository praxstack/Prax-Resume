/**
 * Start headless Chromium for the PDF and layout scripts.
 *
 * Uses the browser that `npx playwright install chromium` downloads. Cloud
 * containers ship their own Chromium and block that download, and its build
 * number rarely matches this repo's Playwright version, so when Playwright's
 * own build is missing, use $PLAYWRIGHT_BROWSERS_PATH/chromium instead.
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";

export async function launchChromium() {
  try {
    return await chromium.launch();
  } catch (error) {
    const dir = process.env.PLAYWRIGHT_BROWSERS_PATH;
    const preinstalled = dir ? join(dir, "chromium") : "";
    if (!error.message.includes("Executable doesn't exist") || !existsSync(preinstalled)) throw error;
    return chromium.launch({ executablePath: preinstalled });
  }
}
