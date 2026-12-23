# VideoRadar

Link: https://childhood-shingle-gibberish.ngrok-free.dev
Hazırlayan: Mert Akbulut

## Fikir

VideoRadar, sosyal medyada karşılaşılan teknik videoları, Instagram kaydırmalı gönderilerini (slayt), haber/makale bağlantılarını ve yerel video dosyalarını bilgisayarda ön işleyip canlı kaynaklardan doğrulayan yerel bir analiz stüdyosudur. Günlük akışta "mutlaka kur", "ezber bozan araç" gibi başlıklarla paylaşılan içerikleri tek tek denemeye vakti olmayan geliştiriciler ve araştırmacılar için tasarlandı. Standart özetleme araçlarından farkı, videodaki iddiaları hem dış kaynaklardan doğrulaması hem de kullanıcının kendi çalışma ortamına (`videoradar.profile.md`) ve geçmiş kararlarına (`data/user-notes.json`) göre ayrı bir fayda puanı üretmesidir.

## İmza etkileşimi

Projenin merkezinde **çift skorlu doğrulama** ve **canlı SSE işlem hattı + Kütüphane Sohbeti** birlikte çalışır:

- **Canlı 4 aşamalı işlem hattı (`GET /api/events`):** Kullanıcı bir veya birden fazla URL'yi yapıştırdığında (ya da yer imi kısayolu `/quick-add` ve Telegram botu üzerinden gönderdiğinde) sunucu işi kuyruğa alır; indirme, transkript (altyazı veya yerel `ffmpeg-whisper`), kilit kare/iletişim sayfası çıkarımı ve canlı doğrulama aşamalarını Server-Sent Events (`job` ve `refresh` olayları) üzerinden sayfa yenilemeden canlı işlem şeridine aktarır.
- **Çift skorlu raporlama:** `.agents/skills/video-factcheck` becerisi, içeriğin türüne göre üç rubrikten (`tech_ai`, `news_media`, `general_claim`) yalnızca ilgili olanı yükler. Her kayıt için birbirinden bağımsız iki puan üretir: **Gerçeklik (`credibilityScore`, 1–10)** ve **Senin İçin Faydalı (`usefulnessScore`, 1–10)**. Öğeler `installable_tool`, `project_practice` veya `info_only` olarak sınıflandırılır; ortamda zaten kurulu veya daha önce "İşe Yaramadı" diye elenmiş araçlar karar notuna yansıtılır.
- **Kütüphane Sohbeti (`POST /api/library/chat`, `data/library-chats.json`):** Biriken tüm raporlar ve araç kataloğu üzerinde çok turlu sohbet oturumları açılır. Yanıtlar yalnızca arşivdeki doğrulanmış kayıtlara dayanır ve ilgili araç/raporlara doğrudan referans (`referencedItems`) verir.

## Görsel dil

Uzun süre okuma ve filtreleme yapılan bir analiz paneli olduğu için yoğun görsel efektler yerine düşük parlamalı, yüksek okunurluklu iki temalı bir arayüz kuruldu: **Açık tema (`bento`)** sıcak taş tonlarında kağıt hissi verir; **Koyu tema (`precision`)** ise yüksek kontrastlı, projektör ve gece kullanımına uygun soğuk koyu yüzeyler kullanır.

- **Yazı tipleri (`web/public/styles.css` ve `web/public/index.html`):** Başlık ve gövde metinlerinde `Geist` (`--font-display`, `--font-body`); skorlar, zaman damgaları, komutlar ve sayaçlarda hizalı rakamlarla (`tabular-nums`) `JetBrains Mono` (`--font-mono`).
- **Açık tema renkleri (`[data-theme="light"]`):** Tuval `#ECECE8`, yüzey/kart `#F8F8F5`, kenar çubuğu `#E4E4DF`, birincil metin `#18181B`, ikincil metin `#4B5563`, vurgu `#0052CC` (hover `#0043A8`), durum renkleri başarı `#047857`, uyarı `#B45309`, abartı `#C2410C`, hata/risk `#B91C1C`, "Bakacağım" etiketi `#7E22CE`.
- **Koyu tema renkleri (`[data-theme="dark"]`):** Tuval `#0B0C10`, yüzey `#13151D`, kart `#141720`, kenar çubuğu `#0F1117`, birincil metin `#F4F6FA`, ikincil metin `#BCC3D2`, vurgu `#505BD8` (vurgu çubuğu `#7A86FF`), durum renkleri başarı `#22C55E`, uyarı `#F59E0B`, abartı `#F97316`, hata/risk `#EF4444`, bilgi/okunmadı `#636FF2`, "Bakacağım" etiketi `#C084FC`.
- **Görsel ve ikon yaklaşımı:** Projede yapay zekâ ile üretilmiş hiçbir görsel veya harici ikon paketi kullanılmadı. Marka logosu (radar simgesi), favicon ve tüm arayüz ikonları `web/public/index.html` ile `web/public/app.js` içinde gömülü çizgisel SVG (`24×24`, `stroke-width="1.5"`) olarak yazıldı; rapor kartlarındaki tek görseller analiz edilen videolardan `ffmpeg` ile çıkarılan kilit kareler ve iletişim sayfasıdır (`contact_sheet.jpg`).

## Teknolojiler ve kütüphaneler

**Node.js bağımlılıkları (`package.json`):**

- **Node.js `>=20.0.0` (ESM):** Çerçevesiz yerel HTTP/SSE sunucusu (`web/server.mjs`), CLI yönlendiricisi (`scripts/extract.mjs`) ve yerleşik `node --test` birim/entegrasyon testleri.
- **`@mozilla/readability` (`^0.6.0`):** Haber, blog ve teknik makale HTML'lerinden ana metni, başlığı ve yazar bilgisini ayıklar (`scripts/lib/article.mjs`).
- **`linkedom` (`^0.18.15`):** Tarayıcı başlatmadan hafif DOM ağacı oluşturarak `@mozilla/readability` ayrıştırmasını çalıştırır.
- **`playwright-core` (`^1.65.2`):** İstemci tarafında işlenen makale sayfaları ve oturum/slayt gerektiren Instagram gönderileri için tarayıcı yedeği sağlar.

**Dış CLI ve sistem araçları:**

- **`yt-dlp`:** YouTube, Instagram, TikTok, X vb. platformlardan video, metadata, altyazı ve üst yorumları indirir (`scripts/lib/media.mjs`).
- **`ffmpeg` ve `ffprobe`:** Sahne değişimi tabanlı kilit kare ve iletişim sayfası (`contact_sheet.jpg`) üretir; yerleşik `whisper.cpp` filtresi (`ffmpeg-whisper`, varsayılan model `ggml-large-v3-turbo-q5_0.bin`) ile yerel ses-metin dönüşümü yapar.
- **`gallery-dl` / `uvx` (opsiyonel):** Instagram çoklu slayt (carousel) gönderilerini indirir (`scripts/lib/instagram-carousel.mjs`).
- **Antigravity CLI (`agy`, opsiyonel):** 4. aşama canlı doğrulama görevlerini (`.agents/skills/video-factcheck`) ve Kütüphane Sohbeti yanıtlarını yürütür.
- **OpenAI-uyumlu ASR API & Telegram Bot API (opsiyonel):** Yerel Whisper yerine bulut ASR (varsayılan şablon Groq `whisper-large-v3-turbo`) ve telefondan uzaktan link paylaşımı/bildirim desteği sunar.

## Yapay zekâ ile nasıl çalıştım

- **Kullandığım araçlar:** Doğrulama ve Kütüphane Sohbeti motoru olarak proje içinde Antigravity CLI (`agy`) çalışır. Geliştirme sürecinde kullandığım araç ve modeller: Planlama, mimari eleştiri ve kapsam kilitli görev promptları için Gemini (Neon); çok dosyalı kodlama, hata ayıklama ve test yürütme için Antigravity CLI.
- **En çok işe yarayan 3 prompt:**
  1. **Kapsam kilitli görev promptu:** *"Yalnızca `web/public/styles.css` dosyasına dokun; koyu temada `#C084FC`, aydınlık temada `#7E22CE` olacak şekilde `--status-saved` token'ı tanımla ve tüm `is-saved` bileşenlerini buna bağla. `web/server.mjs`, `data/` ve `package.json` dosyalarına dokunma; bitişte `npm test` ve `git diff --stat` paylaş."* — Ajanın alakasız dosyalara taşmasını ve yerel arşivi bozmasını engelledi.
  2. **Önce kanıt, sonra minimum yama promptu:** *"Koda dokunmadan önce `web/server.mjs` ve `web/public/app.js` içindeki okundu takibi akışını izle; araç tıklanınca mavi noktanın neden sönmediğini dosya ve satır numarasıyla kanıtla, ardından yalnızca ilgili uç ve arayüz güncellemesini yap."* — Deneme-yanılma yamalarını önleyip tek seferde doğru çözümü verdi.
  3. **Gerçek koddan doğrulamalı rapor ve test promptu:** *"Kodda olmayan hiçbir kütüphane, font veya hex kodu uydurma; renkleri `web/public/styles.css`, bağımlılıkları `package.json` üzerinden birebir oku, `390px` mobil görünümde kırpılma ve yatay taşma kontrolünü Playwright ile doğrula."* — Halüsinasyon riskini sıfırlayıp canlıda patlayacak mobil hataları önceden yakaladı.
- **Ajanın yanlış yaptığı ve benim düzelttiğim şey:** İlk denemede **Arşiv → Araçlar** sekmesindeki "okunmadı" noktasını araca değil kaynak rapora bağladığı için bir araca tıklandığında mavi nokta sönmüyordu; ayrıca `Bakacağım` ikonu için önce mavi, sonra puan rozetleriyle karışan kehribar rengi seçti. Araç bazlı sunucu kaydı (`PUT /api/user-notes/read`) ve iki tema için ayrı mor renk token'ı (`--status-saved`) ekleterek düzelttim.
- **İlk hâlden son hâle en önemli tasarım değişikliği:** İlk tek parçalı görünüm, iki sekmeli **Radar + Arşiv (Master-Detail)** yapısına ayrıldı; canlı işlem şeridi yalnızca aktif/hatalı iş varken görünür hâle getirildi ve okunmamış rapor noktasıyla (`#0052CC` / `#636FF2`) karışmaması için "Bakacağım" kişisel durumu mor yer imi rengine (`#7E22CE` / `#C084FC`) taşındı. Böylece uzun arşiv listesinde hangi kaydın yeni, hangisinin benim tarafımdan işaretlendiği ilk bakışta ayrılır hâle geldi.
- **Yapay zekânın önerdiği ama kabul etmediğim şey:** Windows açılışında sunucuyu otomatik başlatmak için Kayıt Defteri (`HKCU\...\Run`) yönteminde ısrar edilmesi ve yalnızca tarayıcı tarafında (`localStorage`) okundu takibi önerisi. Kayıt Defteri yaklaşımı Bitdefender ATD engeline takıldığı için Windows Görev Zamanlayıcı'ya geçip eski arayüz seçeneğini sunucu tarafında (`409 Conflict`) kilitlettim; okundu bilgisini ise telefon-bilgisayar senkronizasyonu için sunucu tarafında tuttum.

## Zorluklar ve öğrendiklerim

- **Bitdefender `WinError 10013` / ATD engeli:** `yt-dlp` güncellendiğinde veya yeni kurulduğunda Windows'ta Bitdefender güvenlik duvarı / Gelişmiş Tehdit Koruması (ATD) `yt-dlp.exe` ikilisinin dış HTTPS soketlerini `PermissionError: [WinError 10013]` (`WSAEACCES`) ile kesebiliyor. `scripts/lib/media.mjs` içine `isSocketPermissionError` sınıflandırıcısı eklenerek boşuna tekrar deneme durduruldu ve kullanıcıya doğrudan güvenlik duvarı izin kuralı yönlendirmesi verildi; dış ikili bağımlılıklarda hata sınıflandırmasının ne kadar kritik olduğu görüldü.
- **GitHub Pages statik kısıtı:** GitHub Pages yalnızca statik dosyaları barındırdığı için `yt-dlp`, `ffmpeg`, yerel dosya sistemi (`data/`) ve SSE (`/api/events`) kullanan Node.js sunucusunu çalıştıramıyor. Uygulama bu nedenle yerel çalışma (`http://127.0.0.1:3050`) odağında tutuldu; statik vitrin/sunum ile gerçek çalışan yerel mimari arasındaki sınır net biçimde ayrıldı.
- **Mobil kırpılma ve erişilebilirlik taşmaları:** Dar ekranlarda `.agent-note-row` içindeki 2 satırlık `-webkit-line-clamp` ve `overflow: hidden` kuralı AGY karar notlarını yarım satırdan kırpıyordu. Sabit kırpma kaldırılarak `overflow-wrap: anywhere` ve en az `44px` dokunma hedefli aç/kapa düğmesi (`.agent-note-toggle`) uygulandı; odak halkaları ve yatay taşmalar düzeltildi.
- **Cihazlar arası senkron okundu takibi:** Okundu bilgisini yalnızca `localStorage` üzerinde tutmak masaüstü ile telefon arasında durum kopukluğu yaratıyordu. Okundu zaman damgası (`readAt`) sunucu tarafında `data/reports/<id>.json` (`PUT /api/reports/:id/read`) ve `data/user-notes.json` (`PUT /api/user-notes/read`) içine sıralı yazım kuyruğuyla kaydedildi ve SSE `refresh` olayıyla açık tüm istemcilere anlık yansıtıldı.

## Kaynaklar ve lisanslar

- **Yazı tipleri:** `web/public/index.html` içinde Google Fonts üzerinden yüklenen `Geist` (SIL Open Font License 1.1) ve `JetBrains Mono` (SIL Open Font License 1.1).
- **İkonlar ve SVG'ler:** Harici ikon kütüphanesi paketi kurulmadı; `web/public/index.html` ve `web/public/app.js` içinde gömülü (inline) çizgisel `24×24` SVG yolları ve proje içi radar logosu/favicon kullanılır.
- **Üçüncü parti paketler:** `@mozilla/readability` (Apache-2.0), `linkedom` (ISC), `playwright-core` (Apache-2.0); dış CLI araçları `yt-dlp` (Unlicense), `ffmpeg` (LGPL/GPL), `whisper.cpp` (MIT).
- **Proje lisansı:** Bu proje [MIT Lisansı](LICENSE) altında lisanslanmıştır.

Detaylı kurulum, ortam değişkenleri ve klasör yapısı için: [TECHNICAL.md](TECHNICAL.md)
