# Uzman Rubriği: Yazılım, AI, MCP, CLI ve Geliştirici Araçları (`tech_ai`)

Bu rubrik yalnızca yazılım araçları, yapay zeka modelleri/ajanları, MCP sunucuları, CLI araçları, IDE eklentileri ve kütüphaneler için uygulanır.

## 1. Canlı Doğrulama Kontrol Listesi
Her bahsedilen veya ekranda görünen araç/depo için şunları canlı araçlarla (`github`, `context7`, `fetch`, `search_web`) doğrula:
1. **GitHub / Proje Sağlığı:**
   - Depo gerçekten var mı, resmi sahibi kim, arşivlenmiş mi?
   - Yıldız sayısı, son commit tarihi, son sürüm (release) ve açık kritik bug/güvenlik issue'ları.
   - Videoda iddia edilen özellik gerçekten o repoda mı yoksa farklı bir fork/ücretli SaaS ürününde mi?
2. **Lisans ve Gerçek Maliyet:**
   - Açık kaynak lisansı (MIT, Apache-2.0, GPL, BSL/kaynak-mevcut vb.) ticari kullanıma izin veriyor mu?
   - "Tamamen ücretsiz" denilen araç gerçekte ücretli API anahtarı, bulut aboneliği veya kredi duvarı gerektiriyor mu?
3. **Sistem Kaynağı, RAM ve Token / Bağlam Yükü:**
   - Yerel model/araç ise tahmini RAM/VRAM/disk ihtiyacı nedir?
   - Bir **MCP sunucusu, skill veya eklenti** ise bağlam penceresine kaç araç/token şeması enjekte ediyor? Bağlam şişirme riski var mı?
4. **Windows 11 Uyumu:**
   - Native Windows desteği var mı, yoksa gizli WSL/Docker/macOS-only/Homebrew/bash bağımlılığı mı barındırıyor?
   - Python/Node sürüm kısıtları veya derleme (C++ Build Tools / native DLL) riski var mı?
5. **Güvenlik ve Gizlilik:**
   - `curl | sh`, doğrulanmamış binary, geniş dosya/shell erişimi, telemetri veya kaynak kodu üçüncü parti sunucuya gönderme riski var mı?

## 2. Yerel Kurulum Çakışma Kontrolü (`~/.gemini/config/`)
**Zorunlu Adım:** Araç bir AI skill, rule, plugin, MCP sunucusu veya geliştirici iş akışı ise kullanıcının mevcut kurulumunu kontrol et:
- `~/.gemini/config/mcp_config.json` (mevcut MCP sunucuları)
- `~/.gemini/config/skills/` (mevcut beceriler)
- `~/.gemini/config/plugins/` (mevcut eklentiler)
- `~/.gemini/config/rules/` (mevcut global kurallar)

Her `items[]` öğesi için `setupConflict` alanını doldur:
```json
"setupConflict": {
  "hasConflict": true,
  "severity": "Bilgi | Düşük | Orta | Yüksek",
  "existingComponents": ["mcp:context7", "skill:seo-audit"],
  "summary": "Aynı işlevi gören mevcut araç/MCP/beceri zaten kurulu veya port/kural çakışması yaratır.",
  "recommendation": "Kurma / Mevcut kurulumu koru / Yalnızca şu senaryoda ekle"
}
```
Çakışma yoksa:
```json
"setupConflict": {
  "hasConflict": false,
  "severity": "Bilgi",
  "existingComponents": [],
  "summary": "Mevcut ~/.gemini/config/ kurulumuyla doğrudan çakışma tespit edilmedi.",
  "recommendation": "İhtiyaca göre güvenle denenebilir."
}
```

## 3. `domainDetails`, Sade Dil ve AGY Görev Komutu
Her `tech_ai` öğesinde `domainDetails` içine doğrulanmış verileri **sade Türkçe** ile ekle (zorunlu teknik terim varsa parantez içinde 3–5 kelimelik günlük karşılığını yaz):
- `license`, `pricingModel`, `githubStars`, `lastCommit`, `windowsSupport` (`Tam` / `Ek Araç Gerekli` / `Sorunlu` / `Bilinmiyor`), `resourceFootprint` (RAM/disk/token yükü).
- `shouldInstallNote`: Tek cümlede net karar yaz (*"Sende zaten kurulu, ekstra kurmana gerek yok"* veya *"Mevcut Playwright ile çakışır; sadece çok uzun tarayıcı otomasyonlarında CLI olarak dene"*).
- `steps[]`: Maddelerin başına `"Adım 1:"` veya numara **yazma**; sade ve doğrudan aksiyon cümleleri yaz.
- `commands[]`: Yalnızca **doğrulanmış, güncel, Windows PowerShell uyumlu** kurulum ve ilk çalıştırma komutlarını koy.
- `agentActionPrompt`: Kullanıcının tek tıkla kopyalayıp Antigravity CLI'a yapıştırabileceği, mevcut kurulumuyla çakışmayan net bir Türkçe uygulama komutu yaz (ör. *"Bu aracı mevcut MCP kurulumumla çakışmadan sadece komut satırı aracı olarak bilgisayarıma kur ve kısa bir test yap"*).

## 4. Kırmızı Bayraklar (Hype / Clickbait Sinyalleri)
- "Artık yazılımcılara gerek yok / 100x hız / Cursor-Claude-ChatGPT öldü" gibi ölçüsüz başlıklar.
- Benchmark karşılaştırması veya kaynak repo göstermeden yalnızca hızlandırılmış demo gösterme.
- Yeni çıkmış, yıldızı yapay/düşük veya bakımsız repoyu "sektör standardı" gibi sunma.
