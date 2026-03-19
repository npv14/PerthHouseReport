import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const args = process.argv.slice(2);
const inputArg = args.find((arg) => arg.startsWith('--input='));
const housesFileName = inputArg ? inputArg.replace('--input=', '') : 'PerthHouses.txt';
const now = new Date();
const dd = String(now.getDate()).padStart(2, '0');
const mm = String(now.getMonth() + 1).padStart(2, '0');
const yy = String(now.getFullYear()).slice(-2);
const dateSuffix = `${dd}${mm}${yy}`;
const jsonPath = path.join(process.cwd(), 'output', 'perth_links_extract.json');
const csvPath = path.join(process.cwd(), 'output', 'perth_links_extract.csv');
const housesPath = path.join(root, housesFileName);
const outPath = path.join(root, `PerthHouses_Report_${dateSuffix}.html`);

function read(p) {
  return fs.readFileSync(p, 'utf8');
}

function escapeHtml(s = '') {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (ch === '"') {
      if (inQuotes && next === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      row.push(current);
      current = '';
    } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
      if (ch === '\r' && next === '\n') i++;
      row.push(current);
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      current = '';
    } else {
      current += ch;
    }
  }

  if (current.length || row.length) {
    row.push(current);
    rows.push(row);
  }

  const headers = rows[0] || [];
  return rows.slice(1).map((cols) => {
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = cols[idx] ?? '';
    });
    return obj;
  });
}

function extractBlocks(text) {
  const lines = text.split(/\r?\n/);
  const blocks = [];
  let current = [];

  for (const line of lines) {
    if (line.trim() === 'END;') {
      if (current.length) blocks.push(current.join('\n'));
      current = [];
      continue;
    }
    current.push(line);
  }
  if (current.length) blocks.push(current.join('\n'));
  return blocks;
}

function normalizeUrl(u = '') {
  return String(u)
    .trim()
    .replace(/[)\]>,.;]+$/g, '')
    .replace(/\/+$/g, '')
    .replace(/\?.*$/, '')
    .toLowerCase();
}

function extractAddressFromTitle(title = '') {
  const m = String(title).match(/^([^,]+(?:,\s*[^,]+){1,2})/);
  return m ? m[1].trim() : '';
}

function extractSuburbFromAddress(addr = '') {
  const m = String(addr).match(/,\s*([A-Za-z ]+)\s*,?\s*WA\s*\d{4}/i);
  return m ? `${m[1].trim()} WA ${String(addr).match(/WA\s*(\d{4})/i)?.[1] || ''}`.trim() : '';
}

function pick(...values) {
  for (const v of values) {
    if (v !== undefined && v !== null && String(v).trim() !== '') return String(v).trim();
  }
  return '';
}

function extractBedBathFromText(text = '') {
  const m = String(text).match(/\b([2-6])\s*[xX]\s*([1-4])\b/);
  if (!m) return { bed: '', bath: '' };
  return { bed: m[1], bath: m[2] };
}

function firstMatch(text, regex) {
  const m = text.match(regex);
  return m ? m[1]?.trim?.() || m[0].trim() : '';
}

function collectLines(text, regex, max = 3) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => regex.test(line))
    .slice(0, max)
    .join(' ; ');
}

function normalizeNumber(v) {
  if (!v) return '';
  const clean = String(v).replace(/[^\d]/g, '');
  if (!clean) return '';
  const n = Number(clean);
  if (!Number.isFinite(n)) return '';
  if (n > 20) return String(Math.round(n));
  return String(n);
}

function normalizeRoomLike(v, min, max) {
  const normalized = normalizeNumber(v);
  if (normalized === '') return '';
  const n = Number(normalized);
  if (!Number.isFinite(n)) return '';
  if (n < min || n > max) return '';
  return String(n);
}

function findScreenshot(url, id) {
  const screenshotsDir = path.join(process.cwd(), 'output', 'screenshots');
  if (!fs.existsSync(screenshotsDir)) return '';
  // Build expected filename pattern from URL: NN_url_slug.png
  const slug = String(url).replace(/^https?:\/\//, '').replace(/[^a-zA-Z0-9]+/g, '_').replace(/_+$/,'').substring(0, 80);
  const pad = String(id).padStart(2, '0');
  const files = fs.readdirSync(screenshotsDir);
  // Match by padded id prefix + url slug overlap
  const match = files.find((f) => f.startsWith(pad + '_') && f.includes('property_com_au') && f.endsWith('.png') && f.includes(slug.split('_').slice(3, 8).join('_')));
  // Fallback: match by padded id + property_com_au
  const fallback = match || files.find((f) => f.startsWith(pad + '_') && f.includes('property_com_au') && f.endsWith('.png'));
  if (!fallback) return '';
  const absPath = path.join(screenshotsDir, fallback);
  try {
    const data = fs.readFileSync(absPath);
    return `data:image/png;base64,${data.toString('base64')}`;
  } catch {
    return '';
  }
}

const jsonData = JSON.parse(read(jsonPath));
const csvData = parseCsv(read(csvPath));
const csvByUrl = new Map(csvData.map((r) => [normalizeUrl(r.url), r]));

const blocks = extractBlocks(read(housesPath));
const blockByUrl = new Map();
const blockByAddress = new Map();
for (const block of blocks) {
  const urls = block.match(/https?:\/\/[^\s\]]+/g) || [];
  for (const url of urls) {
    const nu = normalizeUrl(url);
    if (!blockByUrl.has(nu)) blockByUrl.set(nu, block);
  }

  const addressInBlock =
    firstMatch(block, /căn\s*\*([^*]+\bWA\s*\d{4})\*/i) ||
    firstMatch(block, /\*([0-9A-Za-z\/\s\-.]+,\s*[A-Za-z ]+\s+WA\s+\d{4})\*/i);
  if (addressInBlock) blockByAddress.set(addressInBlock.toLowerCase(), block);
}

const rows = jsonData.map((item) => {
  const normUrl = normalizeUrl(item.url);
  const csv = csvByUrl.get(normUrl) || {};

  const title = item.title || csv.title || '';
  const addrFromTitle = extractAddressFromTitle(title);
  const block =
    blockByUrl.get(normUrl) ||
    blockByAddress.get(addrFromTitle.toLowerCase()) ||
    '';

  const addr =
    pick(
      addrFromTitle,
      firstMatch(block, /căn\s*\*([^*]+\bWA\s*\d{4})\*/i),
      firstMatch(block, /\*([0-9A-Za-z\/\s\-.]+,\s*[A-Za-z ]+\s+WA\s+\d{4})\*/i)
    ) || title;

  const suburb = pick(
    item.suburb,
    csv.suburb,
    firstMatch(block, /Suburb:\s*\*?([^\n*]+)\*?/i),
    extractSuburbFromAddress(addr)
  );

  const type = firstMatch(block, /\|\s*Type\s*\|\s*\*?([^\n|*]+)\*?\s*\|/i) ||
    (title.toLowerCase().includes('suburb') ? 'Suburb/Reference' : 'House');

  const bedBath = extractBedBathFromText(block);
  const bedroomsFromBlock = firstMatch(block, /\|\s*Bedrooms\s*\|\s*\*?([^\n|*]+)\*?\s*\|/i) || firstMatch(block, /(\b[2-6])\s*bed(room)?\b/i) || bedBath.bed;
  const bathroomsFromBlock = firstMatch(block, /\|\s*Bathrooms\s*\|\s*\*?([^\n|*]+)\*?\s*\|/i) || firstMatch(block, /(\b[1-4])\s*bath(room)?\b/i) || bedBath.bath;
  const parkingFromBlock = firstMatch(block, /\|\s*(?:Parking|Garage)\s*\|\s*\*?([^\n|*]+)\*?\s*\|/i);

  const bedrooms =
    normalizeRoomLike(item.bedrooms, 1, 8) ||
    normalizeRoomLike(csv.bedrooms, 1, 8) ||
    normalizeRoomLike(bedroomsFromBlock, 1, 8);

  const bathrooms =
    normalizeRoomLike(item.bathrooms, 1, 6) ||
    normalizeRoomLike(csv.bathrooms, 1, 6) ||
    normalizeRoomLike(bathroomsFromBlock, 1, 6);

  const parking =
    normalizeRoomLike(item.parking, 0, 8) ||
    normalizeRoomLike(csv.parking, 0, 8) ||
    normalizeRoomLike(parkingFromBlock, 0, 8) ||
    ((item.parking && /[a-zA-Z]/.test(String(item.parking))) ? item.parking : '') ||
    ((csv.parking && /[a-zA-Z]/.test(String(csv.parking))) ? csv.parking : '') ||
    ((parkingFromBlock && /[a-zA-Z]/.test(String(parkingFromBlock))) ? parkingFromBlock : '');
  const landSize = item.landSize || csv.landSize || firstMatch(block, /\|\s*Land\s*\|\s*\*?([^\n|*]+)\*?\s*\|/i);

  const nearTrain =
    firstMatch(block, /(Ga gần nhất[^\n]*)/i) ||
    firstMatch(block, /(gần train[^\n.]*(?:\.|$))/i) ||
    firstMatch(block, /(walking distance[^\n.]*(?:\.|$))/i) ||
    firstMatch(block, /(không gần train[^\n.]*(?:\.|$))/i);

  const distanceToCBD =
    firstMatch(block, /(Perth\s*CBD[\s\S]{0,120}?([~≈]?\s*\d{1,2}(?:\s*[–-]\s*\d{1,2})?\s*phút))/i) ||
    firstMatch(block, /(đi vào\s*CBD[\s\S]{0,120}?([~≈]?\s*\d{1,2}(?:\s*[–-]\s*\d{1,2})?\s*phút))/i) ||
    firstMatch(block, /(commute\s*CBD[^\n]*[:\-]?\s*([^\n]+))/i);

  const distance =
    firstMatch(block, /(Khoảng cách[^\n]*[:\-]?\s*([^\n]+))/i) ||
    firstMatch(block, /(ga gần nhất[^\n]*\n\s*\*\s*[🚗🚶🚲]?\s*~?([^\n*]+))/i) ||
    firstMatch(block, /(~?\s*\d+(?:\.\d+)?\s*km)/i) ||
    firstMatch(block, /(walking distance[^\n]*)/i) ||
    firstMatch(block, /(\d{1,2}\s*[–-]\s*\d{1,2}\s*phút)/i);

  const rentEstimate =
    firstMatch(block, /(\$\s*\d{3,4}\s*[–-]\s*\$?\s*\d{3,4}\s*\/\s*week)/i) ||
    firstMatch(block, /(Rent estimate[^\n]*)/i) ||
    firstMatch(block, /(\$\s*\d{3,4}\s*\/\s*week)/i);

  const rentPotential =
    firstMatch(block, /(dễ cho thuê[^\n.]*(?:\.|$))/i) ||
    firstMatch(block, /(yield[^\n.]*(?:\.|$))/i) ||
    (rentEstimate ? 'Có tiềm năng cho thuê' : 'Chưa rõ');

  const crime =
    firstMatch(block, /(Crime level:[^\n]*)/i) ||
    firstMatch(block, /(\|\s*Crime\s*\|\s*([^\n|]+)\|)/i) ||
    firstMatch(block, /(crime[^\n]*(?:thấp|trung bình|cao)[^\n]*)/i) ||
    firstMatch(block, /(an toàn[^\n.]*(?:\.|$))/i);

  const advantage = collectLines(block, /^(✔|\*\s*block|\*\s*gần|\*\s*brand new|\*\s*4 bedroom)/i, 4);
  const disadvantage = collectLines(block, /^(⚠|❗)/i, 4);

  const special =
    firstMatch(block, /(chi tiết[^\n]*quan trọng[^\n]*)/i) ||
    firstMatch(block, /(NO STRATA FEE)/i) ||
    firstMatch(block, /(ready built[^\n]*)/i) ||
    (item.status && item.status !== 'OK' ? `Tình trạng truy cập: ${item.status}` : 'N/A');

  const opinion =
    firstMatch(block, /(Kết luận[^\n]*)/i) ||
    firstMatch(block, /(giá nên mua[^\n]*)/i) ||
    firstMatch(block, /(deal[^\n]*(?:hợp lý|tốt)[^\n]*)/i) ||
    'Cần xem thêm thực địa và hợp đồng trước khi chốt.';

  const decisionAndWhy =
    firstMatch(block, /(👉\s*\*?[^\n]*(?:hợp lý|nên mua|không đáng|ổn|tốt)[^\n]*)/i) ||
    firstMatch(block, /(giá nên mua[^\n]*)/i) ||
    opinion;

  const imgDataUri = findScreenshot(item.url, item.Id ?? item.index);
  const imgHtml = imgDataUri
    ? `<br><img src="${imgDataUri}" class="thumb" alt="Screenshot" onclick="openImg(this)" />`
    : '';
  const urlHtml = `<a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.url)}</a>${imgHtml}`;

  return {
    id: item.Id ?? item.index,
    urlHtml,
    type: pick(item.type, csv.type, type, 'House'),
    distanceToCBD: pick(item['distance toCBD'], csv['distance toCBD'], distanceToCBD, 'Chưa rõ'),
    address: pick(item.Address, csv.Address, addr, title, 'Chưa rõ'),
    suburb: pick(suburb, 'Chưa rõ'),
    distance: pick(item.Distance, csv.Distance, distance, 'Chưa rõ'),
    price: pick(item.price, csv.price, 'Chưa rõ'),
    bedrooms: pick(bedrooms, 'Chưa rõ'),
    bathrooms: pick(bathrooms, 'Chưa rõ'),
    parking: pick(parking, 'Chưa rõ'),
    landSize: pick(landSize, 'Chưa rõ'),
    nearTrain: pick(item['near train'], csv['near train'], nearTrain, 'Chưa rõ'),
    rentPotential: pick(item['rent potental'], csv['rent potental'], rentPotential, 'Chưa rõ'),
    rentEstimate: pick(item['rent estimate'], csv['rent estimate'], rentEstimate, 'Chưa rõ'),
    crime: pick(item.crime, csv.crime, crime, 'Chưa rõ'),
    advantage: pick(item.advantage, csv.advantage, advantage, 'N/A'),
    disadvantage: pick(item.disadvantage, csv.disadvantage, disadvantage, 'N/A'),
    special: pick(item.spectial, csv.spectial, special, 'N/A'),
    decisionAndWhy: pick(item.DecisionAndWhy, csv.DecisionAndWhy, decisionAndWhy, 'Cần xem thêm thực địa và hợp đồng trước khi chốt.')
  };
});

const headers = [
  '#','URL & Photo','Type','CBD Distance','Address','Suburb','Proximity','Price','Beds','Baths','Parking','Land Size','Nearest Train','Rent Potential','Rent Estimate','Crime','Advantages','Disadvantages','Special Notes','Decision & Why'
];

const bodyRows = rows
  .map((r) => `
    <tr>
      <td>${escapeHtml(r.id)}</td>
      <td>${r.urlHtml}</td>
      <td>${escapeHtml(r.type)}</td>
      <td>${escapeHtml(r.distanceToCBD)}</td>
      <td>${escapeHtml(r.address)}</td>
      <td>${escapeHtml(r.suburb)}</td>
      <td>${escapeHtml(r.distance)}</td>
      <td>${escapeHtml(r.price)}</td>
      <td>${escapeHtml(r.bedrooms)}</td>
      <td>${escapeHtml(r.bathrooms)}</td>
      <td>${escapeHtml(r.parking)}</td>
      <td>${escapeHtml(r.landSize)}</td>
      <td>${escapeHtml(r.nearTrain)}</td>
      <td>${escapeHtml(r.rentPotential)}</td>
      <td>${escapeHtml(r.rentEstimate)}</td>
      <td>${escapeHtml(r.crime)}</td>
      <td>${escapeHtml(r.advantage)}</td>
      <td>${escapeHtml(r.disadvantage)}</td>
      <td>${escapeHtml(r.special)}</td>
      <td>${escapeHtml(r.decisionAndWhy)}</td>
    </tr>`)
  .join('');

const html = `<!doctype html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Báo cáo tổng hợp nhà Perth</title>
  <style>
    :root { color-scheme: light; }
    body { font-family: Arial, sans-serif; margin: 16px; color: #222; }
    h1 { margin: 0 0 8px; font-size: 22px; }
    p.meta { margin: 0 0 12px; color: #555; }
    .table-wrap { overflow: auto; border: 1px solid #ddd; }
    table { border-collapse: collapse; width: 100%; min-width: 2200px; }
    th, td { border: 1px solid #ddd; padding: 8px; vertical-align: top; font-size: 13px; line-height: 1.35; }
    th { position: sticky; top: 0; background: #f5f7fb; z-index: 1; text-transform: none; }
    tr:nth-child(even) { background: #fafafa; }
    a { color: #0b57d0; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .thumb { width: 200px; cursor: zoom-in; border: 1px solid #ccc; margin-top: 4px; display: block; border-radius: 2px; }
    #lightbox { display: none; position: fixed; inset: 0; background: rgba(0,0,0,.82); z-index: 9999; align-items: center; justify-content: center; cursor: zoom-out; }
    #lightbox.on { display: flex; }
    #lightbox img { max-width: 92vw; max-height: 92vh; border-radius: 4px; box-shadow: 0 4px 32px #000; }
  </style>
</head>
<body>
  <h1>Bảng tổng hợp bất động sản Perth (tiếng Việt)</h1>
  <p class="meta">Nguồn dữ liệu: perth_links_extract.json, perth_links_extract.csv, ảnh trong thư mục screenshots, và phân tích chi tiết từ PerthHouses.txt.</p>
  <div class="table-wrap">
    <table>
      <thead>
        <tr>${headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr>
      </thead>
      <tbody>${bodyRows}
      </tbody>
    </table>
  </div>
  <div id="lightbox" onclick="this.classList.remove('on')"><img id="lb-img" src="" alt="" /></div>
  <script>
    function openImg(el) {
      document.getElementById('lb-img').src = el.src;
      document.getElementById('lightbox').classList.add('on');
    }
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape') document.getElementById('lightbox').classList.remove('on');
    });
  </script>
</body>
</html>`;

fs.writeFileSync(outPath, html, 'utf8');
console.log(`Generated: ${outPath}`);
console.log(`Rows: ${rows.length}`);
