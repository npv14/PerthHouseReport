// Enrich perth_links_extract.json and .csv from Marangaroo.txt analysis
import { readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');
const jsonPath = join(root, 'output', 'perth_links_extract.json');
const csvPath = join(root, 'output', 'perth_links_extract.csv');

const jsonText = readFileSync(jsonPath, 'utf8');
const beforeCount = (jsonText.match(/Chưa rõ/g) || []).length;
console.log(`Before enrichment: ${beforeCount} 'Chưa rõ' fields`);

const json = JSON.parse(jsonText);

// Enrichment data keyed by URL prefix
const enrichments = [
  {
    urlMatch: 'koondoola-6064/marangaroo-dr/332',
    data: {
      type: 'House',
      'distance toCBD': '~17km',
      bedrooms: '5',
      parking: 'workshop',
      landSize: '692 sqm',
      'near train': 'Warwick Station ~4km, Joondalup Line',
      'rent potental': 'Khá tốt - 5 bed + đất lớn + phù hợp gia đình đông người, dễ cho thuê',
      'rent estimate': '$635/tuần (median suburb)',
      crime: 'Dưới trung bình - Koondoola trong nhóm suburb cần xem kỹ crime',
      advantage: 'Dễ cho thuê (5 bed); Block đất lớn 692 sqm; Có upside đất/zoning R40; Chấp nhận suburb quality trung bình yếu',
      disadvantage: 'Gần train yếu; Tenant quality không cao; Crime yếu; Owner-occupier resale không đẹp',
      DecisionAndWhy: 'Train: yếu | Thuê: khá tốt | Crime: yếu | Giá khu: còn workable, nhưng phải mua đúng giá',
    },
  },
  {
    urlMatch: 'alexander-heights-6064/goldsworthy-ent/50',
    data: {
      type: 'House',
      'distance toCBD': '~17km (17 phút lái xe)',
      'near train': 'Warwick Station ~3.5km, Joondalup Line, lái xe 5 phút',
      'rent potental': 'Khá - yield 3.7-4.8%, suburb 82% owner-occupier, ổn định nhưng rental demand không quá mạnh',
      'rent estimate': '$600-650/tuần',
      crime: '10/100 safe - break-in thấp hơn 53.5% so với WA, crime giảm 20.61% yoy',
      advantage: 'Khu gia đình ổn định 82% chủ nhà; An ninh tốt rank 10/100; Commute bus 35 phút vào CBD; Capital gain mạnh 11.8%/năm',
      disadvantage: 'Không gần ga train walking distance; Yield chỉ 3.7-4.8%; Entry price cao median $830k; Growth có thể đã gần đỉnh',
      DecisionAndWhy: 'Train: trung bình | Thuê: khá tốt | Crime: khá tốt | Giá khu: khá tốt',
    },
  },
  {
    urlMatch: 'marangaroo-6064/bougainvillea-ct/15',
    data: {
      type: 'House',
      'distance toCBD': '~17km (17 phút lái xe)',
      bathrooms: '2',
      'near train': 'Warwick Station ~3-4km, Joondalup Line',
      'rent potental': 'Khá tốt - yield 4.59%, demand tốt vì dân số lớn 10k+, ít nhà cho thuê',
      'rent estimate': '$650-720/tuần',
      crime: '15/100 relatively safe - crime giảm 1.79% yoy, violent crime thấp hơn 49.2% so với WA',
      advantage: 'Nhà 6 car spaces (hiếm); Suburb an toàn hơn Koondoola rank 15/100; Rental demand tốt chỉ 9 listings; Growth mạnh 105% trong 5 năm',
      disadvantage: 'Không gần ga train walking distance; Yield chỉ 4.59%; Entry price cao median $850k; Growth có thể đã gần đỉnh',
      DecisionAndWhy: 'Train: trung bình | Thuê: khá tốt | Crime: khá tốt | Giá khu: khá tốt',
    },
  },
  {
    urlMatch: 'balga-6061/chisholm-way/6b',
    data: {
      type: 'Villa',
      'distance toCBD': '~13km (13 phút lái xe)',
      price: '$739,000',
      'near train': 'Warwick Station, cần bus 975, không walking distance',
      'rent potental': 'Tốt - yield 5.07%, đã có tenant sẵn đến 01/2027 trả $720/tuần',
      'rent estimate': '$720/tuần (tenant hiện tại)',
      crime: '43/100 relatively unsafe - 145.70 crimes/1000 người, nhưng crime giảm 9.05% yoy',
      advantage: 'Đầu tư có tenant sẵn ngày 1 $720/tuần đến 01/2027; Yield cao trên 5%; Entry point thấp $739k; Gần CBD hơn chỉ 13km',
      disadvantage: 'Suburb không an toàn rank 43/100; Villa 187m² không có đất lớn subdivision; Không gần ga train; Balga trong Top 10 Unsafe Suburbs Perth',
      DecisionAndWhy: 'Train: trung bình | Thuê: tốt | Crime: yếu | Giá khu: khá tốt',
    },
  },
  {
    urlMatch: 'alexander-heights-6064/cromwell-rd/10-23',
    data: {
      type: 'Villa',
      'distance toCBD': '~17km (17 phút lái xe)',
      price: '$500,000-600,000 (ước lượng)',
      'near train': 'Warwick Station ~3.5km, Joondalup Line, lái xe 5 phút',
      'rent potental': 'Trung bình - villa 3/1 chỉ 1 bath hạn chế, strata $520/quý ăn vào yield',
      'rent estimate': '$500-550/tuần',
      crime: '10/100 rất an toàn - violent crime 1 in 165, crime giảm 20.61% yoy',
      advantage: 'Suburb an toàn top đầu rank 10/100; Low maintenance strata lo bên ngoài; Entry price thấp hơn house; 85% owner-occupier ổn định',
      disadvantage: 'Villa tăng giá chậm hơn house; Strata $2,080/năm ăn vào yield; Chỉ 1 bath hạn chế rent; Built 1988 có thể cần sửa chữa',
      DecisionAndWhy: 'Train: trung bình | Thuê: trung bình | Crime: tốt | Giá khu: khá tốt',
    },
  },
  {
    urlMatch: 'greenwood-6024/corrigan-way/17a',
    data: {
      type: 'Duplex',
      'distance toCBD': '~15km (15 phút lái xe)',
      price: '$680,000 (sold)',
      landSize: '379 m²',
      'near train': 'Greenwood Station ~1.5-2km, Joondalup Line, walking distance, 13 phút vào CBD',
      'rent potental': 'Khá tốt - yield 4.2-4.6% gross, không strata, freehold, gần train',
      'rent estimate': '$550-600/tuần',
      crime: '13/100 relatively safe - violent crime giảm 39.6%, suburb bao quanh bởi premium suburbs',
      advantage: 'Gần train station walking distance 13 phút vào CBD; Entry $680k trong suburb median $938k; An toàn rank 13/100; Freehold no strata double brick',
      disadvantage: 'Yield chỉ 4.2-4.6%; Original condition cần reno; Đất nhỏ 379m² duplex không chia được; Đã sold 08/2025',
      DecisionAndWhy: 'Train: tốt | Thuê: khá tốt | Crime: khá tốt | Giá khu: tốt',
    },
  },
  {
    urlMatch: 'girrawheen-6064/keeley-way/14',
    data: {
      type: 'House',
      'distance toCBD': '~20 phút lái xe',
      price: '$680,000',
      'near train': 'Warwick Station ~10 phút lái xe, Joondalup Line',
      'rent potental': 'Khá tốt - yield gần 5% gross, fully renovated 3/2 nên tenant demand cao',
      'rent estimate': '$650-700/tuần',
      crime: '34/100 relatively unsafe - break-ins tăng 39.6%, 1 homicide 2024, crime gần không cải thiện',
      advantage: 'Fully renovated sẵn không cần reno; Yield gần 5% gross; Entry dưới median $680k vs $741k; Suburb đang tăng 17.4% còn gap lớn với AH',
      disadvantage: 'Crime rank 34/100 tệ break-ins tăng 39.6%; Không gần train 10 phút lái xe; Đất nhỏ 327m² sau subdivision; Suburb bình dân crime cao',
      DecisionAndWhy: 'Train: trung bình | Thuê: khá tốt | Crime: yếu | Giá khu: khá tốt',
    },
  },
];

let fieldsUpdated = 0;

for (const entry of json) {
  const enrichment = enrichments.find((e) => entry.url.includes(e.urlMatch));
  if (!enrichment) continue;
  for (const [key, value] of Object.entries(enrichment.data)) {
    const current = entry[key];
    if (current === 'Chưa rõ' || current !== value) {
      entry[key] = value;
      fieldsUpdated++;
    }
  }
}

// Write JSON
writeFileSync(jsonPath, JSON.stringify(json, null, 2), 'utf8');

// Write CSV
function csvEscape(val) {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

const fields = [
  'Id', 'url', 'type', 'distance toCBD', 'Address', 'suburb', 'Distance',
  'price', 'bedrooms', 'bathrooms', 'parking', 'landSize', 'near train',
  'rent potental', 'rent estimate', 'crime', 'advantage', 'disadvantage',
  'spectial', 'DecisionAndWhy',
];

const csvLines = [fields.join(',')];
for (const item of json) {
  csvLines.push(fields.map((f) => csvEscape(item[f])).join(','));
}
writeFileSync(csvPath, csvLines.join('\n') + '\n', 'utf8');

// Report
const afterText = readFileSync(jsonPath, 'utf8');
const afterCount = (afterText.match(/Chưa rõ/g) || []).length;
console.log(`After enrichment: ${afterCount} 'Chưa rõ' fields`);
console.log(`Fields updated: ${fieldsUpdated}`);
console.log(`JSON written: ${jsonPath}`);
console.log(`CSV written: ${csvPath}`);
