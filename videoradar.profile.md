# VideoRadar Kişisel Değerlendirme Profili (`videoradar.profile.md`)

Bu dosya, VideoRadar analizlerinin **"Senin İçin Faydalı (1–10)"** skorunu hesaplarken baz aldığı kişisel bağlamını tanımlar. İstediğin zaman bu dosyayı doğrudan veya Web Paneli → **Profilim** sekmesinden güncelleyebilirsin.

---

## 1. Çalışma Ortamı ve Teknik Altyapı
- **İşletim Sistemi:** Windows 11 (x64), Windows PowerShell 5.1
- **Çalışma Zamanları:** Node.js v24 (`npm` / `npx`), `uv` / `uvx`, `ffmpeg` (yerleşik `whisper.cpp`), `yt-dlp`, NVIDIA GPU
- **Ana AI Çalışma Ortamı:** Antigravity CLI (`agy`) + yerel beceri/MCP ekosistemi
- **Mevcut `~/.gemini/config/` Kurulumu:**
  - Aktif MCP sunucuları: `context7`, `playwright` (`@playwright/mcp`), `github`, `sequential-thinking`, `memory`, `serena`, `fetch` (`mcp-server-fetch`), `semgrep`
  - Yerel beceriler (`skills/`) ve eklentiler (`plugins/`): kod inceleme, hata ayıklama, UI tasarım, SEO, Android CLI, Chrome DevTools eklentisi

## 2. Öncelikler, Dil Tercihi ve Faydalılık Kriterleri
Bir video, haber, makale veya araç şu ölçütlere göre değerlendirilir:
1. **Sade Dil ve Somut Örnek:** Tüm açıklamalar gereksiz teknik jargon olmadan günlük anlaşılır Türkçe ile yazılmalı; *"Web sitesi, oyun, otomasyon veya günlük iş akışında tam olarak şu işine yarar"* şeklinde somut örneğe bağlanmalıdır.
2. **Pratik Uygulanabilirlik:** Hemen denenebilir, somut iş/karar değeri üreten veya tek komutla Antigravity'ye yaptırılabilecek içerikler yüksek puan alır; teorik hype veya yüzeysel tekrarlar düşük puan alır.
3. **Zaman ve Maliyet Verimliliği:** Gerçek zaman tasarrufu sağlayan, gizli abonelik/API maliyet tuzağı barındırmayan çözümler öne çıkar.
4. **Kurulum Çakışması ve Bağlam/Token Yükü:** Mevcut `~/.gemini/config/` kurulumunda zaten aynı işi yapan araç/MCP varsa veya bağlam penceresini gereksiz şişiriyorsa fayda skoru düşürülür.
5. **Windows 11 Uyumu:** Ekstra zahmet olmadan doğrudan Windows'ta çalışan araçlar tercih edilir; yalnızca macOS/Linux gerektiren veya ağır kurulum sürtünmesi çıkaran araçların skoru düşer.
6. **Karar ve Bilgi Değeri (Haber / Finans / Sağlık / Genel):** Günlük hayata, teknoloji kararlarına, finansal/hukuki farkındalığa veya gerçek bilgi birikimine net katkı sağlayan doğrulanmış içerikler yüksek puan alır; clickbait, dedikodu veya zamanaşımına uğramış içerikler düşük puan alır.

## 3. Skorlama Ölçeği (`usefulnessScore` & `usefulnessLabel`)
- **8–10 → `Yüksek Fayda`:** Doğrudan uygulanabilir, mevcut kurulumu tamamlıyor veya önemli bir karar/farkındalık sağlıyor.
- **5–7 → `Koşullu Fayda`:** İyi fikir veya araç, ancak mevcut kurulumla kısmen örtüşüyor, belirli senaryolarda mantıklı ya da ek doğrulama/maliyet gerektiriyor.
- **3–4 → `Düşük Fayda`:** Katma değeri sınırlı, mevcut araçların gerisinde, gereğinden fazla zaman/kurulum zahmeti istiyor veya yüzeysel.
- **1–2 → `Senin İçin Gereksiz`:** Çakışan/tekrar eden araç, clickbait/yanıltıcı içerik, uyumsuz platform veya zaman kaybı.
