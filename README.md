# Saha Takip Sistemi — Asansör Servis Yönetimi

Dışarıda çalışan bakım/arıza ekiplerinin tüm gününü tek panelden yöneten saha yönetim yazılımı.
WhatsApp grubundan "abi ben buradayım" trafiği yerine; iş emri, canlı konum, fotoğraf, imza,
malzeme ve fatura tek akışta ilerler.

**Sektör:** Asansör bakım ve arıza servisi (mahsur kalma, aylık periyodik bakım, A tipi muayene
etiketleri modele gömülü).

**Akış:** Firma yöneticisi işi panele girer → sistem en yakın uygun teknisyene atar →
teknisyen sahada işi yürütür ve kapatır → yönetici panelde sonucu görür.
Müşteriye otomatik SMS/WhatsApp gönderimi **kapsam dışıdır**.

---

## Mimari

| Katman | Teknoloji | Not |
|---|---|---|
| Veritabanı | Supabase Postgres + **PostGIS** | En yakın teknisyen sorgusu coğrafi indeksle |
| Gerçek zamanlı | Supabase Realtime | Harita ve iş panosu canlı akar |
| Dosya | Supabase Storage | Fotoğraf, imza, servis raporu (özel kovalar) |
| Yetki | Row Level Security + fonksiyon içi kontrol | Firma bazlı tam izolasyon |
| Yönetim paneli | Next.js 15 (App Router) + Tailwind 4 | `/admin` |
| Teknisyen uygulaması | Aynı Next.js projesi, **PWA** | `/t` — Play Store gerekmez |
| Çevrimdışı | localForage (IndexedDB) + Service Worker | Kuyruk tabanlı senkron |
| Harita | MapLibre GL + OpenFreeMap | Mapbox token opsiyonel |

Tek proje, tek dağıtım. Teknisyen telefondan `/t` adresini açıp "Ana ekrana ekle" der.

---

## Kurulum

```bash
npm install
cp .env.example .env.local     # değerleri doldurun
npm run dev                    # http://localhost:3000
```

`.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=https://<proje>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_...
NEXT_PUBLIC_MAPBOX_TOKEN=            # boşsa ücretsiz OpenFreeMap kullanılır
```

### Demo hesaplar (şifre: `Demo1234!`)

| E-posta | Rol | Ne görür |
|---|---|---|
| `admin@yukselis.demo` | Firma sahibi | Her şey (`/admin`) |
| `planlama@yukselis.demo` | Planlamacı | İş atama, harita, müşteriler |
| `muhasebe@yukselis.demo` | Muhasebe | Faturalar, raporlar |
| `ahmet@yukselis.demo` | Teknisyen | Yalnızca kendi işleri (`/t`) |
| `mustafa@` `hasan@` `emre@yukselis.demo` | Teknisyen | " |

**Platform yöneticisi** (yazılımı satan taraf, `/platform`) hiçbir firmaya ait değildir —
ayrı `platform_admins` tablosunda tutulur. Bootstrap SQL ile açılır (`app/platform/`
altındaki akış çalışır durumda; ilk hesabı açmak için proje sahibiyle görüşün).

---

## Canlıya Alma (İlk Müşteri İçin)

Tek proje, tek deploy — karmaşık bir altyapı gerekmiyor.

### 1. Barındırma

**Vercel** öneriliyor: Next.js için sıfır konfigürasyonla çalışır, service worker/PWA
sorunsuz çalışır, ücretsiz katman ilk müşteri için yeterli. Repo'yu Vercel'e bağla,
`master` branch'ini otomatik deploy etsin.

### 2. Ortam değişkenleri (Vercel → Project Settings → Environment Variables)

| Değişken | Nereden alınır |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API |
| `NEXT_PUBLIC_MAPBOX_TOKEN` | opsiyonel, boş bırakılabilir (OpenFreeMap devreye girer) |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | `npx web-push generate-vapid-keys` |
| `VAPID_SUBJECT` | `mailto:...` |
| `NEXT_PUBLIC_SITE_URL` | prod domain, örn. `https://sahatakip.com` |

### 3. Kendi domain'in

Vercel → Domains → domaini ekle → DNS kaydını yönlendir. HTTPS otomatik gelir (PWA ve
push bildirim için zorunlu).

### 4. E-posta gönderimi — canlıya geçmeden önce mutlaka yapılmalı

Supabase'in varsayılan e-posta altyapısı **test amaçlıdır**, saatte birkaç e-postayla
sınırlıdır. Davet linki ve "şifremi unuttum" e-postaları gerçek müşteride bu limite hemen
takılır. **Supabase → Authentication → Email → SMTP Settings**'ten kendi SMTP'ni bağla
(Resend, Postmark gibi servislerin ücretsiz katmanları günde birkaç yüz e-postaya kadar
yeterli). Bu adım atlanırsa müşteri davet linkini hiç almayabilir.

### 5. Supabase projesinin durumu

- Free plan projeler **7 gün API trafiği olmazsa otomatik duraklatılır** — pilot/demo
  aşamasında unutma, ilk müşteri aktif kullanınca sorun olmaz.
- Free plan'da point-in-time recovery / otomatik yedekleme yok. Gerçek müşteri verisi
  girilmeye başladığında en azından haftalık manuel `supabase db dump` almayı düşün.
- **Leaked password protection** Pro plan gerektiriyor — ücretsiz kalınacaksa Auth
  ayarlarındaki (ücretsiz) minimum şifre uzunluğu/karmaşıklık kurallarını sıkılaştırmak
  yeterli bir orta yol.

### 6. İlk firmayı açma

1. Platform admin hesabını SQL ile aç (yukarıdaki "Platform yöneticisi" notuna bak) —
   bunu kendine bir kere yaparsın.
2. `/platform` → **Yeni Firma** → firma adı + ilk yöneticinin adı/e-postası → davet
   linki üretilir.
3. Linki müşteriye ilet (WhatsApp/e-posta — manuel, sistem içinden otomatik gönderim yok).
4. Müşteri linke tıklar, şifresini belirler, `/admin`'e girer.
5. Müşteri kendi personelini "Personel Ekle" ile davet eder; her teknisyen kendi
   linkiyle `/t` adresine girip telefonuna "Ana ekrana ekle" yapar.
6. Müşteri kendi müşterilerini/binalarını/asansörlerini elle girer (toplu içe aktarma
   yok, bilinçli tercih).

### 7. Devreye almadan önce son kontrol listesi

- [ ] Gerçek domain + HTTPS üzerinden "şifremi unuttum" akışını uçtan uca dene (e-posta
      gerçekten geliyor mu?)
- [ ] Push bildirimini gerçek bir telefonda test et (tarayıcı izni + VAPID)
- [ ] Bir teknisyen hesabıyla PWA'yı telefona kur, çevrimdışı senaryoyu dene
- [ ] `npm run build` prod ortam değişkenleriyle hatasız geçiyor mu
- [ ] Personel konum takibi yapıldığı için KVKK aydınlatma metni / açık rıza metni
      hazırla (bu bir hukuki tavsiye değildir, ama GPS ile çalışan takibi Türkiye'de
      açık rıza gerektirir — bir hukuk danışmanına sorman iyi olur)

---

## Modüller

### 1. İş Emirleri
Her iş bir kart. Durumlar: `Atama Bekliyor → Atandı → Kabul → Yolda → Sahada → İşlemde →
Parça Bekliyor → Tamamlandı → Faturalandı`. Kanban ve liste görünümü, arama, tip/teknisyen filtresi.

İş tipleri: arıza, **mahsur kalma**, periyodik bakım, muayene, montaj, modernizasyon, revizyon.

**SLA otomatik hesaplanır:** mahsur kalma 30 dk, kritik 60 dk, yüksek öncelikli arıza 120 dk…
Müşterinin sözleşmesi varsa sözleşmedeki müdahale süresi önceliklidir. Süre aşımı iş emrine
`sla_breached` olarak işlenir.

### 2. Otomatik Atama (dağıtım motoru)
`find_best_technicians()` her teknisyeni puanlar — **düşük puan daha uygun**:

```
mesafe(km) × 4
+ müsaitlik cezası (boşta 0, molada 15, yolda 25, sahada 35, işte 40)
+ açık iş sayısı × 12
+ yetkinlik eşleşmiyorsa 30
− asansör markasında yetkinse 10
+ konum bilgisi bayatsa 10
```

Panelde tek tık: "Otomatik Ata" → gerekçesiyle birlikte atar
(*"3.4 km · boşta · yetkin · marka uyumlu · 1 açık iş"*). Alternatif adaylar da listelenir,
planlamacı dilerse elle seçer.

### 3. Teknisyen PWA (`/t`) — kritik nokta
Bodrum katta, asansör kuyusunda, fabrika içinde internet yoktur. Uygulama buna göre kurgulandı:

- Her aksiyon **önce cihaza** yazılır (IndexedDB kuyruğu), sonra sunucuya akar
- Kuyruk sıralıdır: "yola çıktım" kaydı "işi bitirdim" kaydından önce gider
- Aynı kayıt iki kez giderse sunucu tarafı bunu yutar (idempotent `wo_action`)
- Fotoğraflar cihazda ~200 KB'a küçültülür, blob olarak saklanır
- Bağlantı gelince otomatik senkron; üst şeritte "N bekliyor" rozeti görünür

Ekrandaki akış: **İşi Kabul Et → Yola Çıktım → Adrese Vardım → İşe Başla → İşi Tamamla**

Her iş kartında: kapı kodu, kapıcı/anahtar notu, yol tarifi, yetkiliyi ara, asansörün marka/model/
tahrik/durak/kumanda bilgisi ve muayene etiketi.

Fotoğraf (öncesi/sonrası/parça), barkodla malzeme ekleme, bakım kontrol listesi (12 madde),
müşteri imzası — hepsi çevrimdışı çalışır.

### 4. Canlı Harita
Teknisyen konumları 20 saniyede bir kaydedilir (pil dostu), harita Realtime ile canlı güncellenir.
Marker rengi teknisyenin durumunu, kare marker'lar açık işleri gösterir; mahsur kalma çağrısı
kırmızı yanıp söner. Yandaki kuyruktan tek tıkla atama yapılır.

Adrese varışta teknisyenin konumu binaya olan mesafe olarak kaydedilir (**konum doğrulama**).

### 5. Müşteri & Asansör Geçmişi
Her asansörün 12 aylık arıza sayısı, mahsur kalma sayısı, parça maliyeti ve yaşı tutulur.

- 3+ arıza → **yakın takip**
- 4+ arıza → **modernizasyon önerisi** (panelde satış fırsatı olarak çıkar)

Böylece "yine kart değiştir" yerine komple yenileme teklifi verilebilir.

### 6. Malzeme & Stok
Merkez depo + her teknisyen için bir **araç stoğu**. İş emrine malzeme eklendiğinde araçtan
otomatik düşer, hareket kaydı oluşur. Kritik seviyenin altına düşen kalemler panelde ve
teknisyenin "Aracım" ekranında listelenir: *"Ahmet'in aracında 2 kart kaldı, yarın depodan
tamamlanmalı."*

### 7. Periyodik Bakım
Asansör mevzuatı aylık bakım ister. Her asansörün bakım planı vardır; "Bakım İş Emirlerini Üret"
düğmesi vadesi gelenler için iş emri açar, 12 maddelik kontrol listesini iş emrine kopyalar.
Bakım tamamlanınca asansörün bir sonraki bakım tarihi otomatik ilerler.

### 8. Faturalandırma
İş tamamlanınca muhasebe tek tıkla fatura taslağı üretir: işçilik (asgari ücretlendirme süresi
uygulanır) + kullanılan malzemeler + KDV. Faturası kesilmemiş tamamlanmış işler ayrı listede durur.

### 9. Raporlar
Teknisyen başına günlük/30 günlük iş sayısı, ortalama iş ve yol süresi, SLA uyumu, ciro;
iş tipi dağılımı; en çok arıza çıkaran müşteriler.

---

## Güvenlik

- **Row Level Security** tüm tablolarda açık; her sorgu çağıranın firmasıyla sınırlı
- Pasife alınan kullanıcı (işten çıkan personel) hem uygulamaya giremez hem de veritabanı
  seviyesinde hiçbir satır göremez — `current_org_id()` aktiflik şartı içerir
- Teknisyen yalnızca kendine atanan (veya havuzdaki) işleri görür ve değiştirebilir
- `SECURITY DEFINER` fonksiyonlar RLS'i atladığı için **fonksiyon içinde ayrıca yetki kontrolü**
  yapılır (firma + rol + atama kontrolü)
- `anon` (giriş yapmamış) rolü hiçbir RPC'yi çağıramaz, hiçbir satırı okuyamaz
- Storage dosyaları `{firma_id}/...` yolunda tutulur, erişim imzalı URL ile verilir

> Supabase panelinde **"Leaked password protection"** özelliğini açmanız önerilir
> (Auth → Policies): sızmış şifre listelerine karşı koruma sağlar.

---

## Fiyatlandırma modeli (kayıtlı)

`organizations` tablosunda tutulur:

- 0–5 teknisyen: **2.500 TL/ay**
- İlave her teknisyen: **+400 TL/ay**
- 14 gün deneme süresi

---

## Test

```bash
npm run typecheck            # TypeScript
npm run build                # üretim derlemesi
```

Uçtan uca senaryo testleri (arıza kaydı → otomatik atama → teknisyen saha akışı → barkodla
malzeme → imzayla kapanış → fatura taslağı → yetki sınırları) canlı ortam hesaplarıyla
çalıştığı için bu herkese açık kopyaya dahil edilmedi.

---

## Veritabanı şeması

21 migration uzak Supabase projesine uygulanmıştır. Yerel kopyasını almak için:

```bash
npx supabase link --project-ref <proje-ref>
npx supabase db pull        # supabase/migrations/ altına yazar
```

Ana tablolar: `organizations`, `profiles`, `technicians`, `technician_locations`, `customers`,
`sites`, `elevators`, `contracts`, `work_orders`, `work_order_events`, `work_order_photos`,
`work_order_materials`, `materials`, `stock_locations`, `stock_items`, `stock_movements`,
`maintenance_plans`, `invoices`, `invoice_lines`.

---

## Sonraki adımlar (MVP dışı)

MVP eksik listesindeki tüm maddeler çözüldü (platform paneli, çalışan ekle/çıkar, güvenlik
açıkları, müşteri/bina/asansör girişi, push bildirim dahil). Kalanlar iki grupta toplanıyor:

**Bilinçli olarak kapsam dışı** (ürün felsefesi gereği):

- Excel/CSV ile toplu içe aktarma — asansörler tek tek elle eklenir
- Servis raporu PDF üretimi — istenmiyor
- Gerçek ödeme/faturalama entegrasyonu — aylık ücret hesaplanıp gösteriliyor, tahsilat manuel
- Müşteriye otomatik SMS/WhatsApp — iletişim firmanın kendi işi

**Henüz yapılmadı, ileride değerlendirilebilir:**

- Rota optimizasyonu, push bildirim, e-Fatura
