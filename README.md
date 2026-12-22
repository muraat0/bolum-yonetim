<div align="center">

# 🎓 Bölüm Yönetim Sistemi

**Üniversite bölümleri için akademik kurul, toplantı, görev, ders yükü ve sınav koordinasyon portalı**

![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)
![JavaScript](https://img.shields.io/badge/Vanilla_JS-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)

[![CI](https://github.com/muraat0/bolum-yonetim/actions/workflows/ci.yml/badge.svg)](https://github.com/muraat0/bolum-yonetim/actions/workflows/ci.yml)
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

> 💡 Denemek için ayrı bir veritabanı sunucusu gerekmez. Uygulama, gömülü PostgreSQL (PGlite) ile açılır; `baslat.bat` dosyasına çift tıklamak yeter. Gerçek kullanımda `DATABASE_URL` ile PostgreSQL sunucusuna bağlanır.

---

## 🖼️ Ekran Görüntüleri

| Giriş | Pano |
|:-:|:-:|
| ![Giriş ekranı](docs/giris.png) | ![Pano](docs/pano.png) |

| Toplantılar | Dersler |
|:-:|:-:|
| ![Toplantılar](docs/toplantilar.png) | ![Dersler](docs/dersler.png) |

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
- ⏳ 15 dakikada 10 hatalı girişten sonra giriş geçici olarak kilitlenir
- 🧮 Tüm sorgular parametrelidir; ilişkiler yabancı anahtar ve `CHECK` kısıtlarıyla korunur

---

## 🚀 Kurulum

### ⚡ Hızlı başlangıç (Windows)

`baslat.bat` dosyasına **çift tıkla**. Bağımlılıkları kurar, demo veriyi yükler, sunucuyu başlatır ve tarayıcıyı açar. 🎉

### 🛠️ Manuel kurulum

> Gereksinim: [Node.js](https://nodejs.org) 22 veya üzeri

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

### 🐳 Docker ile (PostgreSQL sunucusu dahil)

```bash
docker compose up --build
docker compose exec app node backend/seed.js   # demo veri (isteğe bağlı)
```

### ⚙️ Ortam değişkenleri

`.env.example` dosyasını `.env` olarak kopyalayıp düzenleyebilirsin:

| Değişken | Varsayılan | Açıklama |
|---|---|---|
| `PORT` | `3000` | Sunucu portu |
| `DATABASE_URL` | — | PostgreSQL bağlantı adresi. Boşsa gömülü PostgreSQL (`data/pg`) kullanılır |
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
│   ├── server.js     ▶️ Başlangıç noktası
│   ├── app.js        🌐 Express uygulaması ve route kayıtları
│   ├── db.js         💾 PostgreSQL bağlantısı, transaction ve migration
│   ├── migrations/   🧱 Veritabanı şeması (SQL)
│   ├── routes/       🔌 Modül başına bir dosya (toplantı, görev, ders…)
│   ├── session.js    🍪 Oturum ve yetki kontrolü
│   ├── http.js       🧹 Girdi doğrulama ve hata yönetimi
│   ├── dates.js      📅 Türkiye saatine göre tarih
│   ├── lock.js       🔒 Gömülü veritabanının iki kez açılmasını önler
│   ├── auth.js       🔐 Şifre hash'leme (crypto.scrypt)
│   └── seed.js       🌱 Demo veri
├── 📁 frontend/      🎨 Bağımlılıksız Vanilla JS arayüz
├── 📁 test/          🧪 API, kural ve veritabanı testleri
├── 📁 .github/       ⚙️ CI (testler + Docker)
├── compose.yaml      🐳 Uygulama + PostgreSQL
└── baslat.bat        ▶️ Windows için tek tıkla başlatıcı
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

## 💾 Veri Modeli

```mermaid
erDiagram
    departments ||--o{ users : "kadro"
    departments ||--o{ courses : "ders"
    users ||--o{ courses : "verir"
    courses ||--o{ exams : "sınav"
    users ||--o{ meetings : "düzenler"
    meetings ||--o{ meeting_attendees : "katılım"
    users ||--o{ meeting_attendees : "yanıt"
    users ||--o{ tasks : "sorumlu"
    users ||--o{ announcements : "yazar"
    announcements ||--o{ announcement_reads : "okundu"
    lounge_posts ||--o{ lounge_replies : "yanıt"
    users ||--o{ sessions : "oturum"
```

Şema `backend/migrations/` klasöründedir. Uygulama açılırken henüz çalışmamış dosyaları sırayla, her birini ayrı bir transaction içinde uygular.

> ⚠️ Gerçek kullanımda veritabanını **düzenli olarak yedekle** ve demo şifrelerini değiştir. Gömülü PostgreSQL'de `npm run seed` komutunu sunucu kapalıyken çalıştır.

---

## 🧪 Testler

```bash
npm test
```

Testler gerçek HTTP istekleri ve bellekte çalışan gerçek bir PostgreSQL kullanır; kurulum gerekmez. CI, aynı API testlerini Docker içindeki uygulama ve PostgreSQL sunucusuyla da çalıştırır.

---

<div align="center">

👨‍💻 Geliştirici: **[Murat Agit Çınar](https://github.com/muraat0)** · 🌐 [cinarsoftware.com](https://www.cinarsoftware.com)

⭐ Projeyi beğendiysen yıldız vermeyi unutma!

</div>
