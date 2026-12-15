---
name: video-factcheck
description: >-
  VideoRadar yerel doğrulama becerisi. data/inbox/<id>/ içindeki video (meta.json,
  transcript.txt, contact_sheet.jpg) veya haber/makale/blog (content.txt) paketlerini
  analiz eder; 3 çekirdek rubrikten (tech_ai, news_media, general_claim) yalnızca
  ilgili olanı ve videoradar.profile.md profilini yükleyerek canlı kaynaklardan doğrular,
  Çift Skorlu (Gerçeklik + Senin İçin Faydalı) sade Türkçe JSON ve Markdown raporunu
  data/reports/<id>.{json,md} olarak kaydeder.
---

# VideoRadar — Hızlı ve Modüler Doğrulama Becerisi (`/video-factcheck`)

Girdi: `<id>` (opsiyonel `--mode fast` [varsayılan] veya `--mode deep`).
- Eğer girdi henüz `data/inbox/<id>/` altında işlenmemişse önce `.\extract.cmd "<girdi>"` çalıştırıp `<id>` üret.

## Hız ve Bağlam Bütçesi (Hedef: Hızlı Modda ~45–60 Saniye)
- **Başka eski raporları şablon diye okuma**, gereksiz kabuk komutu çalıştırma.
- **Paralel Okuma (1. Tur):** `data/inbox/<id>/meta.json`, içerik metni (`transcript.txt` veya `content.txt`), `videoradar.profile.md`, varsa `data/user-notes.json` (kullanıcının kişisel durum ve kısa notları) ve varsa `contact_sheet.jpg` (veya kapak görseli) dosyalarını **tek turda paralel** oku.
- **Görsel Okuma Bütçesi:**
  - **Normal video (`sourceType === "video"`):** Tüm tekil `frames/frame_XX.jpg` dosyalarını baştan açma! Önce **yalnızca `contact_sheet.jpg`** incele; küçük yazı/komut/link okunmuyorsa `fast` modunda en fazla **1–2**, `deep` modunda en fazla **2–3** hedef kare aç.
  - **Kaydırmalı Slayt (`sourceType === "carousel"` — ZORUNLU):** Slayt görsellerinin üstündeki küçük teknik yazılar, komutlar ve araç isimleri `contact_sheet.jpg` içinde okunmaz hâle gelir. Bu yüzden `sourceType === "carousel"` olduğunda **yalnızca `contact_sheet.jpg`'ye bakma**; `meta.json` içindeki `frames/slide_01.jpg` ... `frames/slide_10.jpg` (en fazla 10 slayt) tekil slayt görsellerini **doğrudan paralel olarak oku** ve `content.txt` gönderi açıklamasıyla (karışık slayt ise ek olarak `transcript.txt` ile) birleştirerek tüm iddiaları, araçları, komutları ve bağlantıları çıkar.
- **3 Çekirdek Rubrik (Yalnızca İlgili 1–2 Dosyayı Oku):**
  - `tech_ai` → Yazılım, AI aracı/modeli, MCP, CLI, kütüphane, otomasyon, siber güvenlik, donanım-yazılım araçları (`~/.gemini/config/mcp_config.json` çakışma kontrolü dahil)
  - `news_media` → Haber siteleri, medya/gündem makaleleri, basın açıklamaları, finans/sektör haberleri
  - `general_claim` → Genel bilgi, bilim/sağlık/finans iddiaları, pratik ipuçları, tüketici ürünleri
  > `.agents/skills/video-factcheck/rubrics/` klasöründen **yalnızca seçilen `<category>.md`** (ve gerekirse 1 ikincil rubrik) dosyasını oku.
- **Daha Önce İncelendi Kontrolü:** `data/reports/` klasöründeki mevcut rapor başlıklarını/ID'lerini hızlıca kontrol edip aynı `canonicalId` veya GitHub deposu daha önce incelendiyse `previouslyReviewed` alanına önceki raporun `videoId` ve kısa notunu ekle.
- **Paralel ve Sınırlı Canlı Doğrulama (2. Tur):**
  - `fast` modunda: en kritik **1–2** birincil kaynağı paralel doğrula (`search_web` / `fetch`).
  - `deep` modunda: en kritik **2–4** birincil kaynağı paralel çapraz doğrula.
- **Hızlı Kayıt (3. Tur):** `data/reports/<id>.json` ve `data/reports/<id>.md` dosyalarını **tek turda paralel** yaz.

## Zorunlu Yazım ve Sınıflandırma Kuralları
1. **Sade ve Anlaşılır Türkçe:** Gereksiz teknik jargon kullanma; zorunlu teknik terim geçerse hemen parantez içinde 3–5 kelimelik günlük Türkçe karşılığını yaz.
2. **Anlamlı Başlık (`displayTitle`):** `Video by ...` gibi ham başlıklar yerine konuyu özetleyen kısa, anlaşılır Türkçe başlık yaz.
3. **Çelişkisiz Öğe Sınıflandırması (ZORUNLU):**
   - `actionType`:
     - `"installable_tool"` → Bilgisayarda henüz yok ve gerçekten kurulabilir yeni araç / CLI / MCP
     - `"project_practice"` → Kurulum değil; kod pratiği, sunucu ayarı veya zaten mevcut dil/araç özelliği (ör. UFW ayarı, Node 24 yerleşik fetch, SSH anahtarı)
     - `"info_only"` → Genel haber/bilgi veya kullanıcının mevcut ihtiyacına uymayan araç (ör. tıp modeli MedGemma)
   - `alreadyInstalled`: `true` | `false` — **SIKI KURAL:** Yalnızca `~/.gemini/config/`, `videoradar.profile.md` veya yerel CLI ortamında (Node.js, FFmpeg, WinGet, kurulu MCP sunucuları, yerel beceriler vb.) **gerçekten kurulu olduğu kesin olan** CLI, MCP ve sistem araçları için `true` yap. Bulut hesapları (Oracle Cloud, Cloudflare, Vercel vb.), web servisleri veya bilgisayarda kurulu olduğu doğrulanmamış tahmin edilen GUI uygulamaları için **asla** `true` yapma (`false` bırak).
   - `agentNote`: En fazla **150 karakter**, **tek cümlelik** eyleme dönük kısa AGY notu. **KESİN KURAL:** Üstteki `summary` tanımını asla tekrar etme; doğrudan kullanıcının ortamına özel net bir karar, çakışma veya uyarı ver (ör. `"Sende Playwright zaten var, sadece uzun oturumda token tasarrufu gerekirse bak."`).
   - `canonicalId`: Tekrarları gruplamak için standart küçük harfli kimlik (ör. `vercel-labs/agent-browser`, `nodejs-24`, `ufw-docker`)
   - `tags`: 1–3 kısa Türkçe konu etiketi dizisi. **Yalnızca şu standart etiket setinden seç:** `"AI / MCP"`, `"Web"`, `"Bulut / Sunucu"`, `"Güvenlik"`, `"Otomasyon"`, `"Veritabanı"`, `"Oyun / Grafik"`, `"Verimlilik"`, `"Diğer"`.
4. **Çift Numara Yasağı:** `steps[]` maddelerinin başına `"Adım 1:"`, `"1."` gibi numara yazma.
5. **AGY Görevi (`agentActionPrompt`):** Yalnızca gerçekten `actionType === "installable_tool"` ve `alreadyInstalled === false` olan (ve `RİSKLİ` olmayan) araçlar için tek tıkla kopyalanabilecek hazır Türkçe Antigravity CLI görev cümlesi üret; `info_only` veya kurulum gerektirmeyen öğelerde `null` bırak.
6. **Kişisel Durum & Kısa Not Geri Beslemesi (`data/user-notes.json`):**
   - Dosya mevcutsa incelenen öğelerin `canonicalId` anahtarlarını `data/user-notes.json` ile eşleştir (`status`: `"saved" | "installed" | "rejected" | null`, `note`: kullanıcının kısa notu).
   - Kayıt `"installed"` ise ilgili öğede `alreadyInstalled: true` işaretle (`agentActionPrompt` alanını `null` bırak) ve `shouldInstallNote` ile `usefulnessReason` gerekçesinde kullanıcının bu aracı zaten kullandığını + varsa mevcut kısa notunu dikkate al.
   - Kayıt `"rejected"` ise `usefulnessScore` puanını buna göre belirgin biçimde düşür (içeriğin odağı bu elenmiş araçsa düşük fayda / senin için gereksiz bandına indir) ve `usefulnessReason` (ve ilgili öğenin `shouldInstallNote`) içinde kullanıcının bu aracı daha önce **"İşe Yaramadı"** olarak elediğini + varsa kısa notunu açıkça belirt.
   - Kayıt `"saved"` ise kullanıcının bu aracı daha önce "Bakacağım" listesine aldığını ve varsa kısa notunu karar gerekçesinde dikkate alabilirsin.
   - `data/user-notes.json` dosyasına yalnızca kullanıcı arayüzünden yazılır; analiz sırasında bu dosyayı değiştirme.

## Standart JSON Şeması (`data/reports/<id>.json`)

```json
{
  "schemaVersion": 3,
  "videoId": "<id>",
  "sourceType": "video | carousel | article",
  "analysisMode": "fast | deep",
  "analyzedAt": "<ISO-8601>",
  "rubricsUsed": ["tech_ai"],
  "displayTitle": "Kısa ve konuyu anlatan sade Türkçe başlık",
  "previouslyReviewed": [
    { "videoId": "onceki_id", "canonicalId": "vercel-labs/agent-browser", "note": "Bu araç daha önce şu raporda incelendi." }
  ],
  "video": {
    "title": "Kısa ve konuyu anlatan sade Türkçe başlık",
    "channel": "Kanal veya Site Adı",
    "siteName": "Opsiyonel site adı",
    "author": "Opsiyonel yazar",
    "publishedAt": "Opsiyonel tarih",
    "platform": "Instagram | YouTube | nodejs.org",
    "originalUrl": "https://...",
    "durationSec": null,
    "transcriptionEngine": "ffmpeg-whisper-gpu | readability-fetch | ..."
  },
  "category": "tech_ai | news_media | general_claim",
  "secondaryCategory": null,
  "credibilityScore": 7,
  "usefulnessScore": 6,
  "usefulnessLabel": "Yüksek Fayda | Koşullu Fayda | Düşük Fayda | Senin İçin Gereksiz",
  "usefulnessReason": "Web sitesi, oyun, otomasyon veya günlük iş akışında tam olarak ne işine yaradığını anlatan 1-2 sade cümle.",
  "hypeLevel": "Düşük | Orta | Yüksek | Clickbait",
  "sponsorRisk": {
    "level": "Yok | Düşük | Orta | Yüksek",
    "signals": ["Kısa sinyal"],
    "note": "Kısa açıklama"
  },
  "executiveSummary": "2 cümlelik sade, jargonsuz özet.",
  "visualFindings": [
    { "frame": "frames/frame_04.jpg (carousel için frames/slide_02.jpg)", "timestamp": "00:17 veya Slayt 2", "note": "Ekranda yakalanan somut detay" }
  ],
  "claims": [
    {
      "id": "C1",
      "claim": "Sade dille yazılmış iddia",
      "timestamp": "00:12 veya Giriş",
      "status": "Doğru | Kısmen Doğru | Abartı | Yanlış | Doğrulanamadı",
      "evidence": "Canlı kaynağa dayalı sade gerekçe",
      "sources": [{ "title": "Kısa kaynak adı", "url": "https://..." }]
    }
  ],
  "items": [
    {
      "name": "Öğe / Araç / Pratik adı",
      "canonicalId": "standart-kucuk-harf-kimlik",
      "tags": ["AI / MCP", "Otomasyon"],
      "type": "Araç | Pratik | Yöntem | Haber | Kavram",
      "actionType": "installable_tool | project_practice | info_only",
      "alreadyInstalled": false,
      "summary": "Ne işe yarar? (Somut günlük/proje örneğiyle 1-2 sade cümle)",
      "agentNote": "Maks. 150 karakter, tanımı tekrar etmeyen kullanıcıya özel tek cümle karar/uyarı",
      "verdict": "FAYDALI | KOŞULLU | GEREKSİZ | ABARTI | RİSKLİ",
      "shouldInstallNote": "Doğal, çelişkisiz karar cümlesi",
      "pros": ["Somut fayda"],
      "cons": ["Somut risk veya kısıt"],
      "useCases": ["Somut proje veya günlük kullanım örneği"],
      "steps": ["Başına 'Adım 1:' yazmadan sade aksiyon maddesi"],
      "commands": [],
      "agentActionPrompt": null,
      "links": [{ "label": "Resmi Sayfa", "url": "https://..." }],
      "domainDetails": {},
      "setupConflict": null
    }
  ]
}
```
