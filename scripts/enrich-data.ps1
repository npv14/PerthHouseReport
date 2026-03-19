# Enrich perth_links_extract.json and .csv from Marangaroo.txt analysis
$jsonPath = "$PSScriptRoot\..\output\perth_links_extract.json"
$csvPath  = "$PSScriptRoot\..\output\perth_links_extract.csv"

$jsonText = [System.IO.File]::ReadAllText($jsonPath, [System.Text.Encoding]::UTF8)
$json = $jsonText | ConvertFrom-Json

$beforeCount = ([regex]::Matches($jsonText, [regex]::Escape("Chưa rõ"))).Count
Write-Host "Before enrichment: $beforeCount 'Chua ro' fields"

# --- Record 1: 332 Marangaroo Drive, Koondoola ---
$r = $json[0]
$r.type = "House"
$r.'distance toCBD' = "~17km"
$r.bedrooms = "5"
$r.parking = "workshop"
$r.landSize = "692 sqm"
$r.'near train' = "Warwick Station ~4km, Joondalup Line"
$r.'rent potental' = "Khá tốt - 5 bed + đất lớn + phù hợp gia đình đông người, dễ cho thuê"
$r.'rent estimate' = "`$635/tuần (median suburb)"
$r.crime = "Dưới trung bình - Koondoola trong nhóm suburb cần xem kỹ crime"
$r.advantage = "Dễ cho thuê (5 bed); Block đất lớn 692 sqm; Có upside đất/zoning R40; Chấp nhận suburb quality trung bình yếu"
$r.disadvantage = "Gần train yếu; Tenant quality không cao; Crime yếu; Owner-occupier resale không đẹp"
$r.DecisionAndWhy = "Train: yếu | Thuê: khá tốt | Crime: yếu | Giá khu: còn workable, nhưng phải mua đúng giá"

# --- Record 2: 50 Goldsworthy Entrance, Alexander Heights ---
$r = $json[1]
$r.type = "House"
$r.'distance toCBD' = "~17km (17 phút lái xe)"
$r.'rent potental' = "Khá - yield 3.7-4.8%, suburb 82% owner-occupier, ổn định nhưng rental demand không quá mạnh"
$r.'rent estimate' = "`$600-650/tuần"
$r.'near train' = "Warwick Station ~3.5km, Joondalup Line, lái xe 5 phút"
$r.crime = "10/100 safe - break-in thấp hơn 53.5% so với WA, crime giảm 20.61% yoy"
$r.advantage = "Khu gia đình ổn định 82% chủ nhà; An ninh tốt rank 10/100; Commute bus 35 phút vào CBD; Capital gain mạnh 11.8%/năm"
$r.disadvantage = "Không gần ga train walking distance; Yield chỉ 3.7-4.8%; Entry price cao median `$830k; Growth có thể đã gần đỉnh"
$r.DecisionAndWhy = "Train: trung bình | Thuê: khá tốt | Crime: khá tốt | Giá khu: khá tốt"

# --- Record 3: 15 Bougainvillea Court, Marangaroo ---
$r = $json[2]
$r.type = "House"
$r.'distance toCBD' = "~17km (17 phút lái xe)"
# bedrooms: input says 3-4 bed (conflicting sources), scraped 3 is OK
# bathrooms: 2 bath from input, but scraped 1 — fix to 2
$r.bathrooms = "2"
# parking: 6 car spaces — already correct from scrape
$r.'near train' = "Warwick Station ~3-4km, Joondalup Line"
$r.'rent potental' = "Khá tốt - yield 4.59%, demand tốt vì dân số lớn 10k+, ít nhà cho thuê"
$r.'rent estimate' = "`$650-720/tuần"
$r.crime = "15/100 relatively safe - crime giảm 1.79% yoy, violent crime thấp hơn 49.2% so với WA"
$r.advantage = "Nhà 6 car spaces (hiếm); Suburb an toàn hơn Koondoola rank 15/100; Rental demand tốt chỉ 9 listings; Growth mạnh 105% trong 5 năm"
$r.disadvantage = "Không gần ga train walking distance; Yield chỉ 4.59%; Entry price cao median `$850k; Growth có thể đã gần đỉnh"
$r.DecisionAndWhy = "Train: trung bình | Thuê: khá tốt | Crime: khá tốt | Giá khu: khá tốt"

# --- Record 4: 6B Chisholm Way, Balga ---
$r = $json[3]
$r.type = "Villa"
$r.'distance toCBD' = "~13km (13 phút lái xe)"
# price: scraped $796k — input says asking $739k. Fix.
$r.price = "`$739,000"
$r.'near train' = "Warwick Station, cần bus 975, không walking distance"
$r.'rent potental' = "Tốt - yield 5.07%, đã có tenant sẵn đến 01/2027 trả `$720/tuần"
$r.'rent estimate' = "`$720/tuần (tenant hiện tại)"
$r.crime = "43/100 relatively unsafe - 145.70 crimes/1000 người, nhưng crime giảm 9.05% yoy"
$r.advantage = "Đầu tư có tenant sẵn ngày 1 `$720/tuần đến 01/2027; Yield cao trên 5%; Entry point thấp `$739k; Gần CBD hơn chỉ 13km"
$r.disadvantage = "Suburb không an toàn rank 43/100; Villa 187m² không có đất lớn subdivision; Không gần ga train; Balga trong Top 10 Unsafe Suburbs Perth"
$r.DecisionAndWhy = "Train: trung bình | Thuê: tốt | Crime: yếu | Giá khu: khá tốt"

# --- Record 5: 10/23 Cromwell Road, Alexander Heights ---
$r = $json[4]
$r.type = "Villa"
$r.'distance toCBD' = "~17km (17 phút lái xe)"
# price: scraped $754k — input says Expressions of Interest, estimate $500-600k. Fix.
$r.price = "`$500,000-600,000 (ước lượng)"
$r.'near train' = "Warwick Station ~3.5km, Joondalup Line, lái xe 5 phút"
$r.'rent potental' = "Trung bình - villa 3/1 chỉ 1 bath hạn chế, strata `$520/quý ăn vào yield"
$r.'rent estimate' = "`$500-550/tuần"
$r.crime = "10/100 rất an toàn - violent crime 1 in 165, crime giảm 20.61% yoy"
$r.advantage = "Suburb an toàn top đầu rank 10/100; Low maintenance strata lo bên ngoài; Entry price thấp hơn house; 85% owner-occupier ổn định"
$r.disadvantage = "Villa tăng giá chậm hơn house; Strata `$2,080/năm ăn vào yield; Chỉ 1 bath hạn chế rent; Built 1988 có thể cần sửa chữa"
$r.DecisionAndWhy = "Train: trung bình | Thuê: trung bình | Crime: tốt | Giá khu: khá tốt"

# --- Record 6: 17A Corrigan Way, Greenwood ---
$r = $json[5]
$r.type = "Duplex"
$r.'distance toCBD' = "~15km (15 phút lái xe)"
# price: scraped $800k — input says sold $680k. Fix.
$r.price = "`$680,000 (sold)"
$r.landSize = "379 m²"
$r.'near train' = "Greenwood Station ~1.5-2km, Joondalup Line, walking distance, 13 phút vào CBD"
$r.'rent potental' = "Khá tốt - yield 4.2-4.6% gross, không strata, freehold, gần train"
$r.'rent estimate' = "`$550-600/tuần"
$r.crime = "13/100 relatively safe - violent crime giảm 39.6%, suburb bao quanh bởi premium suburbs"
$r.advantage = "Gần train station walking distance 13 phút vào CBD; Entry `$680k trong suburb median `$938k; An toàn rank 13/100; Freehold no strata double brick"
$r.disadvantage = "Yield chỉ 4.2-4.6%; Original condition cần reno; Đất nhỏ 379m² duplex không chia được; Đã sold 08/2025"
$r.DecisionAndWhy = "Train: tốt | Thuê: khá tốt | Crime: khá tốt | Giá khu: tốt"

# --- Record 7: 14 Keeley Way, Girrawheen ---
$r = $json[6]
$r.type = "House"
$r.'distance toCBD' = "~20 phút lái xe"
# price: scraped $798k — input says mua $680k. Fix.
$r.price = "`$680,000"
$r.'near train' = "Warwick Station ~10 phút lái xe, Joondalup Line"
$r.'rent potental' = "Khá tốt - yield gần 5% gross, fully renovated 3/2 nên tenant demand cao"
$r.'rent estimate' = "`$650-700/tuần"
$r.crime = "34/100 relatively unsafe - break-ins tăng 39.6%, 1 homicide 2024, crime gần không cải thiện"
$r.advantage = "Fully renovated sẵn không cần reno; Yield gần 5% gross; Entry dưới median `$680k vs `$741k; Suburb đang tăng 17.4% còn gap lớn với AH"
$r.disadvantage = "Crime rank 34/100 tệ break-ins tăng 39.6%; Không gần train 10 phút lái xe; Đất nhỏ 327m² sau subdivision; Suburb bình dân crime cao"
$r.DecisionAndWhy = "Train: trung bình | Thuê: khá tốt | Crime: yếu | Giá khu: khá tốt"

# --- Write enriched JSON ---
$enrichedJson = $json | ConvertTo-Json -Depth 10
[System.IO.File]::WriteAllText($jsonPath, $enrichedJson, [System.Text.Encoding]::UTF8)

# --- Write enriched CSV ---
$header = "Id,url,type,distance toCBD,Address,suburb,Distance,price,bedrooms,bathrooms,parking,landSize,near train,rent potental,rent estimate,crime,advantage,disadvantage,spectial,DecisionAndWhy"
$csvLines = New-Object System.Collections.Generic.List[string]
$csvLines.Add($header)

function CsvEscape($val) {
    $s = "$val"
    if ($s -match '[,"\n]') { return '"' + ($s -replace '"','""') + '"' }
    return $s
}

foreach ($item in $json) {
    $fields = @(
        $item.Id,
        $item.url,
        $item.type,
        $item.'distance toCBD',
        $item.Address,
        $item.suburb,
        $item.Distance,
        $item.price,
        $item.bedrooms,
        $item.bathrooms,
        $item.parking,
        $item.landSize,
        $item.'near train',
        $item.'rent potental',
        $item.'rent estimate',
        $item.crime,
        $item.advantage,
        $item.disadvantage,
        $item.spectial,
        $item.DecisionAndWhy
    )
    $csvLines.Add(($fields | ForEach-Object { CsvEscape $_ }) -join ',')
}

[System.IO.File]::WriteAllLines($csvPath, $csvLines, [System.Text.Encoding]::UTF8)

# --- Report ---
$afterText = [System.IO.File]::ReadAllText($jsonPath, [System.Text.Encoding]::UTF8)
$afterCount = ([regex]::Matches($afterText, [regex]::Escape("Chưa rõ"))).Count
$updated = $beforeCount - $afterCount
Write-Host "After enrichment: $afterCount 'Chua ro' fields"
Write-Host "Fields updated: $updated"
Write-Host "JSON written: $jsonPath"
Write-Host "CSV written: $csvPath"
