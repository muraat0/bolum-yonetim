CREATE TABLE academic_titles (
  title text PRIMARY KEY,
  abbr  text NOT NULL
);
INSERT INTO academic_titles (title, abbr) VALUES
  ('Araştırma Görevlisi', 'Arş. Gör.'),
  ('Öğretim Görevlisi',   'Öğr. Gör.'),
  ('Dr. Öğretim Üyesi',   'Dr. Öğr. Üyesi'),
  ('Doçent',              'Doç. Dr.'),
  ('Profesör',            'Prof. Dr.');

CREATE TABLE departments (
  id         text PRIMARY KEY,
  name       text NOT NULL,
  code       text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);

CREATE TABLE users (
  id            text PRIMARY KEY,
  role          text NOT NULL CHECK (role IN ('admin', 'teacher')),
  name          text NOT NULL,
  title         text REFERENCES academic_titles (title),
  email         text NOT NULL UNIQUE CHECK (email = lower(email)),
  password      text NOT NULL,
  department_id text REFERENCES departments (id) ON DELETE SET NULL,
  office        text NOT NULL DEFAULT '',
  phone         text NOT NULL DEFAULT '',
  expertise     text NOT NULL DEFAULT '',
  created_at    timestamptz NOT NULL DEFAULT clock_timestamp()
);

-- Unvanı kısaltmasıyla birlikte gösterir. Parola alanını bilerek içermez.
CREATE VIEW staff AS
SELECT u.id, u.role, u.name, u.title, u.email, u.department_id, u.office, u.phone, u.expertise, u.created_at,
       CASE WHEN u.role = 'teacher' AND t.abbr IS NOT NULL AND NOT starts_with(u.name, t.abbr)
            THEN t.abbr || ' ' || u.name
            ELSE u.name
       END AS display_name
FROM users u
LEFT JOIN academic_titles t ON t.title = u.title;

CREATE TABLE sessions (
  id         text PRIMARY KEY,
  user_id    text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);

CREATE TABLE courses (
  id            text PRIMARY KEY,
  name          text NOT NULL,
  code          text NOT NULL,
  department_id text NOT NULL REFERENCES departments (id),
  teacher_id    text NOT NULL REFERENCES users (id),
  term          text NOT NULL,
  credits       int  NOT NULL CHECK (credits BETWEEN 1 AND 15),
  ects          int  NOT NULL CHECK (ects BETWEEN 1 AND 30),
  schedule      text NOT NULL DEFAULT '',
  room          text NOT NULL DEFAULT '',
  syllabus      text NOT NULL DEFAULT '',
  created_at    timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX courses_teacher_idx ON courses (teacher_id);
CREATE INDEX courses_department_idx ON courses (department_id);

CREATE TABLE meetings (
  id            text PRIMARY KEY,
  title         text NOT NULL,
  department_id text REFERENCES departments (id) ON DELETE SET NULL,
  date          date NOT NULL,
  time          time NOT NULL,
  location      text NOT NULL,
  type          text NOT NULL,
  agenda        text NOT NULL,
  decisions     text NOT NULL DEFAULT '',
  organizer_id  text REFERENCES users (id) ON DELETE SET NULL,
  created_at    timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX meetings_date_idx ON meetings (date);

CREATE TABLE meeting_attendees (
  meeting_id text NOT NULL REFERENCES meetings (id) ON DELETE CASCADE,
  user_id    text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  status     text NOT NULL CHECK (status IN ('katiliyor', 'mazeretli', 'bekliyor')),
  note       text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (meeting_id, user_id)
);

CREATE TABLE tasks (
  id            text PRIMARY KEY,
  title         text NOT NULL,
  description   text NOT NULL DEFAULT '',
  category      text NOT NULL,
  assignee_id   text REFERENCES users (id) ON DELETE SET NULL,
  department_id text REFERENCES departments (id) ON DELETE SET NULL,
  due_date      date,
  priority      text NOT NULL CHECK (priority IN ('normal', 'yuksek', 'acil')),
  status        text NOT NULL DEFAULT 'bekliyor' CHECK (status IN ('bekliyor', 'devam', 'tamamlandi')),
  created_by    text REFERENCES users (id) ON DELETE SET NULL,
  created_at    timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX tasks_assignee_idx ON tasks (assignee_id);

CREATE TABLE exams (
  id          text PRIMARY KEY,
  course_id   text NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
  type        text NOT NULL,
  date        date NOT NULL,
  time        time NOT NULL,
  room        text NOT NULL,
  observer_id text REFERENCES users (id) ON DELETE SET NULL,
  notes       text NOT NULL DEFAULT '',
  created_by  text REFERENCES users (id) ON DELETE SET NULL,
  created_at  timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX exams_course_idx ON exams (course_id);
CREATE INDEX exams_date_idx ON exams (date);

CREATE TABLE announcements (
  id            text PRIMARY KEY,
  category      text NOT NULL,
  department_id text REFERENCES departments (id) ON DELETE SET NULL,
  title         text NOT NULL,
  body          text NOT NULL,
  pinned        boolean NOT NULL DEFAULT false,
  author_id     text REFERENCES users (id) ON DELETE SET NULL,
  author_name   text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT clock_timestamp()
);

CREATE TABLE announcement_reads (
  announcement_id text NOT NULL REFERENCES announcements (id) ON DELETE CASCADE,
  user_id         text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  PRIMARY KEY (announcement_id, user_id)
);

CREATE TABLE lounge_posts (
  id         text PRIMARY KEY,
  author_id  text REFERENCES users (id) ON DELETE SET NULL,
  body       text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);

CREATE TABLE lounge_replies (
  id         text PRIMARY KEY,
  post_id    text NOT NULL REFERENCES lounge_posts (id) ON DELETE CASCADE,
  author_id  text REFERENCES users (id) ON DELETE SET NULL,
  body       text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX lounge_replies_post_idx ON lounge_replies (post_id);
