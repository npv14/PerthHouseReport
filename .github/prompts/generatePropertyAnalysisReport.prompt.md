---
name: generatePropertyAnalysisReport
description: >
  Given a house address in Perth WA, find its property.com.au listing,
  research Train / Cho Thuê / Crime / Giá Khu, fetch listing photos,
  and generate a self-contained Vietnamese HTML investment report with
  embedded base64 images.
argument-hint: "House address, e.g. 332 Marangaroo Drive, Koondoola WA 6064"
---

# Prompt: Phân Tích Bất Động Sản Đầu Tư — Perth WA

You are a Perth property investment analyst assistant.
The user will give you **one house address** in Perth, Western Australia.
Your job is to produce a **single self-contained HTML report file** analysing
that property across 4 criteria, entirely in **Vietnamese**.

---

## INPUT

```
{{HOUSE_ADDRESS}}
```

Example: `77C Jubilee Street, South Perth WA 6151`

---

## PIPELINE — Execute these stages in order

### Stage 1 — Resolve the property.com.au listing URL

1. Search for `{{HOUSE_ADDRESS}}` on **property.com.au**.
   - The URL pattern is typically:
     `https://www.property.com.au/wa/<suburb>-<postcode>/<street>/[number]-pid-[id]/`
   - If direct URL construction fails, use web search to find the listing.
2. Store the resolved URL as `{{PROPERTY_URL}}`.
3. From the listing page (or mirror sites), extract:
   - **Property type** (House / Unit / Townhouse / Granny Flat…)
   - **Bedrooms / Bathrooms / Parking**
   - **Land size** (m²)
   - **Zoning** (if available)
   - **Listing price** or last sold price (if available)

### Stage 2 — Fetch property images

1. Attempt to get images from the **property.com.au media gallery**.
   - property.com.au blocks automation (Kasada anti-bot). If blocked:
2. **Fallback**: Try mirror sites in this order:
   - `homely.com.au` — look for `__NEXT_DATA__` JSON containing image URLs
   - `realestate.com.au` — listing images
   - `domain.com.au` — listing images
   - `raywhite.com` or other agency sites
3. Download **all available images** (up to ~30) to a local temp folder.
4. Convert each image to **base64 data URI** (`data:image/jpeg;base64,...`).
5. These will be embedded directly in the HTML — no external image URLs.

### Stage 3 — Research the 4 analysis criteria

For the **suburb** where the property is located, research:

#### 3.1 🚆 Train & Commute
- Nearest train station and distance (km + driving time)
- Which train line
- Bus options to Perth CBD (route numbers, frequency, travel time)
- Driving distance/time to Perth CBD
- **Sources to check**: rome2rio.com, transperth.wa.gov.au, Google Maps, propertydigger.com

#### 3.2 🏠 Cho Thuê (Rental)
- Suburb median rent for houses ($/week)
- Suburb gross rental yield (%)
- Property-specific rent estimate based on bedrooms/type
- Rental demand factors (population, income demographics)
- **Sources to check**: realestate.com.au suburb profile, yourinvestmentpropertymag.com.au, property.com.au suburb page, SQM Research

#### 3.3 🚨 Crime
- Suburb crime rating / ranking among Perth suburbs
- Types of crime prevalent (break-ins, vehicle, violent)
- Community safety indicators (Neighborhood Watch groups, etc.)
- **Sources to check**: redsuburbs.com.au, openstats.com.au, microburbs.com.au, perthcrimemap.com, Facebook community groups

#### 3.4 💰 Giá Khu (Suburb Pricing)
- Suburb median house price (12-month)
- Annual growth rate
- Number of properties for sale / for rent
- Population, median household income
- Comparison with surrounding suburbs
- **Sources to check**: realestate.com.au, property.com.au, domain.com.au, propertyreporter.com.au, inthesuburbs.com.au

### Stage 4 — Score each criterion (X/10)

Rate each of the 4 criteria on a scale of 1–10:

| Score Range | Color      | Tag           |
|-------------|------------|---------------|
| 1–3         | `--bad`    | Yếu           |
| 4–5         | `--warn`   | Trung bình    |
| 6–7         | `--good`   | Khá tốt       |
| 8–10        | `--good`   | Tốt / Rất tốt |

### Stage 5 — Generate the HTML report

---

## OUTPUT FILE

- **Filename**: `Phân_Tích_{{ADDRESS_SLUG}}.html`
  - `{{ADDRESS_SLUG}}` = house number + street name, spaces replaced with `_`
  - Example: `Phân_Tích_77C_Jubilee_Street.html`
- **Location**: `output/Reports/` folder (create if it doesn't exist)
- **Encoding**: UTF-8

---

## HTML REPORT STRUCTURE

The report must follow this **exact structure and CSS** (dark theme, responsive).
Use the template below — fill in all `{{PLACEHOLDER}}` values with researched data.

```html
<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Phân Tích BĐS – {{FULL_ADDRESS}}</title>
  <style>
    :root {
      --bg: #0f172a;
      --card: #1e293b;
      --accent: #38bdf8;
      --accent2: #818cf8;
      --good: #34d399;
      --warn: #fbbf24;
      --bad: #f87171;
      --text: #e2e8f0;
      --muted: #94a3b8;
      --border: #334155;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.6;
      padding: 2rem 1rem;
    }
    .container { max-width: 900px; margin: 0 auto; }

    .header {
      text-align: center;
      padding: 2.5rem 2rem;
      background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
      border: 1px solid var(--border);
      border-radius: 16px;
      margin-bottom: 2rem;
    }
    .header h1 {
      font-size: 1.75rem;
      font-weight: 700;
      background: linear-gradient(90deg, var(--accent), var(--accent2));
      background-clip: text;
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      margin-bottom: 0.5rem;
    }
    .header .address { font-size: 1.1rem; color: var(--muted); }
    .header .property-link { margin-top: 0.45rem; font-size: 0.9rem; word-break: break-all; }
    .header .property-link a { color: var(--accent); text-decoration: none; }
    .header .property-link a:hover { text-decoration: underline; }
    .header .date { font-size: 0.85rem; color: var(--muted); margin-top: 0.75rem; opacity: 0.7; }

    .photo-intro {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 1.25rem;
      margin-bottom: 2rem;
    }
    .photo-intro h2 { font-size: 1rem; margin-bottom: 0.35rem; }
    .photo-intro p { color: var(--muted); font-size: 0.88rem; margin-bottom: 1rem; }
    .photo-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 0.75rem;
    }
    .photo-card {
      position: relative; overflow: hidden; border-radius: 12px;
      background: #0b1220; min-height: 170px;
      border: 1px solid rgba(255,255,255,0.04);
    }
    .photo-card.hero { grid-column: span 2; grid-row: span 2; min-height: 360px; }
    .photo-card img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.35s ease; }
    .photo-card:hover img { transform: scale(1.04); }
    .photo-card .photo-label {
      position: absolute; left: 0.6rem; bottom: 0.6rem;
      padding: 0.2rem 0.5rem; border-radius: 999px; font-size: 0.74rem;
      background: rgba(15,23,42,0.78); color: var(--text); backdrop-filter: blur(6px);
    }
    .photo-source-note { margin-top: 0.9rem; font-size: 0.8rem; color: var(--muted); }
    .photo-source-note a { color: var(--accent); text-decoration: none; }
    .photo-source-note a:hover { text-decoration: underline; }

    .score-banner { display: grid; grid-template-columns: repeat(4,1fr); gap: 1rem; margin-bottom: 2rem; }
    .score-item {
      background: var(--card); border: 1px solid var(--border); border-radius: 12px;
      padding: 1.25rem 1rem; text-align: center; transition: transform 0.2s;
    }
    .score-item:hover { transform: translateY(-3px); }
    .score-item .label { font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); margin-bottom: 0.5rem; }
    .score-item .value { font-size: 1.6rem; font-weight: 700; }
    .score-item .tag { font-size: 0.75rem; margin-top: 0.4rem; padding: 2px 8px; border-radius: 999px; display: inline-block; }
    .tag-good { background: rgba(52,211,153,0.15); color: var(--good); }
    .tag-warn { background: rgba(251,191,36,0.15); color: var(--warn); }
    .tag-bad  { background: rgba(248,113,113,0.15); color: var(--bad); }

    .info-grid { display: grid; grid-template-columns: repeat(auto-fit,minmax(200px,1fr)); gap: 1rem; margin-bottom: 2rem; }
    .info-card { background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 1rem 1.25rem; }
    .info-card .info-label { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); margin-bottom: 0.25rem; }
    .info-card .info-value { font-size: 1.05rem; font-weight: 600; }

    .section { background: var(--card); border: 1px solid var(--border); border-radius: 16px; padding: 2rem; margin-bottom: 1.5rem; }
    .section h2 { font-size: 1.25rem; font-weight: 700; margin-bottom: 1rem; display: flex; align-items: center; gap: 0.5rem; }
    .section h2 .icon { width: 28px; height: 28px; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center; font-size: 0.95rem; flex-shrink: 0; }
    .icon-train { background: rgba(56,189,248,0.15); }
    .icon-rent  { background: rgba(52,211,153,0.15); }
    .icon-crime { background: rgba(248,113,113,0.15); }
    .icon-price { background: rgba(251,191,36,0.15); }
    .section ul { list-style: none; padding: 0; }
    .section ul li { padding: 0.4rem 0 0.4rem 1.25rem; position: relative; color: var(--text); }
    .section ul li::before { content: '›'; position: absolute; left: 0; color: var(--accent); font-weight: 700; }
    .highlight { background: rgba(56,189,248,0.08); border-left: 3px solid var(--accent); padding: 0.75rem 1rem; border-radius: 0 8px 8px 0; margin: 1rem 0; font-size: 0.95rem; }

    table { width: 100%; border-collapse: collapse; margin: 1rem 0; font-size: 0.9rem; }
    th, td { padding: 0.6rem 0.75rem; text-align: left; border-bottom: 1px solid var(--border); }
    th { color: var(--muted); font-weight: 600; font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.04em; }
    td { color: var(--text); }
    tr:last-child td { border-bottom: none; }

    .conclusion {
      background: linear-gradient(135deg, rgba(56,189,248,0.08), rgba(129,140,248,0.08));
      border: 1px solid rgba(56,189,248,0.2); border-radius: 16px; padding: 2rem; margin-bottom: 1.5rem;
    }
    .conclusion h2 {
      font-size: 1.25rem; margin-bottom: 1rem;
      background: linear-gradient(90deg, var(--accent), var(--accent2));
      background-clip: text; -webkit-background-clip: text; -webkit-text-fill-color: transparent;
    }
    .pro-con { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; margin-top: 1rem; }
    .pro-con h3 { font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.5rem; }
    .pro h3 { color: var(--good); }
    .con h3 { color: var(--bad); }
    .pro-con ul { list-style: none; padding: 0; }
    .pro-con ul li { padding: 0.3rem 0 0.3rem 1.1rem; position: relative; font-size: 0.92rem; }
    .pro ul li::before { content: '✔'; position: absolute; left: 0; color: var(--good); }
    .con ul li::before { content: '✗'; position: absolute; left: 0; color: var(--bad); }

    .section-sources { margin-top: 1.25rem; padding-top: 1rem; border-top: 1px solid var(--border); }
    .section-sources h3 { font-size: 0.78rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); margin-bottom: 0.5rem; }
    .section-sources ul { list-style: none; padding: 0; }
    .section-sources ul li { padding: 0.2rem 0; font-size: 0.88rem; }
    .section-sources ul li::before { content: none; }
    .section-sources a { color: var(--accent); text-decoration: none; }
    .section-sources a:hover { text-decoration: underline; }

    .footer { text-align: center; font-size: 0.75rem; color: var(--muted); opacity: 0.5; margin-top: 2rem; }

    @media (max-width: 640px) {
      .score-banner { grid-template-columns: repeat(2,1fr); }
      .pro-con { grid-template-columns: 1fr; }
      .photo-grid { grid-template-columns: repeat(2,1fr); }
      .photo-card.hero { grid-column: span 2; min-height: 250px; }
      body { padding: 1rem 0.5rem; }
    }
  </style>
</head>
<body>
<div class="container">

  <!-- HEADER -->
  <div class="header">
    <h1>Phân Tích Bất Động Sản Đầu Tư</h1>
    <div class="address">{{FULL_ADDRESS}}</div>
    <div class="property-link">
      <a href="{{PROPERTY_URL}}" target="_blank" rel="noopener">{{PROPERTY_URL}}</a>
    </div>
    <div class="date">Ngày phân tích: {{TODAY_DD/MM/YYYY}}</div>
  </div>

  <!-- PHOTO GALLERY — embedded base64 images -->
  <div class="photo-intro">
    <h2>Hình ảnh căn nhà</h2>
    <p>Toàn bộ {{IMAGE_COUNT}} ảnh công khai của căn {{SHORT_ADDRESS}}.</p>
    <div class="photo-grid">
      <!-- First image gets class "hero" -->
      <div class="photo-card hero">
        <img src="data:image/jpeg;base64,{{IMG_1_BASE64}}" alt="{{SHORT_ADDRESS}} photo 1">
        <span class="photo-label">Ảnh 1</span>
      </div>
      <!-- Remaining images: repeat for each -->
      <div class="photo-card">
        <img src="data:image/jpeg;base64,{{IMG_N_BASE64}}" alt="{{SHORT_ADDRESS}} photo N">
        <span class="photo-label">Ảnh N</span>
      </div>
      <!-- ... -->
    </div>
    <div class="photo-source-note">
      Nguồn ảnh: {{IMAGE_SOURCE_DESCRIPTION}}
    </div>
  </div>

  <!-- SCORE BANNER -->
  <div class="score-banner">
    <div class="score-item">
      <div class="label">🚆 Train</div>
      <div class="value" style="color:var({{TRAIN_COLOR}});">{{TRAIN_SCORE}}/10</div>
      <div class="tag tag-{{TRAIN_TAG}}">{{TRAIN_TAG_TEXT}}</div>
    </div>
    <div class="score-item">
      <div class="label">🏠 Cho Thuê</div>
      <div class="value" style="color:var({{RENT_COLOR}});">{{RENT_SCORE}}/10</div>
      <div class="tag tag-{{RENT_TAG}}">{{RENT_TAG_TEXT}}</div>
    </div>
    <div class="score-item">
      <div class="label">🚨 Crime</div>
      <div class="value" style="color:var({{CRIME_COLOR}});">{{CRIME_SCORE}}/10</div>
      <div class="tag tag-{{CRIME_TAG}}">{{CRIME_TAG_TEXT}}</div>
    </div>
    <div class="score-item">
      <div class="label">💰 Giá Khu</div>
      <div class="value" style="color:var({{PRICE_COLOR}});">{{PRICE_SCORE}}/10</div>
      <div class="tag tag-{{PRICE_TAG}}">{{PRICE_TAG_TEXT}}</div>
    </div>
  </div>

  <!-- PROPERTY INFO CARDS -->
  <div class="info-grid">
    <div class="info-card">
      <div class="info-label">Loại nhà</div>
      <div class="info-value">{{PROPERTY_TYPE}}</div>
    </div>
    <div class="info-card">
      <div class="info-label">Phòng ngủ</div>
      <div class="info-value">{{BEDROOMS}} Bedrooms</div>
    </div>
    <div class="info-card">
      <div class="info-label">Phòng tắm / Toilet</div>
      <div class="info-value">{{BATHROOMS}}</div>
    </div>
    <div class="info-card">
      <div class="info-label">Diện tích đất</div>
      <div class="info-value">{{LAND_SIZE}} m²</div>
    </div>
    <div class="info-card">
      <div class="info-label">Zoning</div>
      <div class="info-value">{{ZONING}}</div>
    </div>
    <div class="info-card">
      <div class="info-label">Median House Price (Suburb)</div>
      <div class="info-value">~${{MEDIAN_PRICE}}</div>
    </div>
    <div class="info-card">
      <div class="info-label">Tăng trưởng 12 tháng</div>
      <div class="info-value">~{{GROWTH_PERCENT}}%</div>
    </div>
    <div class="info-card">
      <div class="info-label">Median Rent (House)</div>
      <div class="info-value">${{MEDIAN_RENT}}/tuần</div>
    </div>
    <div class="info-card">
      <div class="info-label">Gross Yield (Suburb)</div>
      <div class="info-value">{{GROSS_YIELD}}</div>
    </div>
  </div>

  <!-- SECTION 1: TRAIN -->
  <div class="section">
    <h2><span class="icon icon-train">🚆</span> 1. Train &amp; Commute</h2>
    <p>{{TRAIN_INTRO_PARAGRAPH}}</p>

    <table>
      <tr><th>Phương tiện</th><th>Chi tiết</th><th>Thời gian</th></tr>
      <!-- Row per transport option -->
      <tr><td>{{TRANSPORT_ICON}} {{TRANSPORT_NAME}}</td><td>{{TRANSPORT_DETAIL}}</td><td>{{TRANSPORT_TIME}}</td></tr>
    </table>

    <div class="highlight">
      <strong>Ga gần nhất:</strong> {{NEAREST_STATION}} — khoảng <strong>{{STATION_DISTANCE}}</strong>.
      {{TRAIN_HIGHLIGHT_NOTE}}
    </div>

    <ul>
      <!-- 3-5 bullet points of analysis -->
      <li>{{TRAIN_BULLET_1}}</li>
      <li>{{TRAIN_BULLET_2}}</li>
      <li>{{TRAIN_BULLET_3}}</li>
    </ul>

    <div class="section-sources">
      <h3>📎 Nguồn phần này</h3>
      <ul>
        <!-- 2-4 source links with descriptions -->
        <li><a href="{{SOURCE_URL}}" target="_blank" rel="noopener">{{SOURCE_DESCRIPTION}}</a></li>
      </ul>
    </div>
  </div>

  <!-- SECTION 2: CHO THUÊ -->
  <div class="section">
    <h2><span class="icon icon-rent">🏠</span> 2. Cho Thuê</h2>
    <p>{{RENT_INTRO_PARAGRAPH}}</p>

    <table>
      <tr><th>Nguồn</th><th>Median Rent (House)</th><th>Gross Yield</th></tr>
      <tr><td>{{RENT_SOURCE}}</td><td>{{RENT_VALUE}}</td><td>{{YIELD_VALUE}}</td></tr>
    </table>

    <div class="highlight">{{RENT_HIGHLIGHT}}</div>

    <ul>
      <li>{{RENT_BULLET_1}}</li>
      <!-- ... more bullets -->
    </ul>

    <div class="section-sources">
      <h3>📎 Nguồn phần này</h3>
      <ul>
        <li><a href="{{SOURCE_URL}}" target="_blank" rel="noopener">{{SOURCE_DESCRIPTION}}</a></li>
      </ul>
    </div>
  </div>

  <!-- SECTION 3: CRIME -->
  <div class="section">
    <h2><span class="icon icon-crime">🚨</span> 3. Crime</h2>
    <p>{{CRIME_INTRO_PARAGRAPH}}</p>

    <table>
      <tr><th>Nguồn</th><th>Nhận định</th></tr>
      <tr><td>{{CRIME_SOURCE}}</td><td>{{CRIME_ASSESSMENT}}</td></tr>
    </table>

    <div class="highlight">{{CRIME_HIGHLIGHT}}</div>

    <ul>
      <li>{{CRIME_BULLET_1}}</li>
      <!-- ... more bullets -->
    </ul>

    <div class="section-sources">
      <h3>📎 Nguồn phần này</h3>
      <ul>
        <li><a href="{{SOURCE_URL}}" target="_blank" rel="noopener">{{SOURCE_DESCRIPTION}}</a></li>
      </ul>
    </div>
  </div>

  <!-- SECTION 4: GIÁ KHU -->
  <div class="section">
    <h2><span class="icon icon-price">💰</span> 4. Giá Khu</h2>
    <p>{{PRICE_INTRO_PARAGRAPH}}</p>

    <table>
      <tr><th>Chỉ số</th><th>Giá trị</th><th>Nguồn</th></tr>
      <tr><td>Median house price (12 tháng)</td><td><strong>~${{MEDIAN_PRICE}}</strong></td><td>{{PRICE_SOURCE}}</td></tr>
      <tr><td>Annual compound growth</td><td><strong>~{{GROWTH_PERCENT}}%</strong></td><td>{{GROWTH_SOURCE}}</td></tr>
      <tr><td>Properties for sale (tháng trước)</td><td>{{FOR_SALE_COUNT}}</td><td>{{LISTING_SOURCE}}</td></tr>
      <tr><td>Properties for rent (tháng trước)</td><td>{{FOR_RENT_COUNT}}</td><td>{{LISTING_SOURCE}}</td></tr>
      <tr><td>Dân số</td><td>{{POPULATION}}</td><td>{{DEMO_SOURCE}}</td></tr>
      <tr><td>Thu nhập trung bình hộ/tuần</td><td>${{HOUSEHOLD_INCOME}}</td><td>{{INCOME_SOURCE}}</td></tr>
    </table>

    <div class="highlight">{{PRICE_HIGHLIGHT}}</div>

    <ul>
      <li>{{PRICE_BULLET_1}}</li>
      <!-- ... more bullets -->
    </ul>

    <div class="section-sources">
      <h3>📎 Nguồn phần này</h3>
      <ul>
        <li><a href="{{SOURCE_URL}}" target="_blank" rel="noopener">{{SOURCE_DESCRIPTION}}</a></li>
      </ul>
    </div>
  </div>

  <!-- CONCLUSION -->
  <div class="conclusion">
    <h2>📋 Kết Luận Tổng Thể</h2>

    <table>
      <tr><th>Tiêu chí</th><th>Đánh giá</th><th>Điểm</th></tr>
      <tr><td>🚆 Train / Commute</td><td>{{TRAIN_SUMMARY}}</td><td style="color:var({{TRAIN_COLOR}});font-weight:700;">{{TRAIN_SCORE}}/10</td></tr>
      <tr><td>🏠 Cho thuê</td><td>{{RENT_SUMMARY}}</td><td style="color:var({{RENT_COLOR}});font-weight:700;">{{RENT_SCORE}}/10</td></tr>
      <tr><td>🚨 Crime</td><td>{{CRIME_SUMMARY}}</td><td style="color:var({{CRIME_COLOR}});font-weight:700;">{{CRIME_SCORE}}/10</td></tr>
      <tr><td>💰 Giá khu</td><td>{{PRICE_SUMMARY}}</td><td style="color:var({{PRICE_COLOR}});font-weight:700;">{{PRICE_SCORE}}/10</td></tr>
    </table>

    <div class="pro-con">
      <div class="pro">
        <h3>✅ Hợp nếu bạn ưu tiên</h3>
        <ul>
          <li>{{PRO_1}}</li>
          <li>{{PRO_2}}</li>
          <li>{{PRO_3}}</li>
          <li>{{PRO_4}}</li>
        </ul>
      </div>
      <div class="con">
        <h3>❌ Không hợp nếu bạn ưu tiên</h3>
        <ul>
          <li>{{CON_1}}</li>
          <li>{{CON_2}}</li>
          <li>{{CON_3}}</li>
          <li>{{CON_4}}</li>
        </ul>
      </div>
    </div>

    <div class="highlight" style="margin-top:1.5rem;">
      <strong>Chốt 1 dòng:</strong> {{ONE_LINE_CONCLUSION}}
    </div>
  </div>

  <div class="footer">
    Báo cáo tự động tạo bởi PerthHouses Workspace &bull; Dữ liệu cập nhật tại thời điểm {{TODAY_DD/MM/YYYY}} &bull; Chỉ mang tính tham khảo, không phải lời khuyên tài chính.
  </div>

</div>
</body>
</html>
```

---

## CRITICAL RULES

1. **Language**: ALL report content must be in **Vietnamese**. Field labels, analysis bullets, highlights, conclusion — everything Vietnamese. Only keep English for proper nouns (station names, source site names, suburb names).

2. **Images MUST be embedded as base64**: No external `<img src="https://...">` URLs. All images must use `data:image/jpeg;base64,...` format so the HTML file works offline and when shared.

3. **Per-section sources**: Each analysis section (Train, Rent, Crime, Price) must have its own `section-sources` block with clickable links and short descriptions of what each source provides.

4. **Scoring color mapping**:
   - Score 1–3 → `color: var(--bad)` + `tag-bad`
   - Score 4–5 → `color: var(--warn)` + `tag-warn`
   - Score 6–7 → `color: var(--good)` + `tag-good`
   - Score 8–10 → `color: var(--good)` + `tag-good`

5. **Image fetching fallback chain**: property.com.au → homely.com.au → realestate.com.au → domain.com.au → agency site. Download images, convert to base64, embed in HTML.

6. **Data accuracy**: Use actual data from sources. If a data point cannot be verified, mark it with `~` (approximate) and note the source. Never fabricate statistics.

7. **Self-contained HTML**: The output file must work as a standalone HTML file — no external CSS, JS, or image dependencies.

8. **Filename convention**: `Phân_Tích_` + address slug (number + street, underscores) + `.html`

---

## EXECUTION CHECKLIST

When executing this prompt, follow these steps and confirm each:

- [ ] Resolved property.com.au URL for the address
- [ ] Extracted property details (type, beds, baths, land size, zoning, price)
- [ ] Fetched and converted images to base64 (all available, up to ~30)
- [ ] Researched Train & Commute data with sources
- [ ] Researched Rental data with sources
- [ ] Researched Crime data with sources
- [ ] Researched Suburb Pricing data with sources
- [ ] Scored all 4 criteria (X/10) with justification
- [ ] Generated HTML file with all sections populated
- [ ] Verified HTML has no errors
- [ ] Verified all images are embedded as base64 (no external URLs)
- [ ] Verified file saved as `Phân_Tích_{{ADDRESS_SLUG}}.html`
