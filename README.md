# VideoRadar

[![CI](https://github.com/Mert-Akbulut/VideoRadar/actions/workflows/ci.yml/badge.svg)](https://github.com/Mert-Akbulut/VideoRadar/actions/workflows/ci.yml)

**VideoRadar**, video, Instagram kaydırmalı gönderi (slayt), haber/makale ve metin/görsel içeriklerini tamamen yerel olarak ön işleyen, transkript ile kilit karelerini çıkaran ve canlı doğrulama raporlarına dönüştüren modüler bir yerel analiz stüdyosudur.

## Öne Çıkan Özellikler

- **Çoklu Kaynak Ön İşleme:** YouTube, Instagram (video/Reels ve çoklu slayt), TikTok, X/Twitter, Vimeo, Twitch, Dailymotion bağlantıları; yerel video dosyaları (`.mp4`, `.mov`, `.mkv`, `.webm`, `.m4v`, `.avi`); haber/blog/makale URL'leri (`@mozilla/readability` + `linkedom` + `playwright-core` yedeği) ve doğrudan metin/görsel girdileri.
- **4 Aşamalı Canlı İşlem Hattı:**
  1. **İndirme:** `yt-dlp` (video/metadata/altyazı), `gallery-dl` / `uvx` (Instagram slayt) veya makale çıkarıcı.
  2. **Transkript:** Öncelikle mevcut altyazılar (`tr`, `en`); bulunamazsa yerel `ffmpeg-whisper` (`whisper.cpp`) veya opsiyonel OpenAI-uyumlu ASR sağlayıcısı.
  3. **Kilit Kareler:** `ffmpeg` ile sahne değişimi tabanlı kare çıkarımı ve iletişim sayfası (`contact_sheet.jpg`) üretimi (`videoradar.config.json` varsayılanı: uzun videoda en fazla 12 kare / 4×3, kısa videoda en fazla 8 kare / 4×2; yapılandırılabilir üst sınır 16 kare / 4×4); işlem bitiminde ham medya dosyaları otomatik temizlenir.
  4. **Canlı Doğrulama:** `.agents/skills/video-factcheck` becerisi, 3 alan rubriği (`tech_ai`, `news_media`, `general_claim`) ve `videoradar.profile.md` kişisel bağlamıyla çift skorlu (**Gerçeklik** + **Senin İçin Faydalı**) JSON ve Markdown raporları.
- **Yerel Web Stüdyosu:** `http://127.0.0.1:3050` üzerinde SSE destekli canlı işlem şeridi, arşiv/kanal görünümü, yer imi aracı (`/quick-add`), kişisel profil düzenleyici ve tek tıkla tekrar deneme.
- **Kütüphane Sohbeti ve Dışa Aktarım:** Biriken rapor ve araç kataloğu üzerinde oturumlu soru-cevap, kişisel durum etiketleme (`Bakacağım`, `Kurulu`, `İşe Yaramadı`) ve Markdown bilgi bankası dışa aktarımı.
- **Telegram Botu (Opsiyonel):** Uzaktan bağlantı gönderme, analiz sonucu bildirimi alma ve kütüphane sorgulama (`data/secrets.json` üzerinden yerel yapılandırma).
- **Bakım ve Sistem Sağlığı:** `yt-dlp`, `gallery-dl`/`uvx`, `ffmpeg`, ASR motoru ve `data/cookies.txt` tazelik denetimi (21 gün sınırı), panelden `yt-dlp` güncelleme, temiz ZIP yedeği ve Windows Kayıt Defteri (`HKCU\...\Run`) başlangıç kaydı yönetimi.

## Mimari Akış

```text
[URL / Yerel Video / Makale / Metin / Görsel / Telegram]
                          │
                          ▼
         scripts/extract.mjs (Kaynak Yönlendirici)
          ├── Video/Reels ──► yt-dlp ──► Altyazı / ASR (ffmpeg-whisper | OpenAI-uyumlu)
          │                              ──► Kilit Kareler + Contact Sheet (ffmpeg: 4×3 / 4×2, maks. 4×4)
          ├── IG Slayt    ──► gallery-dl (veya uvx) ──► Slayt Kareleri + Contact Sheet
          ├── Makale      ──► Readability + LinkeDOM (gerekirse Playwright yedeği)
          └── Metin/Görsel──► Doğrudan paketleme
                          │
                          ▼
                data/inbox/<id>/ (meta.json, transcript.txt, contact_sheet.jpg)
                          │
                          ▼
        .agents/skills/video-factcheck + videoradar.profile.md
                          │
                          ▼
            data/reports/<id>.{json,md}
                          │
                          ▼
      web/server.mjs (http://127.0.0.1:3050 — Stüdyo, Kütüphane Sohbeti, Telegram)
```

## Gereksinimler

### Zorunlu
- **Node.js `>= 20.0.0`** (`package.json` `engines.node`)
- **`yt-dlp`** — video, metadata ve altyazı indirme (Windows örn.: `winget install yt-dlp.yt-dlp`)
- **`ffmpeg` ve `ffprobe`** — kilit kare çıkarımı ve yerleşik `whisper.cpp` filtresi ile yerel transkript (varsayılan model `ggml-large-v3-turbo-q5_0.bin`, ilk yerel transkriptte `models/` klasörüne indirilir)

### Opsiyonel
- **NVIDIA GPU** — `videoradar.config.json` içinde varsayılan olarak `useGpu: true` etkindir; GPU olmayan sistemlerde `--no-gpu` veya `VIDEORADAR_USE_GPU=false` ile CPU modunda çalışır.
- **`gallery-dl` veya `uv` (`uvx`)** — Instagram çoklu slayt (carousel) gönderilerini çekmek için.
- **OpenAI-uyumlu ASR API** — Yerel Whisper yerine bulut ASR kullanmak için (varsayılan şablon Groq `whisper-large-v3-turbo`, `VIDEORADAR_ASR_API_KEY` gerektirir).
- **Antigravity CLI (`agy`)** — Web stüdyosundaki 4. aşama otomatik canlı doğrulama kuyruğu ve kütüphane sohbeti için.

## Kurulum ve Çalıştırma

### 1. Kurulum
```powershell
git clone https://github.com/Mert-Akbulut/VideoRadar.git
cd VideoRadar
npm install
```

### 2. Web Stüdyosunu Başlatma
```powershell
npm start
```
Sunucu varsayılan olarak **`http://127.0.0.1:3050`** adresinde (`HOST` / `PORT` ile değiştirilebilir) açılır. Aynı portta çalışan bir örnek varsa yeni süreç temizce sonlanır.

Ek sunucu parametreleri:
```powershell
# Hızlı doğrulama varsayılanıyla başlatma
node web/server.mjs --mode fast

# Sessiz/log dosyası modunda başlatma (çıktılar data/logs/server.log dosyasına yazılır)
node web/server.mjs --silent --mode deep
```

### 3. Komut Satırından Ön İşleme (CLI)
```powershell
# Akıllı yönlendirici (video, Instagram slayt, makale, metin veya görsel)
npm run extract -- https://www.youtube.com/watch?v=ORNEK_ID

# Windows kısa komutu (extract.cmd)
.\extract https://www.youtube.com/watch?v=ORNEK_ID
.\extract --text "İncelenecek metin..." --title "Kısa Başlık" --image ekran.png

# Yalnızca video ön işleme hattı
npm run extract:video -- https://www.youtube.com/watch?v=ORNEK_ID --no-gpu
```

### 4. Windows Açılışında Otomatik Başlatma
Yönetici izni gerektirmeden oturum açılışında başlatmayı yönetmek için (ayrıntılar için [STARTUP.md](STARTUP.md)):
```powershell
node scripts/startup-windows.mjs status
node scripts/startup-windows.mjs install
node scripts/startup-windows.mjs uninstall
```

## Ortam Değişkenleri

Tüm değişkenler opsiyoneldir; şablon için [.env.example](.env.example) dosyasını proje köküne `.env` olarak kopyalayabilirsiniz. Proje kökündeki `.env` dosyası başlangıçta (varsa) mevcut kabuk ortam değişkenlerini ezmeden otomatik olarak yüklenir; tanımlanmayan değerler için `videoradar.config.json` ve sunucu varsayılanları kullanılır:

| Değişken | Varsayılan | Açıklama |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Web stüdyosu dinleme adresi |
| `PORT` | `3050` | Web stüdyosu portu |
| `VIDEORADAR_DEFAULT_ANALYSIS_MODE` | `deep` | Varsayılan analiz modu (`deep` veya `fast`) |
| `VIDEORADAR_SILENT` | `false` | `1` veya `true` ise logları `data/logs/server.log` dosyasına yönlendirir |
| `VIDEORADAR_AGY_TIMEOUT_SEC` | `300` | Canlı doğrulama görevi zaman aşımı (saniye) |
| `VIDEORADAR_ASR_PROVIDER` | `ffmpeg-whisper` | ASR sağlayıcısı (`ffmpeg-whisper` veya `openai-compatible`) |
| `VIDEORADAR_ASR_MODEL` | `ggml-large-v3-turbo-q5_0.bin` | Kullanılacak ASR model adı (yerel `ffmpeg-whisper` ve `openai-compatible` için) |
| `VIDEORADAR_ASR_LANGUAGE` | `auto` | Transkript dil kodu (`auto`, `tr`, `en` vb.) |
| `VIDEORADAR_USE_GPU` | `true` | Yerel Whisper GPU hızlandırması (`false` / `0` ile CPU modu) |
| `VIDEORADAR_ASR_BASE_URL` | `https://api.groq.com/openai/v1/audio/transcriptions` | OpenAI-uyumlu ASR uç noktası |
| `VIDEORADAR_ASR_API_KEY` | — | `openai-compatible` sağlayıcısı için API anahtarı |

## Yapılandırma ve Gizlilik

Kişisel arşivler, çerezler, bot token'ları ve büyük model dosyaları `.gitignore` ile repo dışında tutulur; yalnızca uygulama kodu ve varsayılan şablonlar Git'te takip edilir.

| Yol | Git Durumu | İçerik / Amaç |
| --- | --- | --- |
| `videoradar.config.json` | Takip edilir | Dizinler, altyazı dilleri, ASR ve kilit kare varsayılanları |
| `videoradar.profile.md` | Takip edilir | "Senin İçin Faydalı" skorlaması için kişisel değerlendirme profili |
| `models/.gitkeep` | Takip edilir | Yerel Whisper model klasörü yer tutucusu |
| `models/*` (`.bin` vb.) | Hariç tutulur | İndirilen büyük Whisper model ağırlıkları |
| `data/` (`inbox/`, `reports/`, `logs/`, `backups/`, `secrets.json`, `cookies.txt`, `library-chats.json`, `user-notes.json`, `analysis-counter.json`) | Hariç tutulur | Kişisel analiz arşivi, Telegram bot token'ı, çerezler, sohbet geçmişi ve loglar |
| `.env`, `.env.*`, `_tmp_*`, `*.log` | Hariç tutulur | Yerel ortam değişkenleri ve geçici çalışma çıktıları |
| `node_modules/`, `tools/` | Hariç tutulur | NPM bağımlılıkları ve yerel yardımcı araçlar |

## Klasör Yapısı

```text
VideoRadar/
├── .agents/
│   └── skills/
│       └── video-factcheck/
│           ├── SKILL.md                  # Yerel doğrulama becerisi tanımı
│           └── rubrics/
│               ├── general_claim.md      # Genel iddia doğrulama rubriği
│               ├── news_media.md         # Haber / medya doğrulama rubriği
│               └── tech_ai.md            # Teknoloji / AI doğrulama rubriği
├── .github/
│   └── workflows/
│       └── ci.yml                        # GitHub Actions sözdizimi ve birim test CI akışı
├── models/
│   └── .gitkeep                          # Yerel Whisper model klasörü
├── scripts/
│   ├── extract.mjs                       # Çoklu kaynak ön işleme yönlendiricisi
│   ├── extract-video.mjs                 # Video indirme, ASR ve kilit kare hattı
│   ├── startup-windows.mjs               # Windows Kayıt Defteri (HKCU\...\Run) başlangıç yöneticisi
│   └── lib/
│       ├── article.mjs                   # Readability + Playwright makale çıkarıcı
│       ├── config.mjs                    # Yapılandırma, .env yükleyici ve env birleştirici
│       ├── cookies.mjs                   # Netscape çerez ve secrets yönetimi
│       ├── exec.mjs                      # Güvenli alt süreç çalıştırıcı
│       ├── instagram-carousel.mjs        # Instagram çoklu slayt çıkarıcı
│       ├── keyframes.mjs                 # Sahne değişimi ve iletişim sayfası (contact sheet)
│       ├── library-chat.mjs              # Kütüphane soru-cevap ve durum yardımcıları
│       ├── maintenance.mjs               # Sistem sağlığı, yt-dlp güncelleme, yedek/dışa aktarım
│       ├── media.mjs                     # yt-dlp/ffprobe medya edinimi ve hata sınıflandırma
│       ├── status.mjs                    # İşlem aşama takipçisi (status.json)
│       ├── subtitles.mjs                 # Altyazı ayrıştırıcı ve zaman damgası biçimleyici
│       ├── telegram-bot.mjs              # Opsiyonel Telegram bot denetleyicisi
│       ├── text-image.mjs                # Doğrudan metin ve görsel paketleyici
│       ├── url-safety.mjs                # SSRF, özel IP ve güvenli yönlendirme doğrulayıcı
│       └── asr/
│           ├── index.mjs                 # ASR sağlayıcı kaydı ve seçimi
│           └── providers/
│               ├── ffmpeg-whisper.mjs    # Yerel ffmpeg/whisper.cpp sağlayıcısı
│               └── openai-compatible.mjs # OpenAI-uyumlu bulut ASR sağlayıcısı
├── tests/
│   ├── config.test.mjs                   # .env yükleyici ve yapılandırma öncelik testleri
│   ├── cookies.test.mjs                  # Çerez doğrulama, maskeleme ve secrets testleri
│   ├── library-chat.test.mjs             # Kütüphane katalog, kapsam ve yanıt temizleme testleri
│   ├── server.test.mjs                   # HTTP statik, API, güvenlik ve SSE entegrasyon testleri
│   ├── subtitles.test.mjs                # Altyazı ayrıştırma ve kayan tekrar temizleme testleri
│   └── url-safety.test.mjs               # SSRF / güvenli HTTP yönlendirme birim testleri
├── web/
│   ├── server.mjs                        # Yerel HTTP/SSE API ve stüdyo sunucusu
│   └── public/
│       ├── index.html                    # Web stüdyosu arayüzü
│       ├── app.js                        # İstemci mantığı ve canlı akış
│       └── styles.css                    # Arayüz stilleri
├── .env.example                          # Opsiyonel ortam değişkenleri şablonu
├── .gitignore
├── extract.cmd                           # Windows CLI kısayol betiği
├── LICENSE                               # MIT lisansı
├── package.json
├── package-lock.json
├── README.md
├── STARTUP.md                            # Windows başlatma seçenekleri
├── videoradar.config.json                # Varsayılan hat yapılandırması
└── videoradar.profile.md                 # Kişisel faydalılık değerlendirme profili
```

## Sorun Giderme

### `[WinError 10013]` — Güvenlik Duvarı / Antivirüs Engeli
`yt-dlp` güncellendikten sonra veya yeni kurulduğunda üçüncü parti güvenlik duvarları (Bitdefender, Kaspersky, ESET vb.) `yt-dlp.exe` ikili dosyasının dış HTTPS soketlerini engelleyebilir (`PermissionError: [WinError 10013]` / `WSAEACCES`).
- Güvenlik yazılımınızın **Güvenlik Duvarı Kuralları** bölümünden `yt-dlp.exe` yoluna (ör. WinGet kurulum klasöründeki `yt-dlp.exe`) **İzin Ver (Allow)** kuralı ekleyin.
- Bağlantının açıldığını şu komutla doğrulayın:
  ```powershell
  yt-dlp --no-playlist --skip-download --print "%(extractor_key)s|||%(id)s" <VIDEO_URL>
  ```

### Instagram Çerez Yönetimi (`data/cookies.txt`)
Instagram'da oturum duvarı veya çoklu slayt (carousel) kısıtı görüldüğünde:
- Web Paneli → **Ayarlar → Entegrasyonlar** üzerinden Netscape biçimindeki `cookies.txt` dosyasını yükleyebilirsiniz (dosya yalnızca yerel `data/cookies.txt` yoluna kaydedilir ve `.gitignore` ile dışlanır).
- Windows'ta tarayıcı çerez veritabanı kilitli olabileceği için doğrudan tarayıcı profilinden okumak yerine dışa aktarılmış `cookies.txt` dosyası kullanmanız önerilir.
- **Bakım & Yedek** sekmesi çerez dosyasının yaşını takip eder ve 21 günü aşan çerezler için yenileme uyarısı gösterir.

## Lisans

Bu proje [MIT Lisansı](LICENSE) altında lisanslanmıştır.
