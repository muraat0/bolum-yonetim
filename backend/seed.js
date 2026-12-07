// Akademik Bölüm Yönetim Sistemi Demo Verisi. Sıfırlamak için: npm run seed -- --reset
const { data, save, id } = require('./db');
const { hashPassword } = require('./auth');

const reset = process.argv.includes('--reset');

if (reset) {
  data.users = []; data.departments = []; data.courses = [];
  data.meetings = []; data.tasks = []; data.exams = [];
  data.announcements = []; data.loungePosts = [];
}

if (data.users.some((u) => u.email === 'admin@ornek.com')) {
  console.log('Demo veri zaten mevcut (sıfırlamak için: npm run seed -- --reset)');
  process.exit(0);
}

const dep = { id: id(), name: 'Bilişim Sistemleri ve Teknolojileri', code: 'BST', createdAt: Date.now() };
data.departments.push(dep);

const admin = {
  id: id(), role: 'admin', name: 'Bölüm Başkanı', title: 'Profesör',
  email: 'admin@ornek.com', password: hashPassword('123456'),
  departmentId: dep.id, office: 'Müh. A-301', phone: '4100',
  expertise: 'Yazılım Mimarileri ve Akademik Yönetim', createdAt: Date.now()
};

const teacher1 = {
  id: id(), role: 'teacher', name: 'Murat Agit Çınar', title: 'Öğretim Görevlisi',
  email: 'muratagitcinar@gmail.com', password: hashPassword('123456'),
  departmentId: dep.id, office: 'Müh. B-204', phone: '4125',
  expertise: 'Veri Tabanı Yönetim Sistemleri, Dağıtık Sistemler, Ağ Programlama', createdAt: Date.now()
};

const teacher2 = {
  id: id(), role: 'teacher', name: 'Ayşe Yılmaz', title: 'Dr. Öğretim Üyesi',
  email: 'ogretmen@ornek.com', password: hashPassword('123456'),
  departmentId: dep.id, office: 'Müh. B-210', phone: '4132',
  expertise: 'Veri Yapıları, Algoritma Analizi, Yapay Zeka', createdAt: Date.now()
};

data.users.push(admin, teacher1, teacher2);

const course1 = {
  id: id(), name: 'Veri Tabanı Yönetim Sistemleri', code: 'BST204',
  departmentId: dep.id, teacherId: teacher1.id, term: 'Güz',
  credits: 4, ects: 6, schedule: 'Salı 09:00 - 12:00', room: 'Bilgisayar Lab-1',
  syllabus: 'Hafta 1-4: İlişkisel Veri Modeli ve İleri SQL\nHafta 5-8: İndeksleme, Sorgu Optimizasyonu ve Execution Plan\nHafta 9-14: Transaction Yönetimi, ACID ve PostgreSQL/SQL Server Yönetimi',
  createdAt: Date.now()
};

const course2 = {
  id: id(), name: 'Veri Yapıları ve Algoritmalar', code: 'BST201',
  departmentId: dep.id, teacherId: teacher2.id, term: 'Güz',
  credits: 3, ects: 5, schedule: 'Çarşamba 13:00 - 16:00', room: 'Amfi-2',
  syllabus: 'Bağlı Listeler, Yığın, Kuyruk, Ağaç Yapıları, Graf Algoritmaları ve Karmaşıklık Analizi.',
  createdAt: Date.now()
};

data.courses.push(course1, course2);

const nextWeekDate = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
data.meetings.push({
  id: id(),
  title: 'Güz Dönemi Bölüm Akademik Kurul & Sınav Koordinasyon Toplantısı',
  departmentId: dep.id,
  date: nextWeekDate,
  time: '14:30',
  location: 'Bölüm Başkanlığı Toplantı Salonu (Kat 3)',
  type: 'Bölüm Kurulu',
  agenda: '1. Dönem içi ders işleyişlerinin ve laboratuvar ihtiyaçlarının değerlendirilmesi\n2. Vize sınav takvimi ve gözetmenlik dağılımının onaylanması\n3. Staj ve muafiyet komisyonu raporlarının görüşülmesi',
  decisions: '',
  organizerId: admin.id,
  attendees: [
    { userId: admin.id, status: 'katiliyor', note: 'Bölüm Başkanı', updatedAt: Date.now() }
  ],
  createdAt: Date.now()
});

data.tasks.push(
  {
    id: id(),
    title: 'Yaz Stajı Dosyalarının Değerlendirilmesi',
    description: 'Bölüm staj komisyonu kapsamında teslim edilen staj defterlerinin incelenmesi.',
    category: 'Staj Komisyonu',
    assigneeId: teacher1.id,
    departmentId: dep.id,
    dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    priority: 'yuksek',
    status: 'devam',
    createdBy: admin.id,
    createdAt: Date.now()
  },
  {
    id: id(),
    title: 'Vize Sınav Takvimi Taslağının Hazırlanması',
    description: 'Amfi çakışmaları kontrol edilerek taslak listenin paylaşılması.',
    category: 'Ders & Sınav Programı',
    assigneeId: teacher2.id,
    departmentId: dep.id,
    dueDate: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
    priority: 'acil',
    status: 'bekliyor',
    createdBy: admin.id,
    createdAt: Date.now()
  }
);

data.exams.push({
  id: id(),
  courseId: course1.id,
  type: 'Vize Sınavı',
  date: new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10),
  time: '10:30',
  room: 'Amfi-1 & Bilgisayar Lab-1',
  observerId: teacher2.id,
  notes: 'Uygulamalı SQL sınavı',
  createdAt: Date.now()
});

data.announcements.push({
  id: id(),
  category: 'Bölüm Başkanlığı',
  departmentId: dep.id,
  title: 'Güz Dönemi Bölüm Kurul Toplantısı ve Sınav Evrakları Hakkında',
  body: 'Değerli öğretim elemanlarımız, bu hafta yapılacak Bölüm Kurulu toplantımıza katılım durumunuzu sağ paneldeki bildirim alanından onaylamanızı rica ederim. Ayrıca vize sınav sorularının sınavdan en az 3 gün önce kapalı zarfla bölüm sekreterliğine teslim edilmesi gerekmektedir.',
  pinned: true,
  authorId: admin.id,
  authorName: 'Prof. Dr. Bölüm Başkanı',
  readBy: [admin.id],
  createdAt: Date.now() - 3600000
});

save();
console.log('Akademik Bölüm Yönetim Sistemi demo verisi hazırlandı.');