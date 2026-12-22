// Akademik Bölüm Yönetim Sistemi Demo Verisi. Sıfırlamak için: npm run seed -- --reset
const { openDatabase, id } = require('./db');
const { hashPassword } = require('./auth');
const { dateInDays } = require('./dates');

async function insert(query, table, row) {
  const cols = Object.keys(row);
  const marks = cols.map((_, i) => '$' + (i + 1));
  await query(`INSERT INTO ${table} (${cols.join(', ')}) VALUES (${marks.join(', ')})`, Object.values(row));
  return row;
}

// Demo veriyi ekler. Zaten varsa dokunmaz ve false döndürür.
async function seed(db, { reset = false } = {}) {
  return db.tx(async (query) => {
    const add = (table, row) => insert(query, table, row);

    if (reset) await query('TRUNCATE departments, users, courses, meetings, tasks, exams, announcements, lounge_posts CASCADE', []);
    if ((await query("SELECT 1 FROM users WHERE email = 'admin@ornek.com'", [])).length) return false;

    const dep = await add('departments', { id: id(), name: 'Bilişim Sistemleri ve Teknolojileri', code: 'BST' });

    const admin = await add('users', {
      id: id(), role: 'admin', name: 'Bölüm Başkanı', title: 'Profesör',
      email: 'admin@ornek.com', password: hashPassword('123456'),
      department_id: dep.id, office: 'Müh. A-301', phone: '4100',
      expertise: 'Yazılım Mimarileri ve Akademik Yönetim',
    });
    const teacher1 = await add('users', {
      id: id(), role: 'teacher', name: 'Murat Agit Çınar', title: 'Öğretim Görevlisi',
      email: 'muratagitcinar@gmail.com', password: hashPassword('123456'),
      department_id: dep.id, office: 'Müh. B-204', phone: '4125',
      expertise: 'Veri Tabanı Yönetim Sistemleri, Dağıtık Sistemler, Ağ Programlama',
    });
    const teacher2 = await add('users', {
      id: id(), role: 'teacher', name: 'Ayşe Yılmaz', title: 'Dr. Öğretim Üyesi',
      email: 'ogretmen@ornek.com', password: hashPassword('123456'),
      department_id: dep.id, office: 'Müh. B-210', phone: '4132',
      expertise: 'Veri Yapıları, Algoritma Analizi, Yapay Zeka',
    });

    const course1 = await add('courses', {
      id: id(), name: 'Veri Tabanı Yönetim Sistemleri', code: 'BST204',
      department_id: dep.id, teacher_id: teacher1.id, term: 'Güz',
      credits: 4, ects: 6, schedule: 'Salı 09:00 - 12:00', room: 'Bilgisayar Lab-1',
      syllabus: 'Hafta 1-4: İlişkisel Veri Modeli ve İleri SQL\nHafta 5-8: İndeksleme, Sorgu Optimizasyonu ve Execution Plan\nHafta 9-14: Transaction Yönetimi, ACID ve PostgreSQL/SQL Server Yönetimi',
    });
    await add('courses', {
      id: id(), name: 'Veri Yapıları ve Algoritmalar', code: 'BST201',
      department_id: dep.id, teacher_id: teacher2.id, term: 'Güz',
      credits: 3, ects: 5, schedule: 'Çarşamba 13:00 - 16:00', room: 'Amfi-2',
      syllabus: 'Bağlı Listeler, Yığın, Kuyruk, Ağaç Yapıları, Graf Algoritmaları ve Karmaşıklık Analizi.',
    });

    const meeting = await add('meetings', {
      id: id(), title: 'Güz Dönemi Bölüm Akademik Kurul & Sınav Koordinasyon Toplantısı',
      department_id: dep.id, date: dateInDays(3), time: '14:30',
      location: 'Bölüm Başkanlığı Toplantı Salonu (Kat 3)', type: 'Bölüm Kurulu',
      agenda: '1. Dönem içi ders işleyişlerinin ve laboratuvar ihtiyaçlarının değerlendirilmesi\n2. Vize sınav takvimi ve gözetmenlik dağılımının onaylanması\n3. Staj ve muafiyet komisyonu raporlarının görüşülmesi',
      organizer_id: admin.id,
    });
    await add('meeting_attendees', { meeting_id: meeting.id, user_id: admin.id, status: 'katiliyor', note: 'Bölüm Başkanı' });

    await add('tasks', {
      id: id(), title: 'Yaz Stajı Dosyalarının Değerlendirilmesi',
      description: 'Bölüm staj komisyonu kapsamında teslim edilen staj defterlerinin incelenmesi.',
      category: 'Staj Komisyonu', assignee_id: teacher1.id, department_id: dep.id,
      due_date: dateInDays(7), priority: 'yuksek', status: 'devam', created_by: admin.id,
    });
    await add('tasks', {
      id: id(), title: 'Vize Sınav Takvimi Taslağının Hazırlanması',
      description: 'Amfi çakışmaları kontrol edilerek taslak listenin paylaşılması.',
      category: 'Ders & Sınav Programı', assignee_id: teacher2.id, department_id: dep.id,
      due_date: dateInDays(5), priority: 'acil', status: 'bekliyor', created_by: admin.id,
    });

    await add('exams', {
      id: id(), course_id: course1.id, type: 'Vize Sınavı', date: dateInDays(10), time: '10:30',
      room: 'Amfi-1 & Bilgisayar Lab-1', observer_id: teacher2.id, notes: 'Uygulamalı SQL sınavı', created_by: admin.id,
    });

    const ann = await add('announcements', {
      id: id(), category: 'Bölüm Başkanlığı', department_id: dep.id,
      title: 'Güz Dönemi Bölüm Kurul Toplantısı ve Sınav Evrakları Hakkında',
      body: 'Değerli öğretim elemanlarımız, bu hafta yapılacak Bölüm Kurulu toplantımıza katılım durumunuzu sağ paneldeki bildirim alanından onaylamanızı rica ederim. Ayrıca vize sınav sorularının sınavdan en az 3 gün önce kapalı zarfla bölüm sekreterliğine teslim edilmesi gerekmektedir.',
      pinned: true, author_id: admin.id, author_name: admin.name,
    });
    await add('announcement_reads', { announcement_id: ann.id, user_id: admin.id });
    return true;
  });
}

module.exports = { seed };

if (require.main === module) {
  require('dotenv').config({ quiet: true });
  (async () => {
    const db = await openDatabase();
    const added = await seed(db, { reset: process.argv.includes('--reset') });
    console.log(added ? 'Akademik Bölüm Yönetim Sistemi demo verisi hazırlandı.' : 'Demo veri zaten mevcut (sıfırlamak için: npm run seed -- --reset)');
    await db.close();
  })().catch((e) => { console.error(`Demo veri eklenemedi: ${e.message || e.code}`); process.exit(1); });
}
