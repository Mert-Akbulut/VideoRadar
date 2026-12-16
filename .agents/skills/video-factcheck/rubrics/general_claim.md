# Uzman Rubriği: Genel Bilgi, Haber, Tarih ve Pratik İpuçları (`general_claim`)

Bu rubrik diğer çekirdek rubriklere (`tech_ai`, `news_media`) girmeyen haberler, tarihi/kültürel bilgiler, viral istatistikler, günlük pratik ipuçları (life hack) ve genel iddialar için uygulanır.

## 1. Canlı Doğrulama Kontrol Listesi
Canlı kaynaklardan (`search_web`, `fetch`) şunları doğrula:
1. **Birincil Kaynak Teyidi:**
   - İddia edilen olay, istatistik, yasa, alıntı veya tarihi bilgi resmi/birincil kaynakla (resmi kurum, arşiv, orijinal haber ajansı, akademik kaynak) doğrulanabiliyor mu?
   - Rakamlar veya yüzdeler çarpıtılmış, yuvarlanmış ya da yanlış zaman aralığına mı ait?
2. **Bağlam Koparma ve Manipülasyon Kontrolü:**
   - Videodaki görüntü veya ekran görüntüsü başka bir tarihe, ülkeye ya da olaya mı ait?
   - Kırpılmış alıntı, parodi/satir içeriğin gerçek haber gibi sunulması veya yapay zekâ üretimi (deepfake/sentetik görsel) emareleri var mı?
3. **Pratik İpucu / Life Hack Uygulanabilirliği:**
   - Bir yöntem veya pratik çözüm öneriliyorsa gerçekten işe yarıyor mu, yoksa kurgulanmış/eksik adımlı bir "content farm" numarası mı?
   - Malzemeye zarar verme, güvenlik tehlikesi (elektrik, kimyasal karışım, yangın) veya garanti bozma riski var mı?

## 2. `domainDetails` Alanı
Her `general_claim` öğesinde `domainDetails` içine şunları yaz:
- `primarySourceFound` (`true` / `false`),
- `contextIntegrity` (`Sağlam` / `Eksik Bağlam` / `Bağlamdan Koparılmış` / `Kurgulanmış`),
- `practicality` (pratik ipucuysa `Yüksek` / `Orta` / `Düşük` / `Güvensiz`; bilgi iddiasıysa `Uygulanmaz`).
- `setupConflict` alanını `null` bırak; `commands[]` boş (`[]`) olsun.

## 3. Kırmızı Bayraklar
- Kaynak, tarih veya yer belirtmeden "Yeni ortaya çıktı / Herkes bunu konuşuyor / Bilimsel olarak kanıtlandı" kalıpları.
- Öfke veya şok tetikleyerek etkileşim (rage-bait) toplamaya yönelik doğrulanmamış alıntı ve istatistikler.
- Sonucun önceden hazırlanıp kesme (jump-cut) ile hileli gösterildiği "mucize" pratik ipuçları.
