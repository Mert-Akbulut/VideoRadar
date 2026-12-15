# VideoRadar — Windows Başlatma Seçenekleri

## 1. Windows Açılışında Sessiz Otomatik Başlatma (Yönetici İzni Gerekmez)
VideoRadar, mevcut kullanıcının Windows Kayıt Defteri başlangıç anahtarına (`HKCU\Software\Microsoft\Windows\CurrentVersion\Run` → `VideoRadar`) penceresiz `conhost.exe --headless` komutu kaydederek arka planda **Derin Doğrulama (`--mode deep`)** ve **sessiz (`--silent`)** modda başlar.

```powershell
# Mevcut durumu JSON olarak gör
node scripts/startup-windows.mjs status

# Otomatik başlatmayı etkinleştir
node scripts/startup-windows.mjs install

# Otomatik başlatmayı kaldır
node scripts/startup-windows.mjs uninstall
```

Aynı ayarı Web Stüdyosu içinden **Ayarlar → Bakım & Yedek → Windows Açılışında Sessiz Başlatma** bölümünden de açıp kapatabilirsiniz.

- Sunucu varsayılan olarak `http://127.0.0.1:3050` adresinde açılır (`HOST` ve `PORT` ortam değişkenleriyle değiştirilebilir).
- `--silent` modunda çıktı ve hatalar `data/logs/server.log` dosyasına yazılır (dosya 2 MB'ı aşarsa açılışta otomatik kırpılır).
- Sunucu aynı portta zaten çalışıyorsa ikinci örnek hata vermeden temizce sonlanır.

## 2. Terminalden Manuel Başlatma
Geliştirme veya anlık konsol takibi için proje kök dizininde şu komutları kullanabilirsiniz:

```powershell
# Varsayılan başlatma (Derin Doğrulama)
npm start

# Hızlı doğrulama varsayılanıyla başlatma
node web/server.mjs --mode fast

# Sessiz / log dosyası modunda manuel başlatma
node web/server.mjs --silent --mode deep
```
