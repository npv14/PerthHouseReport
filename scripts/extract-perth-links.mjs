import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { chromium } from 'playwright';

const cwd = process.cwd();
const args = process.argv.slice(2);
const inputArg = args.find((arg) => arg.startsWith('--input='));
const cliInputPath = inputArg ? path.resolve(cwd, inputArg.replace('--input=', '')) : '';

const inputCandidates = [
  path.join(cwd, 'PerthHouses.txt'),
  path.join(path.resolve(cwd, '..'), 'PerthHouses.txt'),
  path.join(path.resolve(cwd, '../..'), 'PerthHouses.txt'),
];
const inputPath = cliInputPath || (inputCandidates.find((candidate) => fs.existsSync(candidate)) || inputCandidates[0]);
const outputDir = path.join(process.cwd(), 'output');
const screenshotDir = path.join(outputDir, 'screenshots');
const userDataDir = path.join(outputDir, '.pw-user-data');
const jsonPath = path.join(outputDir, 'perth_links_extract.json');
const csvPath = path.join(outputDir, 'perth_links_extract.csv');

const manualMode = !args.includes('--auto');
const useCdp = args.includes('--cdp');
const reuseEdgeOnly = args.includes('--reuse-edge');
const allowLaunchBrowser = args.includes('--allow-launch-browser');
const noAutoCdp = args.includes('--no-auto-cdp');
const requireCdp = useCdp || reuseEdgeOnly;
const autoTryCdp = !requireCdp && !noAutoCdp;
const cdpEndpointArg = args.find((arg) => arg.startsWith('--cdp-endpoint='));
const cdpEndpoint = cdpEndpointArg ? cdpEndpointArg.replace('--cdp-endpoint=', '') : 'http://127.0.0.1:9222';

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function sanitizeFileName(text) {
  return text.replace(/[^a-z0-9]+/gi, '_').replace(/^_+|_+$/g, '').slice(0, 80) || 'page';
}

function extractUrls(content) {
  const matches = content.match(/https?:\/\/\S+/g) || [];
  const cleaned = matches.map((url) => url.replace(/[)\]"'`,;]+$/g, ''));
  return [...new Set(cleaned)];
}

function readTextFileRobust(filePath) {
  const buffer = fs.readFileSync(filePath);
  const utf8Text = buffer.toString('utf8');
  const nullCount = (utf8Text.match(/\u0000/g) || []).length;

  if (nullCount > utf8Text.length * 0.05) {
    return buffer.toString('utf16le').replace(/\u0000/g, '');
  }

  return utf8Text.replace(/\u0000/g, '');
}

function normalizeWhitespace(text) {
  return text.replace(/\s+/g, ' ').trim();
}

function findValue(text, patterns) {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match && match[1]) {
      return normalizeWhitespace(match[1]);
    }
  }
  return '';
}

function extractAddressFromTitle(title) {
  if (!title) {
    return '';
  }
  const cleaned = title.replace(/\s[-|].*$/i, '').trim();
  return cleaned;
}

function extractTypeFromUrl(url) {
  const lower = String(url || '').toLowerCase();
  if (lower.includes('property-house')) return 'house';
  if (lower.includes('property-unit') || lower.includes('apartment')) return 'unit';
  if (lower.includes('villa')) return 'villa';
  if (lower.includes('townhouse')) return 'townhouse';
  if (lower.includes('duplex')) return 'duplex';
  return 'Chưa rõ';
}

function normalizeCount(value, min = 0, max = 20) {
  const n = Number(String(value || '').replace(/[^\d.]/g, ''));
  if (!Number.isFinite(n) || n < min || n > max) {
    return '';
  }
  return String(Math.round(n));
}

function extractDataFromText(text) {
  const compact = normalizeWhitespace(text);

  const title = findValue(compact, [
    /^(.*?)(?:\s[-|]\s|\s\|\s)/i,
  ]);

  const price = findValue(compact, [
    /(\$\s?\d{1,3}(?:,\d{3})*(?:\s?-\s?\$\s?\d{1,3}(?:,\d{3})*)?)/i,
    /(offers?\s+from\s+\$\s?\d{1,3}(?:,\d{3})*)/i,
  ]);

  const bedrooms = findValue(compact, [
    /(?:bed(?:room)?s?\s*[:\-]?\s*)(\d{1,2})/i,
    /(\d{1,2})\s*bed(?:room)?s?/i,
  ]);

  const bathrooms = findValue(compact, [
    /(?:bath(?:room)?s?\s*[:\-]?\s*)(\d{1,2})/i,
    /(\d{1,2})\s*bath(?:room)?s?/i,
  ]);

  const parking = findValue(compact, [
    /(?:car\s*spaces?|parking|garage|carport)\s*[:\-]?\s*(\d{1,2})/i,
    /(\d{1,2})\s*(?:car\s*spaces?|garage|carport)/i,
  ]);

  const landSize = findValue(compact, [
    /(?:land\s*(?:size|area)?|block\s*(?:size|area)?)\s*[:\-]?\s*(\d{2,5}(?:\.\d+)?\s*(?:m²|sqm|sq\s?m|ha))/i,
    /(\d{2,5}(?:\.\d+)?\s*(?:m²|sqm|sq\s?m|ha))\s*(?:land|block)/i,
  ]);

  const suburb = findValue(compact, [
    /([A-Za-z\s]+\sWA\s\d{4})/i,
  ]);

  const distanceToCBD = findValue(compact, [
    /(Perth\s*CBD[^.\n]{0,120}?\d{1,2}\s*(?:-|–|to)?\s*\d{0,2}\s*(?:phút|mins?|minutes))/i,
    /(\d{1,2}\s*(?:-|–|to)?\s*\d{0,2}\s*(?:phút|mins?|minutes)\s*(?:đến|to)?\s*Perth\s*CBD)/i,
  ]);

  const distance = findValue(compact, [
    /(\d{1,3}(?:\.\d+)?\s*km)/i,
    /(\d{1,2}\s*(?:-|–|to)?\s*\d{0,2}\s*(?:phút|mins?|minutes))/i,
  ]);

  const nearTrain = findValue(compact, [
    /(near\s+train[^.\n]{0,80})/i,
    /(gần\s+ga[^.\n]{0,80})/i,
    /(không\s+gần\s+train[^.\n]{0,80})/i,
  ]);

  const rentEstimate = findValue(compact, [
    /(\$\s?\d{2,4}\s*(?:-|–|to)\s*\$\s?\d{2,4}\s*\/?\s*(?:week|wk|tuần))/i,
    /(\$\s?\d{2,4}\s*\/?\s*(?:week|wk|tuần))/i,
  ]);

  const isLikelyBlocked = /(captcha|access denied|forbidden|verify you are human|too many requests)/i.test(compact);

  return {
    title,
    address: extractAddressFromTitle(title),
    suburb,
    distanceToCBD,
    distance,
    price,
    bedrooms: normalizeCount(bedrooms, 0, 10),
    bathrooms: normalizeCount(bathrooms, 0, 10),
    parking: normalizeCount(parking, 0, 10),
    landSize,
    nearTrain,
    rentEstimate,
    blockedHint: isLikelyBlocked ? 'Possible anti-bot/captcha detected' : '',
  };
}

function toCsvValue(value) {
  const safe = String(value ?? '');
  if (safe.includes(',') || safe.includes('"') || safe.includes('\n')) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

async function waitForManualReview(page, url, index, total) {
  if (!manualMode) {
    await page.waitForTimeout(5000);
    return;
  }

  if (!process.stdin.isTTY) {
    await page.waitForTimeout(12000);
    return;
  }

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    console.log(`\n[MANUAL] ${index}/${total}: ${url}`);
    console.log('Nếu có captcha/chặn bot, xử lý trực tiếp trên cửa sổ browser.');
    await rl.question('Xong thì nhấn Enter để tiếp tục extract... ');
  } catch {
    console.log('Không nhận được input từ terminal, chuyển sang chờ 12 giây rồi tiếp tục.');
    await page.waitForTimeout(12000);
  } finally {
    rl.close();
  }
}

async function run() {
  ensureDir(outputDir);
  ensureDir(screenshotDir);

  if (!fs.existsSync(inputPath)) {
    throw new Error(`Không tìm thấy file input: ${inputPath}`);
  }

  const content = readTextFileRobust(inputPath);
  const urls = extractUrls(content);

  if (urls.length === 0) {
    throw new Error(`Không tìm thấy URL nào trong file input: ${inputPath}`);
  }

  console.log(`Tìm thấy ${urls.length} URL. Bắt đầu truy cập...`);
  if (manualMode) {
    console.log('Mẹo: nếu muốn dùng cửa sổ Edge đang mở, chạy Edge với --remote-debugging-port=9222 rồi dùng --cdp.');
  }

  let context;
  let browser;
  let shouldCloseBrowser = false;
  let attachedViaCdp = false;

  if (requireCdp || autoTryCdp) {
    try {
      browser = await chromium.connectOverCDP(cdpEndpoint);
      context = browser.contexts()[0] || (await browser.newContext());
      attachedViaCdp = true;
      console.log(`Đang attach vào Edge qua CDP: ${cdpEndpoint}`);
    } catch (error) {
      if (requireCdp) {
        const reason = error instanceof Error ? error.message : String(error);
        throw new Error(
          `Không thể attach CDP (${cdpEndpoint}). Lý do: ${reason}\n` +
          'Hãy mở Edge với: "msedge --remote-debugging-port=9222 --user-data-dir=%TEMP%\\edge-cdp" rồi chạy lại với --reuse-edge hoặc --cdp.'
        );
      }
      console.log('Không attach được CDP tự động, sẽ mở browser bằng Playwright profile như cũ.');
    }
  }

  if (!attachedViaCdp && !reuseEdgeOnly) {
    try {
      context = await chromium.launchPersistentContext(userDataDir, {
        channel: 'msedge',
        headless: false,
        slowMo: 150,
        viewport: { width: 1440, height: 900 },
        userAgent:
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        args: ['--start-maximized'],
      });
      console.log('Đang dùng Microsoft Edge profile để giảm anti-bot.');
    } catch {
      context = await chromium.launchPersistentContext(userDataDir, {
        headless: false,
        slowMo: 150,
        viewport: { width: 1440, height: 900 },
        userAgent:
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        args: ['--start-maximized'],
      });
      console.log('Không mở được Edge channel, fallback sang Chromium.');
    }
    shouldCloseBrowser = true;
  }

  if (!context) {
    throw new Error('Không có browser context khả dụng. Nếu bạn muốn chỉ dùng Edge đang mở, hãy bật remote debugging và chạy với --reuse-edge.');
  }

  let page = context.pages()[0] || (await context.newPage());
  await page.bringToFront().catch(() => {});

  const rows = [];

  for (let index = 0; index < urls.length; index += 1) {
    const url = urls[index];

    const row = {
      Id: index + 1,
      url,
      type: extractTypeFromUrl(url),
      'distance toCBD': 'Chưa rõ',
      Address: '',
      suburb: '',
      Distance: 'Chưa rõ',
      price: '',
      bedrooms: '',
      bathrooms: '',
      parking: '',
      landSize: '',
      'near train': 'Chưa rõ',
      'rent potental': 'Chưa rõ',
      'rent estimate': 'Chưa rõ',
      crime: 'Chưa rõ',
      advantage: 'Chưa rõ',
      disadvantage: 'Chưa rõ',
      spectial: 'Chưa rõ',
      DecisionAndWhy: 'Chưa rõ',
    };

    try {
      console.log(`[${index + 1}/${urls.length}] ${url}`);
      if (!page || page.isClosed()) {
        page = context.pages()[0] || (await context.newPage());
      }
      await page.bringToFront().catch(() => {});
      const response = await page.goto(url, {
        waitUntil: 'domcontentloaded',
        timeout: 45000,
      });

      await waitForManualReview(page, url, index + 1, urls.length);

      const statusCode = response?.status() ?? 0;
      if (statusCode >= 400) {
        row.spectial = `HTTP_${statusCode}`;
      }

      const title = await page.title();
      const bodyText = await page.evaluate(() => document.body?.innerText || '');

      const extracted = extractDataFromText(`${title}\n${bodyText}`);
      row.Address = extracted.address || extracted.title || title || 'Chưa rõ';
      row.suburb = extracted.suburb || 'Chưa rõ';
      row['distance toCBD'] = extracted.distanceToCBD || 'Chưa rõ';
      row.Distance = extracted.distance || 'Chưa rõ';
      row.price = extracted.price || 'Chưa rõ';
      row.bedrooms = extracted.bedrooms || 'Chưa rõ';
      row.bathrooms = extracted.bathrooms || 'Chưa rõ';
      row.parking = extracted.parking || 'Chưa rõ';
      row.landSize = extracted.landSize || 'Chưa rõ';
      row['near train'] = extracted.nearTrain || 'Chưa rõ';
      row['rent estimate'] = extracted.rentEstimate || 'Chưa rõ';
      if (extracted.blockedHint) {
        row.spectial = extracted.blockedHint;
      }

      const screenshotName = `${String(index + 1).padStart(2, '0')}_${sanitizeFileName(url)}.png`;
      const screenshotPath = path.join(screenshotDir, screenshotName);
      await page.screenshot({ path: screenshotPath, fullPage: true });
      const relativeScreenshot = path.relative(process.cwd(), screenshotPath);
      row.spectial = row.spectial === 'Chưa rõ' ? `Screenshot: ${relativeScreenshot}` : `${row.spectial}; Screenshot: ${relativeScreenshot}`;
    } catch (error) {
      const errorText = error instanceof Error ? error.message : String(error);
      row.spectial = `ERROR: ${errorText}`;
      row.DecisionAndWhy = 'Không thể truy cập trang để trích xuất đầy đủ dữ liệu.';
      if (/Target page, context or browser has been closed/i.test(errorText)) {
        try {
          page = context.pages()[0] || (await context.newPage());
          await page.bringToFront().catch(() => {});
          row.spectial = `${row.spectial}; AUTO_RECOVERED_PAGE`;
        } catch {
          row.spectial = `${row.spectial}; AUTO_RECOVER_FAILED`;
        }
      }
      try {
        const screenshotName = `${String(index + 1).padStart(2, '0')}_${sanitizeFileName(url)}_error.png`;
        const screenshotPath = path.join(screenshotDir, screenshotName);
        await page.screenshot({ path: screenshotPath, fullPage: true });
        const relativeScreenshot = path.relative(process.cwd(), screenshotPath);
        row.spectial = `${row.spectial}; Screenshot: ${relativeScreenshot}`;
      } catch {
        row.spectial = row.spectial || 'ERROR';
      }
    } finally {
      rows.push(row);
    }
  }

  if (useCdp && browser) {
    await browser.close();
  } else if (shouldCloseBrowser && context) {
    await context.close();
  }

  fs.writeFileSync(jsonPath, JSON.stringify(rows, null, 2), 'utf-8');

  const headers = [
    'Id',
    'url',
    'type',
    'distance toCBD',
    'Address',
    'suburb',
    'Distance',
    'price',
    'bedrooms',
    'bathrooms',
    'parking',
    'landSize',
    'near train',
    'rent potental',
    'rent estimate',
    'crime',
    'advantage',
    'disadvantage',
    'spectial',
    'DecisionAndWhy',
  ];

  const csvLines = [headers.join(',')];
  for (const row of rows) {
    const line = headers.map((key) => toCsvValue(row[key])).join(',');
    csvLines.push(line);
  }
  fs.writeFileSync(csvPath, csvLines.join('\n'), 'utf-8');

  console.log(`\nHoàn tất.`);
  console.log(`- JSON: ${jsonPath}`);
  console.log(`- CSV: ${csvPath}`);
  console.log(`- Screenshots: ${screenshotDir}`);
  console.log(`- Chế độ: ${manualMode ? 'MANUAL (mặc định)' : 'AUTO (--auto)'}`);
  console.log(`- Browser mode: ${attachedViaCdp ? `CDP attach (${cdpEndpoint})` : 'Playwright launch'}`);
}

run().catch((error) => {
  console.error('Lỗi chạy script:', error);
  process.exit(1);
});
