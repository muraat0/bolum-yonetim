# Bölüm Yönetim Sistemi

Üniversite bölümleri için öğretmen / öğrenci / bölüm yöneticisi yönetim sistemi.
Yoklama **üç yöntemle** alınabilir: manuel işaretleme, Excel/CSV ile toplu yükleme,
ve QR kod ile öğrencinin kendi kendine yoklama vermesi.

## Kurulum ve çalıştırma

```bash
npm install
npm run seed      # demo veri oluşturur (isteğe bağlı, --reset ile sıfırlar)
npm start         # http://localhost:3000
```

**Windows:** `baslat.bat` dosyasına çift tıkla — bağımlılıkları kurar, demo veriyi
yükler, tarayıcıyı açar ve sunucuyu başlatır.

### Demo hesaplar (şifre `123456`)
- **Bölüm yöneticisi:** `admin@ornek.com`
- **Öğretmen:** `ogretmen@ornek.com`
- **Öğrenci:** `ogrenci1@ornek.com` (öğrenci no: `2021001`)

## Roller ve özellikler

### Bölüm Yöneticisi (Admin)
- Bölüm ekleme/silme
- Öğretmen ve öğrenci hesapları oluşturma (şifre belirler, bölüme atar)
- Ders oluşturma (bölüm + öğretmen ataması)
- **Yoklama kontrolü:** herhangi bir dersin oturumlarını açıp yoklamayı inceler/düzenler (öğretmenle aynı ekran)
- **Genel duyuru** paylaşma (tüm kullanıcılara görünür)
- Tüm derslerin devam oranlarını gösteren istatistik ekranı

### Öğretmen
- Kendisine atanmış dersleri görür
- Derse öğrenci ekler (tek tek öğrenci no/e-posta ile, ya da CSV ile toplu)
- Her ders için **oturum** (yoklama günü) oluşturur
- Yoklamayı üç yoldan alabilir:
  1. **Manuel:** öğrenci listesinde Var/Yok/İzinli düğmeleri ile işaretleyip kaydeder
  2. **Excel/CSV içe aktarma:** `ogrenci_no` ve `durum` sütunlu bir dosya yükler
  3. **QR kod:** oturumda QR açar (süre belirler), öğrenciler telefonlarıyla
     okutup kendi yoklamalarını verir; öğretmen ekranda canlı sayaç görür
- Geçmiş oturumları ve yoklama oranlarını izler, yoklama tablosunu **CSV olarak indirir**
- Ders duyurusu paylaşır (o derse kayıtlı öğrenciler görür)

### Öğrenci
- Kayıtlı olduğu dersleri görür
- Her ders için yoklama geçmişini ve devam yüzdesini görür
- QR kodu okutarak (ya da linke tıklayarak) o an açık olan yoklamaya katılır
- Genel ve ders duyurularını tek bir "Duyurular" sekmesinde takip eder

## Excel/CSV formatı

**Öğrenci listesi yüklerken** (derse toplu öğrenci ekleme): tek sütun yeterli —
`ogrenci_no` (ya da `email`). Örnek:

```
ogrenci_no
2021001
2021002
```

**Yoklama içe aktarırken** (bir oturum için): iki sütun —

```
ogrenci_no,durum
2021001,var
2021002,yok
2021003,izinli
```

`durum` sütunu boş bırakılırsa "var" kabul edilir. Dosyayı Excel'de hazırlayıp
**"CSV UTF-8 (Virgülle ayrılmış)"** olarak kaydet, sonra yükle.

## QR kod ve telefon erişimi

QR içindeki adres telefonlardan açılabilmelidir; `localhost` telefonda çalışmaz.
Sunucu başlarken aynı Wi-Fi ağındaki adresini konsola yazar (örn. `http://192.168.1.20:3000`) —
QR kod otomatik olarak bu adresi kullanır. İnternete açık bir sunucuda adres için:

```bash
PUBLIC_URL=https://yoklama.universite.edu.tr npm start
```

QR görseli sunucu tarafında (`qrcode` paketiyle) üretilir, harici bir servise istek atılmaz.

## Veri saklama

Varsayılan olarak tüm veriler `data/db.json` dosyasında JSON olarak tutulur — ayrı bir
veritabanı sunucusu kurmaya gerek yok. Dosyayı silip `npm run seed` çalıştırarak
sıfırdan başlayabilirsin. Üretim ortamında bu dosyayı düzenli olarak yedekle.

## Yapı

```
backend/server.js   REST API + statik dosya sunucusu (Express)
backend/db.js        veri katmanı: data/db.json
backend/auth.js       şifre hash'leme (crypto.scrypt)
backend/csv.js         basit CSV ayrıştırıcı (Excel/CSV içe aktarma için)
backend/seed.js         demo veri
frontend/            index.html, style.css, app.js (bağımlılıksız vanilla JS, SPA)
```

## Notlar

- Oturumlar (login) sunucu belleğinde tutulur; sunucuyu yeniden başlatınca herkesin
  tekrar giriş yapması gerekir.
- Hesaplar yalnızca bölüm yöneticisi tarafından oluşturulur (açık kayıt yoktur) —
  üniversite ortamında kontrollü hesap yönetimi için uygundur.
- Mobilde tarayıcıdan kullanılabilir; ekrana sığacak şekilde tasarlanmıştır.
