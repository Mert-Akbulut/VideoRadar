# Uzman Rubriği: Haber, Medya, Blog ve Gündem İçerikleri (`news_media`)

Bu rubrik haber siteleri, teknoloji/ekonomi/gündem makaleleri, basın açıklamaları, sosyal medya haber gönderileri ve ekran görüntüsü olarak paylaşılan haberler için uygulanır.

## 1. Canlı Doğrulama Kontrol Listesi
Her haber/makale içeriği için canlı kaynaklardan (`search_web`, `fetch`) şu 5 ekseni denetle:

1. **Başlık vs. İçerik Uyumu (Clickbait & Çarpıtma):**
   - Başlıkta kesin bir gerçek veya şok gelişme gibi sunulan iddia, metnin gövdesinde *"iddiaya göre", "olabilir", "henüz doğrulanmadı"* şeklinde yumuşatılıyor mu?
   - Başlık, asıl olayın kapsamını, rakamını veya sorumluluğunu çarpıtıyor mu?
2. **Birincil Kaynak Zinciri:**
   - Haberin dayandığı somut birincil kaynak (resmi kurum duyurusu, yasa/kararname metni, şirket blogu, mahkeme kaydı, hakemli çalışma, orijinal röportaj veya veri seti) var mı?
   - Yoksa başka bir haber sitesinden/sosyal medya hesabından kaynak göstermeden kopyalanmış döngüsel (circular reporting) veya dedikodu haber mi?
3. **Tarih ve Bağlam Kontrolü:**
   - Olayın gerçek tarihi ile haberin yayın tarihi örtüşüyor mu? Eski bir olay, eski fotoğraf/video veya başka bir ülkeye/döneme ait istatistik yeniymiş gibi mi sunuluyor?
   - Alıntılar bağlamından koparılıp anlamı değiştirilmiş mi?
4. **En Az 2 Bağımsız Güvenilir Kaynaktan Çapraz Doğrulama:**
   - Ana iddiayı **en az iki bağımsız, güvenilir kaynak** (örn. uluslararası/ulusal muteber ajanslar, resmi duyurular, doğrudan kurum sayfaları, uzman yayınlar) ile karşılaştır.
   - Çapraz kaynaklar arasında çelişen rakam veya tarih varsa açıkça belirt; tek bir doğrulanmamış kaynağa dayanıyorsa `Doğrulanamadı` veya `Kısmen Doğru` olarak işaretle.
5. **Duygu Sömürüsü, Korku Pazarlaması ve Gizli PR / Advertorial:**
   - Öfke/korku tetikleyici (rage-bait) dil kullanılıyor mu?
   - Haber formatında gizlenmiş marka tanıtımı (advertorial / basın bülteni kopyası), siyasi/ticari lobi yönlendirmesi veya şeffaf olmayan çıkar ilişkisi var mı?

## 2. `domainDetails`, Sade Dil ve Somut Aksiyon
Her `news_media` öğesi/konusu için `domainDetails` içine şunları **sade, jargonsuz Türkçe** ile yaz:
- `headlineMatch` (`Uyumlu` / `Kısmen Abartılı` / `Clickbait - Çarpıtma`),
- `primarySourceChain` (birincil kaynak bulunduysa kısa adı, yoksa `Bulunamadı - İkincil/Dedikodu`),
- `crossCheckedSourcesCount` (bağımsız teyit edilen kaynak sayısı, tam sayı),
- `contextDateIntegrity` (`Güncel ve Bağlamında` / `Eksik Bağlam` / `Eski Olay - Yanıltıcı Tarih`),
- `prOrEmotionalFraming` (`Yok` / `Duygusal Dil` / `Gizli PR / Bülten Kopyası` / `Öfke Odaklı Başlık`).
- `shouldInstallNote` içine haberin kullanıcı için somut aksiyon gerektirip gerektirmediğini tek cümleyle yaz (ör. *"Bilgisayarında zaten bu sürüm var, ekstra kurulum gerekmez; sadece yeni projelerinde bu yerleşik özellikleri kullanabilirsin"*).
- `steps[]` maddelerinin başına `"Adım 1:"` yazma; teknik bir uygulama önerisi varsa `agentActionPrompt` alanına Antigravity CLI için hazır Türkçe görev cümlesi ekle (yoksa `null`).
- `setupConflict` alanını `null` bırak.

## 3. Kırmızı Bayraklar
- "Son dakika şok gelişme", "Herkes bunu konuşuyor", "Büyük skandal" gibi başlıklarla kaynak göstermeden kesin hüküm verme.
- Birincil kaynak linki vermeyip yalnızca isimsiz "sosyal medya kullanıcıları" veya "kulis bilgisi" ifadelerine dayanma.
- Şirket basın bültenini hiçbir bağımsız teyit veya eleştirel soru olmadan birebir haberleştirmek.
