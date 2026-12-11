<div align="center">

# 🎓 Bölüm Yönetim Sistemi

**Üniversite bölümleri için akademik kurul, toplantı, görev, ders yükü ve sınav koordinasyon portalı**

![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)
![JavaScript](https://img.shields.io/badge/Vanilla_JS-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JSON](https://img.shields.io/badge/Veritabanı-JSON-5E5C5C?style=for-the-badge&logo=json&logoColor=white)

![Durum](https://img.shields.io/badge/durum-aktif-brightgreen?style=flat-square)
![Dil](https://img.shields.io/badge/dil-Türkçe-red?style=flat-square)
![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20Linux%20%7C%20macOS-blue?style=flat-square)

[🖼️ Ekran Görüntüleri](#️-ekran-görüntüleri) •
[✨ Özellikler](#-özellikler) •
[🚀 Kurulum](#-kurulum) •
[🔑 Demo Hesaplar](#-demo-hesaplar) •
[🗂️ Proje Yapısı](#️-proje-yapısı) •
[🔌 API](#-api-uçları)

</div>

---

## 📖 Hakkında

**Bölüm Yönetim Sistemi**, bir üniversite bölümünün günlük akademik işlerini tek bir yerden yönetmek için geliştirilmiş bir web uygulamasıdır. Bölüm başkanı ve akademisyenler toplantıları planlar, komisyon görevlerini takip eder, ders yüklerini ve sınav takvimini düzenler, duyuru paylaşır ve kendi aralarında yazışır.

> 💡 Ayrı bir veritabanı sunucusu gerekmez. Tüm veriler tek bir JSON dosyasında tutulur, `baslat.bat` dosyasına çift tıklamak çalıştırmaya yeter.

---

## 🖼️ Ekran Görüntüleri

<!-- TODO: Ekran görüntülerini docs/ klasörüne ekleyip aşağıdaki satırların yorumunu kaldır.
| Giriş | Pano |
|:-:|:-:|
| ![Giriş ekranı](docs/giris.png) | ![Pano](docs/pano.png) |

| Toplantılar | Dersler |
|:-:|:-:|
| ![Toplantılar](docs/toplantilar.png) | ![Dersler](docs/dersler.png) |
-->

> 📸 Ekran görüntüleri yakında eklenecek.

---

## ✨ Özellikler

| | Modül | Açıklama |
|:-:|---|---|
| 🏛️ | **Bölümler** | Bölüm ekleme/silme, bölüm bazında akademisyen ve ders sayıları |
| 👩‍🏫 | **Akademik Kadro** | Unvan, ofis, dahili telefon ve uzmanlık alanlarıyla akademisyen rehberi |
| 📅 | **Toplantılar** | Gündem, yer ve saat belirleme, katılım bildirimi (RSVP), karar tutanağı |
| ✅ | **Komisyon Görevleri** | Öncelik ve son tarih ile görev atama, `bekliyor → devam → tamamlandı` akışı |
| 📚 | **Dersler** | Kredi, AKTS, dönem, ders saati, derslik ve haftalık izlence |
| 📝 | **Sınav Koordinasyonu** | Sınav tarihi, saati, salonu ve gözetmen ataması |
| 📢 | **Duyurular** | Kategorili ve sabitlenebilir duyurular, okundu takibi |
| ☕ | **Lounge** | Akademisyenler arası paylaşım ve yanıtlaşma alanı |

### 👥 Roller

<table>
<tr>
<td width="50%" valign="top">

#### 🛡️ Bölüm Yöneticisi
- Bölüm ve akademisyen hesabı oluşturur
- Dersleri akademisyenlere atar
- Tüm toplantı, görev ve sınavları yönetir
- Bölüm geneli istatistikleri görür

</td>
<td width="50%" valign="top">

#### 👨‍🏫 Akademisyen
- Kendi derslerini ve izlencelerini düzenler
- Toplantılara katılım bildirir, toplantı düzenler
- Kendisine atanan görevleri günceller
- Duyuru ve lounge paylaşımı yapar

</td>
</tr>
</table>

### 🔒 Güvenlik

- 🔐 Şifreler `crypto.scrypt` ile tuzlanarak hash'lenir
- 🍪 Oturumlar 14 gün geçerli çerezle saklanır, sunucu yeniden başlasa da korunur
- 🚫 Açık kayıt yoktur, hesapları yalnızca bölüm yöneticisi oluşturur
- 🧱 Her işlemde rol ve sahiplik kontrolü yapılır

---

## 🚀 Kurulum

### ⚡ Hızlı başlangıç (Windows)

`baslat.bat` dosyasına **çift tıkla**. Bağımlılıkları kurar, demo veriyi yükler, sunucuyu başlatır ve tarayıcıyı açar. 🎉

> ⚠️ `baslat.bat` açılırken bilgisayarda çalışan **tüm** `node.exe` işlemlerini kapatır. Başka bir Node.js uygulaman açıksa manuel kurulumu kullan.

### 🛠️ Manuel kurulum

> Gereksinim: [Node.js](https://nodejs.org) 18 veya üzeri

```bash
# 1️⃣ Depoyu klonla
git clone https://github.com/muraat0/bolum-yonetim.git
cd bolum-yonetim

# 2️⃣ Bağımlılıkları kur
npm install

# 3️⃣ Demo veriyi oluştur (isteğe bağlı)
npm run seed

# 4️⃣ Sunucuyu başlat
npm start
```

Ardından tarayıcıda 👉 **http://localhost:3000**

Sunucu açılırken konsola yerel ağ adresini de yazar; aynı ağdaki başka bir cihazdan bu adresle bağlanabilirsin.

### ⚙️ Ortam değişkenleri

`.env.example` dosyasını `.env` olarak kopyalayıp düzenleyebilirsin:

| Değişken | Varsayılan | Açıklama |
|---|---|---|
| `PORT` | `3000` | Sunucu portu |
| `TRUST_PROXY` | — | HTTPS sunan bir ters vekil (nginx / Caddy / Cloudflare Tunnel) arkasındaysa `1`; oturum çerezine `Secure` bayrağı eklenir |

---

## 🔑 Demo Hesaplar

`npm run seed` sonrası kullanılabilir. Tüm hesapların şifresi **`123456`**.

| Rol | E-posta |
|---|---|
| 🛡️ Bölüm Yöneticisi | `admin@ornek.com` |
| 👨‍🏫 Akademisyen | `ogretmen@ornek.com` |

> 🔄 Demo veriyi sıfırlamak için: `npm run seed -- --reset`

---

## 🗂️ Proje Yapısı

```
bolum-yonetim/
├── 📁 backend/
│   ├── server.js     🌐 REST API + statik dosya sunucusu (Express)
│   ├── db.js         💾 Veri katmanı (data/db.json)
│   ├── auth.js       🔐 Şifre hash'leme (crypto.scrypt)
│   ├── csv.js        📄 CSV ayrıştırıcı
│   └── seed.js       🌱 Demo veri
├── 📁 frontend/
│   ├── index.html    🏠 Tek sayfa uygulama (SPA)
│   ├── app.js        ⚙️ Arayüz mantığı (bağımlılıksız Vanilla JS)
│   └── style.css     🎨 Stiller
├── 📁 data/          🗄️ db.json (git'e dahil edilmez)
├── baslat.bat        ▶️ Windows için tek tıkla başlatıcı
└── package.json
```

---

## 🔌 API Uçları

<details>
<summary><b>Tüm uçları görmek için tıkla</b> 👇</summary>

| Modül | Uçlar |
|---|---|
| 🔑 Kimlik | `POST /api/auth/login` · `POST /api/auth/logout` · `GET /api/me` |
| 🔔 Özet | `GET /api/sidebar-pulse` (yaklaşan toplantı ve sınavlar, okunmamış duyurular, açık görevler) |
| 🏛️ Bölümler | `GET` `POST /api/departments` · `DELETE /api/departments/:id` |
| 👩‍🏫 Kadro | `GET /api/faculty` · `GET` `POST /api/admin/users` · `PUT` `DELETE /api/admin/users/:id` |
| 📅 Toplantılar | `GET` `POST /api/meetings` · `POST /api/meetings/:id/rsvp` · `PUT /api/meetings/:id/decisions` · `DELETE /api/meetings/:id` |
| ✅ Görevler | `GET` `POST /api/tasks` · `PUT /api/tasks/:id/status` · `DELETE /api/tasks/:id` |
| 📚 Dersler | `GET` `POST /api/courses` · `PUT` `DELETE /api/courses/:id` |
| 📝 Sınavlar | `GET` `POST /api/exams` · `DELETE /api/exams/:id` |
| 📢 Duyurular | `GET` `POST /api/announcements` · `POST /api/announcements/:id/read` · `DELETE /api/announcements/:id` |
| ☕ Lounge | `GET` `POST /api/lounge` · `POST /api/lounge/:id/replies` · `DELETE /api/lounge/:id` · `DELETE /api/lounge/:postId/replies/:replyId` |

</details>

---

## 💾 Veri Saklama

Tüm veriler `data/db.json` dosyasında JSON olarak tutulur. Sıfırdan başlamak için dosyayı silip `npm run seed` çalıştırman yeterli.

> ⚠️ Gerçek kullanımda bu dosyayı **düzenli olarak yedekle** ve demo şifrelerini değiştir.

---

<div align="center">

👨‍💻 Geliştirici: **[Murat Agit Çınar](https://github.com/muraat0)** · 🌐 [cinarsoftware.com](https://www.cinarsoftware.com)

⭐ Projeyi beğendiysen yıldız vermeyi unutma!

</div>
