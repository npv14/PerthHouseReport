import { readFileSync, writeFileSync } from 'fs';

const json = JSON.parse(readFileSync('output/perth_links_extract.json', 'utf8'));
const fields = [
  'Id','url','type','distance toCBD','Address','suburb','Distance','price',
  'bedrooms','bathrooms','parking','landSize','near train','rent potental',
  'rent estimate','crime','advantage','disadvantage','spectial','DecisionAndWhy',
];

function esc(v) {
  const s = String(v ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

const lines = [
  fields.join(','),
  ...json.map((r) => fields.map((f) => esc(r[f])).join(',')),
];
writeFileSync('output/perth_links_extract.csv', lines.join('\n') + '\n', 'utf8');
console.log(`CSV updated: ${json.length} rows`);
