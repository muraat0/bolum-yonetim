/* Akademik Bölüm Yönetim Sistemi — Yalnızca Bölüm Başkanlığı & Öğretim Elemanları İçin */
(function () {
  const app = document.getElementById('app');
  const state = {
    user: null,
    msg: null,
    msgType: 'error',
    tab: 'overview', // 'overview' | 'meetings' | 'announcements' | 'tasks' | 'courses' | 'exams' | 'faculty' | 'lounge' | 'departments'
    onlyMyCourses: false,
    editingUser: null,
    editingCourse: null,
    editingDecisionsMeeting: null,
    pulse: null,
  };

  const ACADEMIC_TITLES = [
    { value: 'Araştırma Görevlisi', abbr: 'Arş. Gör.' },
    { value: 'Öğretim Görevlisi', abbr: 'Öğr. Gör.' },
    { value: 'Dr. Öğretim Üyesi', abbr: 'Dr. Öğr. Üyesi' },
    { value: 'Doçent', abbr: 'Doç. Dr.' },
    { value: 'Profesör', abbr: 'Prof. Dr.' },
  ];

  /* ───────────── Tema Yönetimi ───────────── */
  function getTheme() {
    return localStorage.getItem('bys_theme') || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  }
  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    localStorage.setItem('bys_theme', t);
  }
  if (localStorage.getItem('bys_theme')) applyTheme(localStorage.getItem('bys_theme'));

  /* ───────────── Akademik Takvim & Dönem Hesaplayıcı ───────────── */
  function getAcademicTermBadge() {
    const now = new Date();
    const m = now.getMonth() + 1;
    const y = now.getFullYear();
    if (m >= 9 || m === 1) {
      const startYear = m === 1 ? y - 1 : y;
      const termStart = new Date(startYear, 8, 21);
      const week = Math.min(16, Math.max(1, Math.ceil((now - termStart) / (7 * 86400000))));
      return `${startYear}-${startYear + 1} Güz Dönemi · ${week}. Hafta`;
    }
    if (m >= 2 && m <= 6) {
      const termStart = new Date(y, 1, 16);
      const week = Math.min(16, Math.max(1, Math.ceil((now - termStart) / (7 * 86400000))));
      return `${y - 1}-${y} Bahar Dönemi · ${week}. Hafta`;
    }
    return `${y} Yaz Öğretimi Dönemi`;
  }

  /* ───────────── SVG İkon Seti ───────────── */
  const ICONS = {
    overview: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/></svg>`,
    meetings: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/><path d="M8 14h.01"/><path d="M12 14h.01"/><path d="M16 14h.01"/><path d="M8 18h.01"/><path d="M12 18h.01"/></svg>`,
    announcements: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round"><path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/></svg>`,
    tasks: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>`,
    courses: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>`,
    exams: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
    faculty: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    departments: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 9h1"/><path d="M14 9h1"/><path d="M9 13h1"/><path d="M14 13h1"/><path d="M9 17h6"/></svg>`,
    lounge: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" x2="6" y1="2" y2="4"/><line x1="10" x2="10" y1="2" y2="4"/><line x1="14" x2="14" y1="2" y2="4"/></svg>`,
    bell: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>`,
    plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>`,
    edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
    sun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`,
    moon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`,
    logout: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>`
  };

  async function api(path, opts) {
    const res = await fetch('/api' + path, {
      method: (opts && opts.method) || 'GET',
      headers: opts && opts.body ? { 'Content-Type': 'application/json' } : undefined,
      body: opts && opts.body ? JSON.stringify(opts.body) : undefined,
      credentials: 'same-origin',
    });
    let json = null;
    try { json = await res.json(); } catch (e) { /* empty */ }
    if (!res.ok) throw new Error((json && json.error) || ('Hata ' + res.status));
    return json;
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function fmtDate(ts) { const d = new Date(ts); return d.toLocaleDateString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric' }) + ' · ' + d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }); }
  // Kullanıcının yerel saatine göre bugünden n gün sonrası (YYYY-AA-GG)
  function dateInDays(n) {
    return new Date(Date.now() + n * 86400000).toLocaleDateString('sv-SE');
  }

  function fmtShortDate(isoStr) {
    if (!isoStr) return '-';
    const d = new Date(isoStr + 'T12:00:00');
    if (isNaN(d)) return isoStr;
    return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function initials(name) {
    const clean = String(name || '?').replace(/^(Arş\.\s*Gör\.|Öğr\.\s*Gör\.|Dr\.\s*Öğr\.\s*Üyesi|Doç\.\s*Dr\.|Prof\.\s*Dr\.|Dr\.)\s*/i, '');
    return (clean || '?').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  }
  function setMsg(text, type) {
    state.msg = text;
    state.msgType = type || 'error';
    render();
    setTimeout(() => { if (state.msg === text) { state.msg = null; render(); } }, 5000);
  }
  function msgHtml() { return state.msg ? `<div class="msg ${state.msgType}">${esc(state.msg)}</div>` : ''; }
  function on(sel, evt, fn) { app.querySelectorAll(sel).forEach((el) => el.addEventListener(evt, fn)); }

  /* ───────────── Başlangıç / Kurumsal Akademik Giriş ───────────── */

  async function boot() {
    try { const { user } = await api('/me'); state.user = user; } catch (e) { state.user = null; }
    render();
  }

  function renderLogin() {
    app.innerHTML = `
      <div class="login-wrap"><div class="login-box">
        <div class="login-logo">BY</div>
        <h1>Akademik Bölüm Yönetimi</h1>
        <div class="sub">Bölüm Başkanlığı & Öğretim Elemanları Koordinasyon Portalı</div>
        <div class="card">
          ${msgHtml()}
          <form id="loginForm">
            <div class="field"><label>Kurumsal Akademisyen E-postası</label><input type="email" id="login" placeholder="isim@universite.edu.tr" required autocomplete="username"></div>
            <div class="field"><label>Şifre</label><input type="password" id="password" placeholder="••••••••" required autocomplete="current-password"></div>
            <div class="row" style="margin-top:20px"><button class="btn" type="submit" style="flex:1">Akademik Portala Giriş Yap</button></div>
          </form>
          <div class="demo-hint">
            <span class="demo-title">Hızlı Akademik Giriş (Tıkla & Doldur)</span>
            <div class="demo-pills" style="grid-template-columns: repeat(2, 1fr);">
              <div class="demo-pill" data-demo="admin@ornek.com" data-pass="123456"><b>Bölüm Başkanı</b><span>Yönetici Paneli</span></div>
              <div class="demo-pill" data-demo="ogretmen@ornek.com" data-pass="123456"><b>Öğretim Üyesi</b><span>Akademisyen Paneli</span></div>
            </div>
          </div>
        </div>
      </div></div>`;

    on('[data-demo]', 'click', (e) => {
      const target = e.currentTarget;
      app.querySelector('#login').value = target.dataset.demo;
      app.querySelector('#password').value = target.dataset.pass || '123456';
      app.querySelector('#login').focus();
    });

    app.querySelector('#loginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const login = app.querySelector('#login').value;
        const password = app.querySelector('#password').value;
        const { user } = await api('/auth/login', { method: 'POST', body: { login, password } });
        state.user = user;
        state.tab = 'overview';
        render();
      } catch (err) { setMsg(err.message); }
    });
  }

  async function logout() {
    await api('/auth/logout', { method: 'POST' }).catch(() => {});
    state.user = null;
    state.tab = 'overview';
    state.editingUser = null;
    state.editingCourse = null;
    state.editingDecisionsMeeting = null;
    render();
  }

  /* ───────────── Menü Yapısı & Sağ Bildirim Çubuğu (Right Rail) ───────────── */

  function roleLabel(r) {
    if (r === 'admin') return 'Bölüm Başkanı / Yönetici';
    return (state.user && state.user.title) ? state.user.title : 'Öğretim Elemanı';
  }

  function getNavItems() {
    const pulse = state.pulse || {};
    const items = [
      { key: 'overview', label: 'Bölüm Özeti' },
      { key: 'meetings', label: 'Kurul & Toplantılar', badge: pulse.pendingRsvpCount || 0 },
      { key: 'announcements', label: 'Duyuru & Resmi Yazı', badge: pulse.unreadAnnCount || 0 },
      { key: 'tasks', label: 'Komisyon & Görevler' },
      { key: 'courses', label: state.user.role === 'admin' ? 'Dersler & Yükler' : 'Derslerim & Müfredat' },
      { key: 'exams', label: 'Sınav & Gözetmenlik' },
      { key: 'faculty', label: 'Akademik Kadro' },
      { key: 'lounge', label: 'Öğretmenler Odası' },
    ];
    if (state.user.role === 'admin') {
      items.push({ key: 'departments', label: 'Bölüm Tanımları' });
    }
    return items;
  }

  function navButtonsHtml(items, activeKey) {
    return items.map((it) => `<button data-nav="${it.key}" class="${it.key === activeKey ? 'active' : ''}">
      <span class="nav-ic">${ICONS[it.key] || '•'}</span>
      <span class="nav-label" style="flex:1">${esc(it.label)}</span>
      ${it.badge ? `<span class="nav-badge">${it.badge}</span>` : ''}
    </button>`).join('');
  }

  function rightRailHtml() {
    const p = state.pulse;
    if (!p) return `<aside class="right-rail"><div class="empty">Bildirimler yükleniyor…</div></aside>`;

    const meetingsHtml = p.upcomingMeetings && p.upcomingMeetings.length
      ? p.upcomingMeetings.map((m) => {
          const statusBadge = m.myStatus === 'katiliyor'
            ? '<span class="badge var">Katılıyorum</span>'
            : m.myStatus === 'mazeretli'
              ? '<span class="badge yok">Mazeretli</span>'
              : '<span class="badge izinli">Yanıt Bekliyor</span>';
          return `
            <div class="rail-item ${m.myStatus === 'bekliyor' ? 'rail-alert' : ''}">
              <div class="row between" style="align-items:flex-start;gap:6px">
                <b style="font-size:13px;line-height:1.35">${esc(m.title)}</b>
                ${statusBadge}
              </div>
              <div class="muted" style="margin-top:4px;font-size:11.5px">
                📅 ${esc(fmtShortDate(m.date))} · 🕒 ${esc(m.time)}<br>
                📍 ${esc(m.location)}
              </div>
              <div class="rail-rsvp-btns">
                <button type="button" class="rsvp-mini ${m.myStatus === 'katiliyor' ? 'active-var' : ''}" data-quick-rsvp="${m.id}" data-status="katiliyor">✓ Katılacağım</button>
                <button type="button" class="rsvp-mini ${m.myStatus === 'mazeretli' ? 'active-yok' : ''}" data-quick-rsvp="${m.id}" data-status="mazeretli">✕ Mazeretliyim</button>
              </div>
            </div>`;
        }).join('')
      : '<div class="rail-empty">Yaklaşan kurul veya toplantı bulunmuyor.</div>';

    const annHtml = p.recentAnnouncements && p.recentAnnouncements.length
      ? p.recentAnnouncements.slice(0, 3).map((a) => `
          <div class="rail-item" data-open-ann-tab="1" style="cursor:pointer">
            <div class="row between" style="gap:6px">
              <span class="badge ${a.pinned ? 'izinli' : 'genel'}" style="font-size:10.5px">${a.pinned ? '📌 Sabit' : esc(a.category)}</span>
              ${!a.isRead ? '<span class="unread-dot" title="Yeni Duyuru"></span>' : ''}
            </div>
            <div style="font-weight:700;font-size:12.5px;margin-top:5px;color:var(--text-strong)">${esc(a.title)}</div>
            <div class="muted" style="font-size:11px;margin-top:3px">${esc(a.authorName)}</div>
          </div>
        `).join('')
      : '<div class="rail-empty">Henüz duyuru yok.</div>';

    const tasksHtml = p.myActiveTasks && p.myActiveTasks.length
      ? p.myActiveTasks.slice(0, 3).map((t) => `
          <div class="rail-item" data-open-tasks-tab="1" style="cursor:pointer">
            <div class="row between">
              <span class="badge ders" style="font-size:10.5px">${esc(t.category)}</span>
              ${t.dueDate ? `<span class="muted" style="font-size:11px">Son: ${esc(fmtShortDate(t.dueDate))}</span>` : ''}
            </div>
            <div style="font-weight:700;font-size:12.5px;margin-top:5px">${esc(t.title)}</div>
            <div class="muted" style="font-size:11px;margin-top:2px">Sorumlu: ${esc(t.assigneeName)}</div>
          </div>
        `).join('')
      : '<div class="rail-empty">Açık komisyon veya idari görev yok.</div>';

    return `
      <aside class="right-rail">
        <div class="rail-section">
          <div class="rail-head">
            <span>🔔 Toplantı Bildirimleri</span>
            <button type="button" class="link" style="font-size:11.5px;padding:2px 6px" data-go-tab="meetings">Tümü →</button>
          </div>
          ${meetingsHtml}
        </div>
        <div class="rail-section">
          <div class="rail-head">
            <span>📢 Son Bölüm Duyuruları</span>
            <button type="button" class="link" style="font-size:11.5px;padding:2px 6px" data-go-tab="announcements">Tümü →</button>
          </div>
          ${annHtml}
        </div>
        <div class="rail-section">
          <div class="rail-head">
            <span>📋 Aktif Komisyon & Görevler</span>
            <button type="button" class="link" style="font-size:11.5px;padding:2px 6px" data-go-tab="tasks">Tümü →</button>
          </div>
          ${tasksHtml}
        </div>
      </aside>
    `;
  }

  function shell(contentHtml) {
    const navItems = getNavItems();
    const navHtml = navButtonsHtml(navItems, state.tab);
    const curTheme = getTheme();
    const todayStr = new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const termBadge = getAcademicTermBadge();
    const pendingAlerts = ((state.pulse && state.pulse.pendingRsvpCount) || 0) + ((state.pulse && state.pulse.unreadAnnCount) || 0);

    app.innerHTML = `
      <div class="layout">
        <aside class="sidebar">
          <div class="brand">
            <div class="brand-badge">BY</div>
            <div><div class="brand-title">Bölüm Yönetim</div><div class="brand-sub">${esc(roleLabel(state.user.role))}</div></div>
          </div>
          <div class="side-section-label">Akademik Yönetim</div>
          <nav class="side-nav">${navHtml}</nav>
          <div class="side-foot">
            <div class="side-user-card">
              <div class="avatar">${esc(initials(state.user.name))}</div>
              <div class="u-info"><div class="u-name" title="${esc(state.user.name)}">${esc(state.user.name)}</div><div class="u-role">${esc(state.user.email || '')}</div></div>
            </div>
            <button class="btn-logout-side" id="logoutBtn">${ICONS.logout} <span>Oturumu Kapat</span></button>
          </div>
        </aside>
        <div class="main">
          <header class="topbar">
            <div class="topbar-left">
              <span class="role-pill">${esc(roleLabel(state.user.role))}</span>
              <span class="term-pill">🏛️ ${esc(termBadge)}</span>
              <span class="topbar-date">${esc(todayStr)}</span>
            </div>
            <div class="topbar-right">
              <button type="button" class="notif-pill" id="topNotifBtn" title="Toplantı ve Duyuru Bildirimleri">
                ${ICONS.bell}
                <span>${pendingAlerts > 0 ? `${pendingAlerts} Yeni Bildirim` : 'Bildirimler Güncel'}</span>
              </button>
              <button class="theme-btn" id="themeToggleBtn" title="Temayı Değiştir">${curTheme === 'dark' ? ICONS.sun : ICONS.moon}</button>
            </div>
          </header>
          <header class="mobile-bar">
            <div class="brand-badge small">BY</div>
            <div class="mb-title">Bölüm Yönetim</div>
            <button class="theme-btn" id="themeToggleBtnMobile" style="width:30px;height:30px;margin-right:4px">${curTheme === 'dark' ? ICONS.sun : ICONS.moon}</button>
            <button class="link" id="logoutBtnMobile">Çıkış</button>
          </header>
          <nav class="mobile-tabs">${navHtml}</nav>
          <div class="workspace">
            <div class="content">${msgHtml()}${contentHtml}</div>
            ${rightRailHtml()}
          </div>
        </div>
      </div>`;

    on('[data-nav]', 'click', (e) => {
      state.tab = e.currentTarget.dataset.nav;
      state.editingUser = null;
      state.editingCourse = null;
      state.editingDecisionsMeeting = null;
      render();
    });

    on('[data-go-tab]', 'click', (e) => {
      state.tab = e.currentTarget.dataset.goTab;
      render();
    });

    on('[data-open-ann-tab]', 'click', () => { state.tab = 'announcements'; render(); });
    on('[data-open-tasks-tab]', 'click', () => { state.tab = 'tasks'; render(); });

    app.querySelector('#topNotifBtn')?.addEventListener('click', () => {
      state.tab = (state.pulse && state.pulse.pendingRsvpCount > 0) ? 'meetings' : 'announcements';
      render();
    });

    on('[data-quick-rsvp]', 'click', async (e) => {
      const btn = e.currentTarget;
      const mid = btn.dataset.quickRsvp;
      const status = btn.dataset.status;
      try {
        await api(`/meetings/${mid}/rsvp`, { method: 'POST', body: { status, note: '' } });
        setMsg(status === 'katiliyor' ? 'Toplantıya katılımınız onaylandı.' : 'Mazeret durumunuz bildirildi.', 'ok');
      } catch (err) { setMsg(err.message); }
    });

    app.querySelector('#logoutBtn').addEventListener('click', logout);
    app.querySelector('#logoutBtnMobile').addEventListener('click', logout);

    const toggleTheme = () => {
      const next = getTheme() === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      render();
    };
    app.querySelector('#themeToggleBtn')?.addEventListener('click', toggleTheme);
    app.querySelector('#themeToggleBtnMobile')?.addEventListener('click', toggleTheme);
  }

  /* ───────────── 1. Bölüm Özeti (Dashboard) ───────────── */

  async function overviewView() {
    const p = state.pulse || {};
    const st = p.stats || {};
    const pendingMeetings = (p.upcomingMeetings || []).filter((m) => m.myStatus === 'bekliyor');

    return `
      <div class="page-head">
        <div>
          <h1>Bölüm Koordinasyon Özeti</h1>
          <div class="sub">Hoş geldiniz, <b>${esc(state.user.name)}</b> — Akademik kurul, duyuru, komisyon ve sınav takvimi özeti</div>
        </div>
        <div class="row">
          <button class="btn small" data-go-tab="meetings">+ Toplantı Planla</button>
          <button class="btn small secondary" data-go-tab="announcements">+ Duyuru Yayınla</button>
        </div>
      </div>

      ${pendingMeetings.length ? `
        <div class="alert-banner">
          <div>
            <b>🔔 Katılım Yanıtınızı Bekleyen ${pendingMeetings.length} Akademik Toplantı Var!</b>
            <div style="font-size:13px;margin-top:3px">En yakın toplantı: <b>${esc(pendingMeetings[0].title)}</b> (${esc(fmtShortDate(pendingMeetings[0].date))} · ${esc(pendingMeetings[0].time)} — ${esc(pendingMeetings[0].location)})</div>
          </div>
          <button class="btn small" data-go-tab="meetings">Toplantıyı İncele & Yanıtla →</button>
        </div>
      ` : ''}

      <div class="grid">
        <div class="stat">
          <div><div class="num">${st.teacherCount || 0}</div><div class="label">Akademik Personel</div></div>
          <div class="stat-icon">${ICONS.faculty}</div>
        </div>
        <div class="stat c-crimson">
          <div><div class="num">${st.upcomingMeetingCount || 0}</div><div class="label">Yaklaşan Toplantı</div></div>
          <div class="stat-icon">${ICONS.meetings}</div>
        </div>
        <div class="stat c-amber">
          <div><div class="num">${st.openTaskCount || 0}</div><div class="label">Aktif Komisyon Görevi</div></div>
          <div class="stat-icon">${ICONS.tasks}</div>
        </div>
        <div class="stat c-green">
          <div><div class="num">${st.courseCount || 0}</div><div class="label">Açılan Dönem Dersi</div></div>
          <div class="stat-icon">${ICONS.courses}</div>
        </div>
      </div>

      <div class="two-col-grid">
        <div class="card">
          <div class="row between" style="margin-bottom:12px">
            <h2 style="margin:0">${ICONS.meetings} Yaklaşan Bölüm Toplantıları</h2>
            <button class="link" data-go-tab="meetings">Tümünü Gör</button>
          </div>
          ${(p.upcomingMeetings && p.upcomingMeetings.length) ? p.upcomingMeetings.map((m) => `
            <div class="list-item">
              <div class="item-main">
                <div class="item-avatar">${ICONS.meetings}</div>
                <div>
                  <b>${esc(m.title)}</b> <span class="badge genel">${esc(m.type)}</span><br>
                  <span class="muted">📅 ${esc(fmtShortDate(m.date))} · 🕒 ${esc(m.time)} · 📍 ${esc(m.location)}</span>
                </div>
              </div>
              <span class="badge ${m.myStatus === 'katiliyor' ? 'var' : m.myStatus === 'mazeretli' ? 'yok' : 'izinli'}">
                ${m.myStatus === 'katiliyor' ? 'Katılıyorum' : m.myStatus === 'mazeretli' ? 'Mazeretli' : 'Yanıt Bekliyor'}
              </span>
            </div>
          `).join('') : '<div class="empty">Planlanmış yakın tarihli toplantı bulunmuyor.</div>'}
        </div>

        <div class="card">
          <div class="row between" style="margin-bottom:12px">
            <h2 style="margin:0">${ICONS.exams} Yaklaşan Sınav & Gözetmenlikler</h2>
            <button class="link" data-go-tab="exams">Sınav Takvimi</button>
          </div>
          ${(p.upcomingExams && p.upcomingExams.length) ? p.upcomingExams.map((ex) => `
            <div class="list-item">
              <div class="item-main">
                <div class="item-avatar">${esc((ex.courseCode || 'SNV').slice(0, 3))}</div>
                <div>
                  <b>${esc(ex.courseName)}</b> <span class="badge ders">${esc(ex.type)}</span><br>
                  <span class="muted">📅 ${esc(fmtShortDate(ex.date))} · 🕒 ${esc(ex.time)} · 📍 ${esc(ex.room)} · Gözetmen: <b>${esc(ex.observerName)}</b></span>
                </div>
              </div>
            </div>
          `).join('') : '<div class="empty">Yaklaşan sınav kaydı bulunmuyor.</div>'}
        </div>
      </div>

      <div class="card">
        <div class="row between" style="margin-bottom:12px">
          <h2 style="margin:0">${ICONS.announcements} Son Bölüm Duyuruları & Resmi Yazılar</h2>
          <button class="link" data-go-tab="announcements">Duyuru Merkezine Git</button>
        </div>
        ${(p.recentAnnouncements && p.recentAnnouncements.length) ? p.recentAnnouncements.map((a) => `
          <div class="ann-item ${a.pinned ? 'pinned' : ''}">
            <div class="row between">
              <div class="ann-title">
                ${esc(a.title)}
                ${a.pinned ? '<span class="badge izinli">📌 Sabitlendi</span>' : ''}
                <span class="badge genel">${esc(a.category)}</span>
              </div>
              <span class="muted">${fmtDate(a.createdAt)}</span>
            </div>
            <div class="ann-meta">Yayınlayan: <b>${esc(a.authorName)}</b> · ${esc(a.departmentName)}</div>
            <div class="ann-body">${esc(a.body)}</div>
          </div>
        `).join('') : '<div class="empty">Henüz yayınlanmış bir duyuru bulunmuyor.</div>'}
      </div>
    `;
  }

  /* ───────────── 2. Kurul & Toplantı Yönetimi ───────────── */

  async function meetingsView() {
    const [{ meetings }, { departments }] = await Promise.all([
      api('/meetings'),
      api('/departments'),
    ]);
    const depOpts = `<option value="">Tüm Bölüm / Fakülte Geneli</option>` + departments.map((d) => `<option value="${d.id}">${esc(d.name)}</option>`).join('');

    const modalMeeting = state.editingDecisionsMeeting;
    const decisionsModalHtml = modalMeeting ? `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="row between" style="margin-bottom:12px">
            <h2 style="margin:0">${ICONS.edit} Toplantı Kararları & Tutanak</h2>
            <button type="button" class="link danger-link" id="closeDecisionModal">✕ Kapat</button>
          </div>
          <div class="muted" style="margin-bottom:10px"><b>${esc(modalMeeting.title)}</b> (${esc(fmtShortDate(modalMeeting.date))})</div>
          <form id="decisionForm">
            <div class="field">
              <label>Alınan Kurul Kararları / Tutanak Özeti</label>
              <textarea id="decisionText" rows="6" placeholder="1. Muafiyet taleplerinin kabulüne,&#10;2. Vize sınav haftasının 16-24 Kasım olarak belirlenmesine karar verilmiştir...">${esc(modalMeeting.decisions || '')}</textarea>
            </div>
            <div class="row" style="justify-content:flex-end;margin-top:14px">
              <button type="button" class="btn secondary" id="cancelDecisionBtn">İptal</button>
              <button type="submit" class="btn">Tutanağı Kaydet</button>
            </div>
          </form>
        </div>
      </div>
    ` : '';

    return `
      ${decisionsModalHtml}
      <div class="page-head">
        <div>
          <h1>Bölüm Kurulu & Akademik Toplantılar</h1>
          <div class="sub">Bölüm toplantılarını planlayın, hocalara anlık bildirim gönderin ve katılım durumlarını (LCV) takip edin</div>
        </div>
      </div>

      <div class="card">
        <h2>${ICONS.plus} Yeni Akademik Toplantı Planla & Hocalara Bildir</h2>
        <form id="meetingForm">
          <div class="row">
            <div class="field" style="flex:2">
              <label>Toplantı Başlığı</label>
              <input type="text" id="mTitle" placeholder="Örn: 2026-2027 Güz Dönemi Bölüm Akademik Kurul Toplantısı" required>
            </div>
            <div class="field" style="flex:1">
              <label>Toplantı Türü</label>
              <select id="mType">
                <option value="Bölüm Kurulu">Bölüm Kurulu</option>
                <option value="Akademik Kurul">Akademik Kurul</option>
                <option value="Komisyon Toplantısı">Komisyon Toplantısı</option>
                <option value="Müfredat & Akreditasyon">Müfredat & Akreditasyon</option>
                <option value="Sınav Koordinasyon">Sınav Koordinasyon</option>
              </select>
            </div>
            <div class="field" style="flex:1">
              <label>İlgili Bölüm</label>
              <select id="mDep">${depOpts}</select>
            </div>
          </div>
          <div class="row">
            <div class="field" style="flex:1">
              <label>Toplantı Tarihi</label>
              <input type="date" id="mDate" value="${dateInDays(0)}" required>
            </div>
            <div class="field" style="flex:1">
              <label>Saat</label>
              <input type="time" id="mTime" value="14:00" required>
            </div>
            <div class="field" style="flex:2">
              <label>Konum / Toplantı Salonu veya Online Link</label>
              <input type="text" id="mLocation" placeholder="Örn: Mühendislik Fak. Dekanlık Toplantı Salonu / Zoom" required>
            </div>
          </div>
          <div class="field">
            <label>Gündem Maddeleri</label>
            <textarea id="mAgenda" placeholder="1. Açılış ve yoklama&#10;2. Dönem içi ders yüklerinin ve sınav takviminin görüşülmesi&#10;3. Dilek ve temenniler" required></textarea>
          </div>
          <button class="btn" type="submit" style="margin-top:10px">🔔 Toplantıyı Oluştur ve Akademisyenlere Bildir</button>
        </form>
      </div>

      <div class="card">
        <h2>${ICONS.meetings} Planlanan Toplantılar & Katılım Listesi (${meetings.length})</h2>
        ${meetings.length ? meetings.map((m) => {
          const canManage = state.user.role === 'admin' || m.organizerId === state.user.id;
          return `
            <div class="meeting-card">
              <div class="row between" style="align-items:flex-start">
                <div>
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                    <span style="font-size:16.5px;font-weight:800;color:var(--text-strong)">${esc(m.title)}</span>
                    <span class="badge genel">${esc(m.type)}</span>
                    <span class="badge muted">${esc(m.departmentName)}</span>
                  </div>
                  <div class="muted" style="margin-top:6px;font-size:13px">
                    📅 <b>${esc(fmtShortDate(m.date))}</b> · 🕒 <b>${esc(m.time)}</b> · 📍 <b>${esc(m.location)}</b> · Düzenleyen: ${esc(m.organizerName)}
                  </div>
                </div>
                <div class="row">
                  ${canManage ? `<button type="button" class="btn small secondary" data-edit-decisions='${esc(JSON.stringify(m))}'>📝 Karar / Tutanak Yaz</button>` : ''}
                  ${canManage ? `<button type="button" class="link danger-link" data-del-meeting="${m.id}">Sil</button>` : ''}
                </div>
              </div>

              <div class="meeting-agenda-box">
                <div class="agenda-label">GÜNDEM MADDELERİ</div>
                <div class="agenda-text">${esc(m.agenda)}</div>
              </div>

              ${m.decisions ? `
                <div class="meeting-decisions-box">
                  <div class="agenda-label" style="color:var(--green)">✓ TOPLANTI KARARLARI / TUTANAK ÖZETİ</div>
                  <div class="agenda-text">${esc(m.decisions)}</div>
                </div>
              ` : ''}

              <div class="meeting-rsvp-bar">
                <div class="row" style="gap:8px">
                  <span style="font-weight:700;font-size:13px">Katılım Durumunuz:</span>
                  <button type="button" class="btn small ${m.myStatus === 'katiliyor' ? '' : 'secondary'}" data-rsvp="${m.id}" data-status="katiliyor">✓ Katılacağım</button>
                  <button type="button" class="btn small ${m.myStatus === 'mazeretli' ? 'danger' : 'secondary'}" data-rsvp="${m.id}" data-status="mazeretli">✕ Mazeretliyim</button>
                </div>
                <div class="row" style="gap:6px">
                  <span class="badge var">${m.attendingCount} Katılıyor</span>
                  <span class="badge yok">${m.excusedCount} Mazeretli</span>
                  <span class="badge izinli">${m.pendingCount} Yanıt Bekliyor</span>
                </div>
              </div>

              <div class="attendee-pills">
                ${m.attendees.map((a) => `
                  <span class="attendee-chip st-${a.status}" title="${esc(a.note || '')}">
                    <b>${esc(a.name)}</b>: ${a.status === 'katiliyor' ? '✓ Katılıyor' : a.status === 'mazeretli' ? '✕ Mazeretli' : '⏳ Bekliyor'}
                  </span>
                `).join('')}
              </div>
            </div>
          `;
        }).join('') : '<div class="empty">Henüz kayıtlı bir bölüm toplantısı bulunmuyor.</div>'}
      </div>
    `;
  }

  function wireMeetingsHandlers() {
    app.querySelector('#meetingForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/meetings', {
          method: 'POST',
          body: {
            title: app.querySelector('#mTitle').value,
            type: app.querySelector('#mType').value,
            departmentId: app.querySelector('#mDep').value,
            date: app.querySelector('#mDate').value,
            time: app.querySelector('#mTime').value,
            location: app.querySelector('#mLocation').value,
            agenda: app.querySelector('#mAgenda').value,
          }
        });
        setMsg('Toplantı oluşturuldu ve tüm öğretim elemanlarının bildirim paneline eklendi.', 'ok');
      } catch (err) { setMsg(err.message); }
    });

    on('[data-rsvp]', 'click', async (e) => {
      const btn = e.currentTarget;
      const mid = btn.dataset.rsvp;
      const status = btn.dataset.status;
      let note = '';
      if (status === 'mazeretli') {
        note = prompt('Varsa mazeret notunuzu yazabilirsiniz (Opsiyonel):', '') || '';
      }
      try {
        await api(`/meetings/${mid}/rsvp`, { method: 'POST', body: { status, note } });
        setMsg('Toplantı katılım durumunuz güncellendi.', 'ok');
      } catch (err) { setMsg(err.message); }
    });

    on('[data-edit-decisions]', 'click', (e) => {
      state.editingDecisionsMeeting = JSON.parse(e.currentTarget.dataset.editDecisions);
      render();
    });

    const closeDecision = () => { state.editingDecisionsMeeting = null; render(); };
    app.querySelector('#closeDecisionModal')?.addEventListener('click', closeDecision);
    app.querySelector('#cancelDecisionBtn')?.addEventListener('click', closeDecision);

    app.querySelector('#decisionForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const m = state.editingDecisionsMeeting;
      if (!m) return;
      try {
        await api(`/meetings/${m.id}/decisions`, {
          method: 'PUT',
          body: { decisions: app.querySelector('#decisionText').value },
        });
        state.editingDecisionsMeeting = null;
        setMsg('Toplantı kararları kaydedildi.', 'ok');
      } catch (err) { setMsg(err.message); }
    });

    on('[data-del-meeting]', 'click', async (e) => {
      if (!confirm('Bu toplantı kaydı silinsin mi?')) return;
      try {
        await api('/meetings/' + e.currentTarget.dataset.delMeeting, { method: 'DELETE' });
        setMsg('Toplantı kaydı silindi.', 'ok');
      } catch (err) { setMsg(err.message); }
    });
  }

  /* ───────────── 3. Duyuru & Resmi Yazı Merkezi ───────────── */

  async function announcementsView() {
    const [{ announcements }, { departments }] = await Promise.all([
      api('/announcements'),
      api('/departments'),
    ]);
    const depOpts = `<option value="">Fakülte / Tüm Bölümler</option>` + departments.map((d) => `<option value="${d.id}">${esc(d.name)}</option>`).join('');

    return `
      <div class="page-head">
        <div>
          <h1>Bölüm Duyuruları & Resmi Yazılar</h1>
          <div class="sub">Dekanlık yazıları, akademik kurul duyuruları, proje çağrıları ve bölüm içi bilgilendirmeler</div>
        </div>
      </div>

      <div class="card">
        <h2>${ICONS.plus} Yeni Akademik Duyuru Yayınla</h2>
        <form id="annForm">
          <div class="row">
            <div class="field" style="flex:2">
              <label>Duyuru Başlığı</label>
              <input type="text" id="annTitle" placeholder="Örn: 2026-2027 Güz Dönemi Sınav Evraklarının Teslimi Hakkında" required maxlength="150">
            </div>
            <div class="field" style="flex:1">
              <label>Kategori</label>
              <select id="annCategory">
                <option value="Bölüm Başkanlığı">Bölüm Başkanlığı</option>
                <option value="Resmi Yazı / Dekanlık">Resmi Yazı / Dekanlık</option>
                <option value="Senato & Kurul Kararı">Senato & Kurul Kararı</option>
                <option value="Sınav & Eğitim-Öğretim">Sınav & Eğitim-Öğretim</option>
                <option value="TÜBİTAK / BAP / Proje">TÜBİTAK / BAP / Proje</option>
              </select>
            </div>
            <div class="field" style="flex:1">
              <label>Hedef Bölüm</label>
              <select id="annDep">${depOpts}</select>
            </div>
          </div>
          <div class="field">
            <label>Duyuru Metni</label>
            <textarea id="annBody" placeholder="Duyuru detaylarını buraya girin..." required maxlength="4000"></textarea>
          </div>
          <div class="row between" style="margin-top:10px">
            <label class="checkbox-label" style="margin:0"><input type="checkbox" id="annPinned"> 📌 Önemli duyuru olarak en üste sabitle</label>
            <button class="btn crimson" type="submit">Duyuruyu Yayınla</button>
          </div>
        </form>
      </div>

      <div class="card">
        <h2>${ICONS.announcements} Yayınlanan Duyurular (${announcements.length})</h2>
        ${announcements.length ? announcements.map((a) => {
          const canDelete = state.user.role === 'admin' || a.authorId === state.user.id;
          return `
            <div class="ann-item ${a.pinned ? 'pinned' : ''}">
              <div class="row between" style="align-items:flex-start">
                <div>
                  <div class="ann-title">
                    ${esc(a.title)}
                    ${a.pinned ? '<span class="badge izinli">📌 Sabitlendi</span>' : ''}
                    <span class="badge genel">${esc(a.category)}</span>
                    <span class="badge muted">${esc(a.departmentName)}</span>
                  </div>
                  <div class="ann-meta">Yayınlayan: <b>${esc(a.authorName)}</b> · ${fmtDate(a.createdAt)} · 👁️ ${a.readCount} akademisyen okudu</div>
                </div>
                <div class="row">
                  ${!a.isRead ? `<button class="btn small secondary" data-mark-read="${a.id}">✓ Okudum İşaretle</button>` : '<span class="badge var">✓ Okundu</span>'}
                  ${canDelete ? `<button class="link danger-link" data-del-ann="${a.id}">Sil</button>` : ''}
                </div>
              </div>
              <div class="ann-body">${esc(a.body)}</div>
            </div>
          `;
        }).join('') : '<div class="empty">Henüz yayınlanmış bir duyuru yok.</div>'}
      </div>
    `;
  }

  function wireAnnouncementsHandlers() {
    app.querySelector('#annForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/announcements', {
          method: 'POST',
          body: {
            title: app.querySelector('#annTitle').value,
            category: app.querySelector('#annCategory').value,
            departmentId: app.querySelector('#annDep').value,
            body: app.querySelector('#annBody').value,
            pinned: !!app.querySelector('#annPinned')?.checked,
          }
        });
        setMsg('Duyuru tüm öğretim elemanlarına yayınlandı.', 'ok');
      } catch (err) { setMsg(err.message); }
    });

    on('[data-mark-read]', 'click', async (e) => {
      try {
        await api(`/announcements/${e.currentTarget.dataset.markRead}/read`, { method: 'POST' });
        render();
      } catch (err) { setMsg(err.message); }
    });

    on('[data-del-ann]', 'click', async (e) => {
      if (!confirm('Duyuru silinsin mi?')) return;
      try {
        await api('/announcements/' + e.currentTarget.dataset.delAnn, { method: 'DELETE' });
        setMsg('Duyuru silindi.', 'ok');
      } catch (err) { setMsg(err.message); }
    });
  }

  /* ───────────── 4. Komisyonlar & İdari Görev Takibi ───────────── */

  async function tasksView() {
    const [{ tasks }, { faculty }] = await Promise.all([
      api('/tasks'),
      api('/faculty'),
    ]);
    const staffOpts = faculty.map((f) => `<option value="${f.id}">${esc(f.name)}</option>`).join('');

    return `
      <div class="page-head">
        <div>
          <h1>Komisyonlar & Akademik Görev Takibi</h1>
          <div class="sub">Muafiyet, Staj, MÜDEK/Akreditasyon, Ders Programı ve diğer bölüm içi komisyon görevlerini koordine edin</div>
        </div>
      </div>

      <div class="card">
        <h2>${ICONS.plus} Yeni Komisyon / İdari Görev Ata</h2>
        <form id="taskForm">
          <div class="row">
            <div class="field" style="flex:2">
              <label>Görev veya Komisyon Konusu</label>
              <input type="text" id="tTitle" placeholder="Örn: Yatay Geçiş & Muafiyet Dosyalarının İncelenmesi" required>
            </div>
            <div class="field" style="flex:1">
              <label>Komisyon / Kategori</label>
              <select id="tCategory">
                <option value="Staj Komisyonu">Staj Komisyonu</option>
                <option value="Muafiyet & İntibak">Muafiyet & İntibak</option>
                <option value="Akreditasyon & Kalite (MÜDEK)">Akreditasyon & Kalite (MÜDEK)</option>
                <option value="Ders & Sınav Programı">Ders & Sınav Programı</option>
                <option value="Mezuniyet & Bitirme Projesi">Mezuniyet & Bitirme Projesi</option>
                <option value="Bölüm İdari Görevi">Bölüm İdari Görevi</option>
              </select>
            </div>
          </div>
          <div class="row">
            <div class="field" style="flex:2">
              <label>Sorumlu Öğretim Elemanı</label>
              <select id="tAssignee" required>${staffOpts}</select>
            </div>
            <div class="field" style="flex:1">
              <label>Son Teslim Tarihi</label>
              <input type="date" id="tDue" value="${dateInDays(7)}">
            </div>
            <div class="field" style="flex:1">
              <label>Öncelik</label>
              <select id="tPriority">
                <option value="normal">Normal</option>
                <option value="yuksek">Yüksek Öncelik</option>
                <option value="acil">Acil / Süreli</option>
              </select>
            </div>
          </div>
          <div class="field">
            <label>Açıklama / Beklenen Çıktı</label>
            <input type="text" id="tDesc" placeholder="Örn: Komisyon tutanaklarının Cuma mesai bitimine kadar bölüm sekreterliğine teslim edilmesi">
          </div>
          <button class="btn" type="submit" style="margin-top:10px">Görevi Ata</button>
        </form>
      </div>

      <div class="card">
        <h2>${ICONS.tasks} Bölüm Görev & Komisyon Listesi (${tasks.length})</h2>
        ${tasks.length ? tasks.map((t) => {
          const canEdit = state.user.role === 'admin' || t.assigneeId === state.user.id || t.createdBy === state.user.id;
          const priBadge = t.priority === 'acil'
            ? '<span class="badge yok">Acil</span>'
            : t.priority === 'yuksek'
              ? '<span class="badge izinli">Yüksek</span>'
              : '<span class="badge muted">Normal</span>';
          return `
            <div class="list-item">
              <div class="item-main">
                <div class="item-avatar">${ICONS.tasks}</div>
                <div>
                  <b>${esc(t.title)}</b>
                  <span class="badge ders" style="margin-left:4px">${esc(t.category)}</span>
                  ${priBadge}
                  <br>
                  <span class="muted">
                    👤 Sorumlu: <b>${esc(t.assigneeName)}</b>
                    ${t.dueDate ? ` · 📅 Son Tarih: <b>${esc(fmtShortDate(t.dueDate))}</b>` : ''}
                    ${t.description ? ` · ${esc(t.description)}` : ''}
                  </span>
                </div>
              </div>
              <div class="row">
                ${canEdit ? `
                  <div class="status-btns" style="width:auto">
                    <button type="button" class="sel-izinli ${t.status === 'bekliyor' ? 'active' : ''}" data-task-status="${t.id}" data-st="bekliyor">Bekliyor</button>
                    <button type="button" class="sel-izinli ${t.status === 'devam' ? 'active' : ''}" data-task-status="${t.id}" data-st="devam">Sürüyor</button>
                    <button type="button" class="sel-var ${t.status === 'tamamlandi' ? 'active' : ''}" data-task-status="${t.id}" data-st="tamamlandi">Tamamlandı</button>
                  </div>
                ` : `<span class="badge ${t.status === 'tamamlandi' ? 'var' : 'izinli'}">${esc(t.status)}</span>`}
                ${(state.user.role === 'admin' || t.createdBy === state.user.id) ? `<button class="link danger-link" data-del-task="${t.id}">Sil</button>` : ''}
              </div>
            </div>
          `;
        }).join('') : '<div class="empty">Henüz atanmış bir komisyon veya idari görev bulunmuyor.</div>'}
      </div>
    `;
  }

  function wireTasksHandlers() {
    app.querySelector('#taskForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/tasks', {
          method: 'POST',
          body: {
            title: app.querySelector('#tTitle').value,
            category: app.querySelector('#tCategory').value,
            assigneeId: app.querySelector('#tAssignee').value,
            dueDate: app.querySelector('#tDue').value,
            priority: app.querySelector('#tPriority').value,
            description: app.querySelector('#tDesc').value,
          }
        });
        setMsg('Komisyon/idari görev ilgili öğretim elemanına atandı.', 'ok');
      } catch (err) { setMsg(err.message); }
    });

    on('[data-task-status]', 'click', async (e) => {
      const btn = e.currentTarget;
      try {
        await api(`/tasks/${btn.dataset.taskStatus}/status`, {
          method: 'PUT',
          body: { status: btn.dataset.st },
        });
        render();
      } catch (err) { setMsg(err.message); }
    });

    on('[data-del-task]', 'click', async (e) => {
      if (!confirm('Bu görev kaydı silinsin mi?')) return;
      try {
        await api('/tasks/' + e.currentTarget.dataset.delTask, { method: 'DELETE' });
        setMsg('Görev kaydı silindi.', 'ok');
      } catch (err) { setMsg(err.message); }
    });
  }

  /* ───────────── 5. Ders Kataloğu, Haftalık Müfredat & Ders Yükü ───────────── */

  async function coursesView() {
    const query = state.onlyMyCourses && state.user.role === 'teacher' ? '?mine=1' : '';
    const [{ courses }, { departments }, { faculty }] = await Promise.all([
      api('/courses' + query),
      api('/departments'),
      api('/faculty'),
    ]);
    const isAdmin = state.user.role === 'admin';
    const teachers = faculty.filter((f) => f.role === 'teacher');
    const depOpts = departments.map((d) => `<option value="${d.id}">${esc(d.name)}</option>`).join('');
    const teacherOpts = teachers.map((t) => `<option value="${t.id}">${esc(t.name)}</option>`).join('');

    const editCourse = state.editingCourse;
    const courseModalHtml = editCourse ? `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="row between" style="margin-bottom:12px">
            <h2 style="margin:0">${ICONS.edit} Ders & Müfredat Düzenle (${esc(editCourse.code)})</h2>
            <button type="button" class="link danger-link" id="closeCourseModal">✕ Kapat</button>
          </div>
          <form id="editCourseForm">
            <div class="row">
              <div class="field" style="flex:1">
                <label>Ders Günü & Saati</label>
                <input type="text" id="ecSchedule" value="${esc(editCourse.schedule || '')}" placeholder="Örn: Pazartesi 09:00 - 12:00">
              </div>
              <div class="field" style="flex:1">
                <label>Derslik / Laboratuvar</label>
                <input type="text" id="ecRoom" value="${esc(editCourse.room || '')}" placeholder="Örn: Amfi-2 / Bilgisayar Lab-1">
              </div>
            </div>
            <div class="field">
              <label>Haftalık Müfredat Planı (Syllabus) & Akademik Notlar</label>
              <textarea id="ecSyllabus" rows="6" placeholder="Hafta 1: Giriş ve Temel Kavramlar&#10;Hafta 2: Algoritma Analizi...">${esc(editCourse.syllabus || '')}</textarea>
            </div>
            <div class="row" style="justify-content:flex-end;margin-top:14px">
              <button type="button" class="btn secondary" id="cancelCourseModal">İptal</button>
              <button type="submit" class="btn">Bilgileri Güncelle</button>
            </div>
          </form>
        </div>
      </div>
    ` : '';

    return `
      ${courseModalHtml}
      <div class="page-head">
        <div>
          <h1>Ders Kataloğu, Müfredat & AKTS Ders Yükü</h1>
          <div class="sub">Bölüm derslerini, sorumlu öğretim elemanlarını, derslik saatlerini ve haftalık ders planlarını yönetin</div>
        </div>
        ${!isAdmin ? `
          <div class="status-btns" style="width:auto">
            <button type="button" class="sel-var ${!state.onlyMyCourses ? 'active' : ''}" data-course-filter="all">Tüm Bölüm Dersleri</button>
            <button type="button" class="sel-var ${state.onlyMyCourses ? 'active' : ''}" data-course-filter="mine">Sadece Verdiğim Dersler</button>
          </div>
        ` : ''}
      </div>

      ${isAdmin ? `
        <div class="card">
          <h2>${ICONS.plus} Yeni Dönem Dersi Tanımla & Öğretim Üyesine Ata</h2>
          <form id="courseForm">
            <div class="row">
              <div class="field" style="flex:2"><label>Ders Adı</label><input type="text" id="cName" placeholder="Örn: Veri Yapıları ve Algoritmalar" required></div>
              <div class="field" style="flex:1"><label>Ders Kodu</label><input type="text" id="cCode" placeholder="BLM201" required></div>
              <div class="field" style="flex:1">
                <label>Dönem</label>
                <select id="cTerm"><option value="Güz">Güz Dönemi</option><option value="Bahar">Bahar Dönemi</option></select>
              </div>
            </div>
            <div class="row">
              <div class="field" style="flex:2"><label>Bölüm</label><select id="cDep">${depOpts}</select></div>
              <div class="field" style="flex:2"><label>Sorumlu Öğretim Elemanı</label><select id="cTeacher">${teacherOpts}</select></div>
              <div class="field" style="flex:1"><label>Kredi</label><input type="number" id="cCredits" value="3" min="1" max="15"></div>
              <div class="field" style="flex:1"><label>AKTS</label><input type="number" id="cEcts" value="5" min="1" max="30"></div>
            </div>
            <div class="row">
              <div class="field" style="flex:1"><label>Ders Günü ve Saati</label><input type="text" id="cSchedule" placeholder="Örn: Salı 10:00 - 13:00"></div>
              <div class="field" style="flex:1"><label>Derslik / Amfi</label><input type="text" id="cRoom" placeholder="Örn: Müh. B-204"></div>
            </div>
            <button class="btn" style="margin-top:10px" type="submit" ${!teachers.length || !departments.length ? 'disabled' : ''}>Dersi Kataloğa Ekle</button>
          </form>
        </div>
      ` : ''}

      <div class="card">
        <h2>${ICONS.courses} ${state.onlyMyCourses ? 'Verdiğim Dersler' : 'Açılan Bölüm Dersleri'} (${courses.length})</h2>
        ${courses.length ? courses.map((c) => {
          const canEdit = isAdmin || c.teacherId === state.user.id;
          return `
            <div class="list-item" style="align-items:flex-start">
              <div class="item-main" style="align-items:flex-start">
                <div class="item-avatar">${esc((c.code || 'DRS').slice(0, 3).toUpperCase())}</div>
                <div>
                  <b>${esc(c.name)}</b>
                  <span class="badge genel">${esc(c.code)}</span>
                  <span class="badge ders">${esc(c.term)} · ${c.credits} Kredi / ${c.ects} AKTS</span>
                  <span class="badge muted">${esc(c.departmentName || '')}</span>
                  <div class="muted" style="margin-top:4px">
                    👨‍🏫 Sorumlu: <b>${esc(c.teacherName || '-')}</b>
                    ${c.schedule ? ` · 🕒 ${esc(c.schedule)}` : ''}
                    ${c.room ? ` · 📍 ${esc(c.room)}` : ''}
                  </div>
                  ${c.syllabus ? `<div style="margin-top:6px;font-size:12.5px;color:var(--text);background:var(--surface-2);padding:8px 12px;border-radius:8px;border:1px solid var(--border);white-space:pre-wrap"><b>Müfredat Özeti:</b> ${esc(c.syllabus)}</div>` : ''}
                </div>
              </div>
              <div class="row">
                ${canEdit ? `<button class="btn small secondary" data-edit-course='${esc(JSON.stringify(c))}'>Müfredat / Saat Düzenle</button>` : ''}
                ${isAdmin ? `<button class="link danger-link" data-del-course="${c.id}">Sil</button>` : ''}
              </div>
            </div>
          `;
        }).join('') : '<div class="empty">Gösterilecek ders bulunmuyor.</div>'}
      </div>
    `;
  }

  function wireCoursesHandlers() {
    on('[data-course-filter]', 'click', (e) => {
      state.onlyMyCourses = e.currentTarget.dataset.courseFilter === 'mine';
      render();
    });

    app.querySelector('#courseForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/courses', {
          method: 'POST',
          body: {
            name: app.querySelector('#cName').value,
            code: app.querySelector('#cCode').value,
            term: app.querySelector('#cTerm').value,
            departmentId: app.querySelector('#cDep').value,
            teacherId: app.querySelector('#cTeacher').value,
            credits: app.querySelector('#cCredits').value,
            ects: app.querySelector('#cEcts').value,
            schedule: app.querySelector('#cSchedule').value,
            room: app.querySelector('#cRoom').value,
          }
        });
        setMsg('Ders başarıyla oluşturuldu.', 'ok');
      } catch (err) { setMsg(err.message); }
    });

    on('[data-edit-course]', 'click', (e) => {
      state.editingCourse = JSON.parse(e.currentTarget.dataset.editCourse);
      render();
    });

    const closeCourseModal = () => { state.editingCourse = null; render(); };
    app.querySelector('#closeCourseModal')?.addEventListener('click', closeCourseModal);
    app.querySelector('#cancelCourseModal')?.addEventListener('click', closeCourseModal);

    app.querySelector('#editCourseForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const c = state.editingCourse;
      if (!c) return;
      try {
        await api('/courses/' + c.id, {
          method: 'PUT',
          body: {
            schedule: app.querySelector('#ecSchedule').value,
            room: app.querySelector('#ecRoom').value,
            syllabus: app.querySelector('#ecSyllabus').value,
          }
        });
        state.editingCourse = null;
        setMsg('Ders programı ve müfredat bilgileri güncellendi.', 'ok');
      } catch (err) { setMsg(err.message); }
    });

    on('[data-del-course]', 'click', async (e) => {
      if (!confirm('Bu ders silinsin mi?')) return;
      try {
        await api('/courses/' + e.currentTarget.dataset.delCourse, { method: 'DELETE' });
        setMsg('Ders silindi.', 'ok');
      } catch (err) { setMsg(err.message); }
    });
  }

  /* ───────────── 6. Sınav & Gözetmenlik Takvimi ───────────── */

  async function examsView() {
    const [{ exams }, { courses }, { faculty }] = await Promise.all([
      api('/exams'),
      api('/courses'),
      api('/faculty'),
    ]);
    const courseOpts = courses.map((c) => `<option value="${c.id}">${esc(c.code)} - ${esc(c.name)}</option>`).join('');
    const observerOpts = `<option value="">(Gözetmen Seçilmedi)</option>` + faculty.map((f) => `<option value="${f.id}">${esc(f.name)}</option>`).join('');

    return `
      <div class="page-head">
        <div>
          <h1>Sınav & Gözetmenlik Koordinasyonu</h1>
          <div class="sub">Vize, Final ve Bütünleme sınavlarının tarih, amfi ve gözetmen öğretim elemanı planlaması</div>
        </div>
      </div>

      <div class="card">
        <h2>${ICONS.plus} Sınav Takvimine Yeni Sınav & Gözetmen Ekle</h2>
        <form id="examForm">
          <div class="row">
            <div class="field" style="flex:2"><label>Ders</label><select id="exCourse" required>${courseOpts}</select></div>
            <div class="field" style="flex:1">
              <label>Sınav Türü</label>
              <select id="exType">
                <option value="Vize Sınavı">Vize Sınavı</option>
                <option value="Final Sınavı">Final Sınavı</option>
                <option value="Bütünleme Sınavı">Bütünleme Sınavı</option>
                <option value="Mazeret Sınavı">Mazeret Sınavı</option>
              </select>
            </div>
            <div class="field" style="flex:1"><label>Sınav Tarihi</label><input type="date" id="exDate" value="${dateInDays(0)}" required></div>
          </div>
          <div class="row">
            <div class="field" style="flex:1"><label>Saat</label><input type="time" id="exTime" value="10:00" required></div>
            <div class="field" style="flex:1"><label>Derslik / Amfi</label><input type="text" id="exRoom" placeholder="Örn: Amfi-1 & Amfi-2" required></div>
            <div class="field" style="flex:2"><label>Gözetmen Öğretim Elemanı</label><select id="exObserver">${observerOpts}</select></div>
          </div>
          <button class="btn" type="submit" style="margin-top:10px" ${!courses.length ? 'disabled' : ''}>Sınav Programına Ekle</button>
        </form>
      </div>

      <div class="card">
        <h2>${ICONS.exams} İlan Edilen Sınav ve Gözetmenlik Programı (${exams.length})</h2>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Tarih & Saat</th>
                <th>Ders</th>
                <th>Sınav Türü</th>
                <th>Derslik / Amfi</th>
                <th>Ders Sorumlusu</th>
                <th>Gözetmen</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              ${exams.length ? exams.map((ex) => `
                <tr>
                  <td><b>${esc(fmtShortDate(ex.date))}</b> · ${esc(ex.time)}</td>
                  <td><b>${esc(ex.courseName)}</b> <span class="badge muted">${esc(ex.courseCode)}</span></td>
                  <td><span class="badge ders">${esc(ex.type)}</span></td>
                  <td>${esc(ex.room)}</td>
                  <td>${esc(ex.courseTeacherName)}</td>
                  <td><span class="badge genel">${esc(ex.observerName)}</span></td>
                  <td style="text-align:right">${(state.user.role === 'admin' || ex.createdBy === state.user.id || ex.courseTeacherId === state.user.id) ? `<button class="link danger-link" data-del-exam="${ex.id}">Sil</button>` : ''}</td>
                </tr>
              `).join('') : '<tr><td colspan="7" class="empty">Henüz sınav takvimine eklenmiş bir sınav bulunmuyor.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function wireExamsHandlers() {
    app.querySelector('#examForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/exams', {
          method: 'POST',
          body: {
            courseId: app.querySelector('#exCourse').value,
            type: app.querySelector('#exType').value,
            date: app.querySelector('#exDate').value,
            time: app.querySelector('#exTime').value,
            room: app.querySelector('#exRoom').value,
            observerId: app.querySelector('#exObserver').value,
          }
        });
        setMsg('Sınav ve gözetmen kaydı takvime eklendi.', 'ok');
      } catch (err) { setMsg(err.message); }
    });

    on('[data-del-exam]', 'click', async (e) => {
      if (!confirm('Bu sınav kaydı silinsin mi?')) return;
      try {
        await api('/exams/' + e.currentTarget.dataset.delExam, { method: 'DELETE' });
        setMsg('Sınav kaydı silindi.', 'ok');
      } catch (err) { setMsg(err.message); }
    });
  }

  /* ───────────── 7. Akademik Kadro Rehberi & Hoca Yönetimi ───────────── */

  async function facultyView() {
    const [{ faculty }, { departments }] = await Promise.all([
      api('/faculty'),
      api('/departments'),
    ]);
    const isAdmin = state.user.role === 'admin';
    const depOpts = departments.map((d) => `<option value="${d.id}">${esc(d.name)}</option>`).join('');
    const titleOpts = ACADEMIC_TITLES.map((t) => `<option value="${esc(t.value)}">${esc(t.value)} (${esc(t.abbr)})</option>`).join('');

    const editUser = state.editingUser;
    const editModalHtml = editUser ? `
      <div class="modal-backdrop">
        <div class="modal-card">
          <div class="row between" style="margin-bottom:12px">
            <h2 style="margin:0">${ICONS.edit} Akademisyen Bilgilerini Düzenle</h2>
            <button type="button" class="link danger-link" id="closeEditModalBtn">✕ Kapat</button>
          </div>
          <form id="editUserForm">
            <div class="row">
              <div class="field" style="flex:1"><label>Ad Soyad (Unvansız)</label>
                <input type="text" id="editName" value="${esc(editUser.rawName || editUser.name)}" required>
              </div>
              <div class="field" style="flex:1"><label>Kurumsal E-posta</label>
                <input type="email" id="editEmail" value="${esc(editUser.email)}" required>
              </div>
            </div>
            <div class="row">
              <div class="field" style="flex:1"><label>Bölüm</label>
                <select id="editDep">
                  <option value="">(Bölüm Yok)</option>
                  ${departments.map((d) => `<option value="${d.id}" ${editUser.departmentId === d.id ? 'selected' : ''}>${esc(d.name)}</option>`).join('')}
                </select>
              </div>
              <div class="field" style="flex:1"><label>Akademik Unvan</label>
                <select id="editTitle">
                  ${ACADEMIC_TITLES.map((t) => `<option value="${esc(t.value)}" ${editUser.title === t.value ? 'selected' : ''}>${esc(t.value)} (${esc(t.abbr)})</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="row">
              <div class="field" style="flex:1"><label>Ofis / Oda No</label>
                <input type="text" id="editOffice" value="${esc(editUser.office || '')}" placeholder="Örn: Müh. B-Blok 304">
              </div>
              <div class="field" style="flex:1"><label>Dahili Tel / İletişim</label>
                <input type="text" id="editPhone" value="${esc(editUser.phone || '')}" placeholder="Örn: Dahili 4120">
              </div>
            </div>
            <div class="field">
              <label>Uzmanlık & Araştırma Alanları</label>
              <input type="text" id="editExpertise" value="${esc(editUser.expertise || '')}" placeholder="Örn: Veri Tabanı Sistemleri, Dağıtık Sistemler, Yapay Zeka">
            </div>
            <div class="field">
              <label>Yeni Şifre (Değiştirmek istemiyorsanız boş bırakın)</label>
              <input type="password" id="editPassword" placeholder="••••••••">
            </div>
            <div class="row" style="margin-top:18px;justify-content:flex-end">
              <button type="button" class="btn secondary" id="cancelEditBtn">İptal</button>
              <button type="submit" class="btn">Kaydet</button>
            </div>
          </form>
        </div>
      </div>
    ` : '';

    return `
      ${editModalHtml}
      <div class="page-head">
        <div>
          <h1>Akademik Kadro & Öğretim Elemanları Rehberi</h1>
          <div class="sub">Bölüm öğretim üyelerinin unvan, uzmanlık alanı, ofis/dahili iletişim ve AKTS ders yükü bilgileri</div>
        </div>
      </div>

      ${isAdmin ? `
        <div class="card">
          <h2>${ICONS.plus} Yeni Öğretim Elemanı (Hoca) Hesabı Oluştur</h2>
          <form id="userForm">
            <div class="row">
              <div class="field" style="flex:1"><label>Akademik Unvan</label><select id="uTitle">${titleOpts}</select></div>
              <div class="field" style="flex:1"><label>Ad Soyad</label><input type="text" id="uName" placeholder="Örn: Mehmet Kara" required></div>
              <div class="field" style="flex:1"><label>Bağlı Bölüm</label><select id="uDep">${depOpts}</select></div>
            </div>
            <div class="row">
              <div class="field" style="flex:1"><label>Kurumsal E-posta</label><input type="email" id="uEmail" placeholder="mehmet.kara@universite.edu.tr" required></div>
              <div class="field" style="flex:1"><label>Ofis / Oda No</label><input type="text" id="uOffice" placeholder="Örn: B-208"></div>
              <div class="field" style="flex:1"><label>Dahili Telefon</label><input type="text" id="uPhone" placeholder="Örn: 3412"></div>
            </div>
            <div class="row">
              <div class="field" style="flex:2"><label>Uzmanlık / Çalışma Alanları</label><input type="text" id="uExpertise" placeholder="Örn: Bilgisayar Ağları, Siber Güvenlik, Gömülü Sistemler"></div>
              <div class="field" style="flex:1"><label>Başlangıç Şifresi</label><input type="text" id="uPass" value="123456" required></div>
            </div>
            <button class="btn" style="margin-top:10px" type="submit">Öğretim Elemanını Kaydet</button>
          </form>
        </div>
      ` : ''}

      <div class="card">
        <h2>${ICONS.faculty} Bölüm Akademik Kadrosu (${faculty.length})</h2>
        ${faculty.map((f) => {
          const canEdit = isAdmin || f.id === state.user.id;
          return `
            <div class="list-item">
              <div class="item-main">
                <div class="item-avatar">${esc(initials(f.name))}</div>
                <div>
                  <b>${esc(f.name)}</b>
                  ${f.role === 'admin' ? '<span class="badge izinli" style="margin-left:6px">Bölüm Başkanı</span>' : `<span class="badge ders" style="margin-left:6px">${esc(f.title || 'Öğretim Elemanı')}</span>`}
                  ${f.departmentName ? `<span class="badge muted" style="margin-left:4px">${esc(f.departmentName)}</span>` : ''}
                  <span class="badge genel" style="margin-left:4px">${f.courseCount || 0} Ders · ${f.totalEcts || 0} AKTS Yükü</span>
                  <div class="muted" style="margin-top:4px">
                    ✉️ ${esc(f.email)}
                    ${f.office ? ` · 🚪 Ofis: <b>${esc(f.office)}</b>` : ''}
                    ${f.phone ? ` · ☎️ Dahili: <b>${esc(f.phone)}</b>` : ''}
                    ${f.expertise ? `<br>🔬 Araştırma Alanı: <b>${esc(f.expertise)}</b>` : ''}
                  </div>
                </div>
              </div>
              <div class="row">
                ${canEdit ? `<button class="btn small secondary" data-edit-user='${esc(JSON.stringify(f))}'>Düzenle</button>` : ''}
                ${(isAdmin && f.role !== 'admin') ? `<button class="link danger-link" data-del-user="${f.id}">Sil</button>` : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function wireFacultyHandlers() {
    app.querySelector('#userForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/admin/users', {
          method: 'POST',
          body: {
            title: app.querySelector('#uTitle').value,
            name: app.querySelector('#uName').value,
            departmentId: app.querySelector('#uDep').value,
            email: app.querySelector('#uEmail').value,
            office: app.querySelector('#uOffice').value,
            phone: app.querySelector('#uPhone').value,
            expertise: app.querySelector('#uExpertise').value,
            password: app.querySelector('#uPass').value,
          }
        });
        setMsg('Öğretim elemanı kadroya eklendi.', 'ok');
      } catch (err) { setMsg(err.message); }
    });

    on('[data-edit-user]', 'click', (e) => {
      state.editingUser = JSON.parse(e.currentTarget.dataset.editUser);
      render();
    });

    const closeModal = () => { state.editingUser = null; render(); };
    app.querySelector('#closeEditModalBtn')?.addEventListener('click', closeModal);
    app.querySelector('#cancelEditBtn')?.addEventListener('click', closeModal);

    app.querySelector('#editUserForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const u = state.editingUser;
      if (!u) return;
      try {
        await api('/admin/users/' + u.id, {
          method: 'PUT',
          body: {
            name: app.querySelector('#editName').value,
            email: app.querySelector('#editEmail').value,
            departmentId: app.querySelector('#editDep').value,
            title: app.querySelector('#editTitle').value,
            office: app.querySelector('#editOffice').value,
            phone: app.querySelector('#editPhone').value,
            expertise: app.querySelector('#editExpertise').value,
            password: app.querySelector('#editPassword').value,
          }
        });
        state.editingUser = null;
        const meRes = await api('/me');
        state.user = meRes.user;
        setMsg('Akademisyen profili güncellendi.', 'ok');
      } catch (err) { setMsg(err.message); }
    });

    on('[data-del-user]', 'click', async (e) => {
      if (!confirm('Bu öğretim elemanı silinsin mi?')) return;
      try {
        await api('/admin/users/' + e.currentTarget.dataset.delUser, { method: 'DELETE' });
        setMsg('Öğretim elemanı kaydı silindi.', 'ok');
      } catch (err) { setMsg(err.message); }
    });
  }

  /* ───────────── 8. Öğretmenler Odası (Akademik İletişim) ───────────── */

  async function loungeView() {
    const { posts } = await api('/lounge');
    const isAdmin = state.user.role === 'admin';
    return `
      <div class="page-head">
        <div>
          <h1>Öğretmenler Odası</h1>
          <div class="sub">Öğretim elemanları arası akademik istişare, ortak çalışma ve hızlı iletişim alanı</div>
        </div>
      </div>
      <div class="card">
        <h2>${ICONS.lounge} Meslektaşlarınızla Paylaşın</h2>
        <form id="loungePostForm">
          <div class="field" style="margin-top:0">
            <textarea id="loungeBody" placeholder="Meslektaşlarınıza bir gündem önerisi, akademik danışma veya not yazın..." required maxlength="3000"></textarea>
          </div>
          <div class="row between" style="margin-top:10px">
            <span class="muted">Yalnızca bölüm öğretim elemanları ve bölüm başkanı görüntüleyebilir.</span>
            <button class="btn" type="submit">Paylaş</button>
          </div>
        </form>
      </div>
      <div class="lounge-feed">
        ${posts.length ? posts.map((p) => {
          const canDelPost = isAdmin || p.authorId === state.user.id;
          return `
            <div class="card lounge-post">
              <div class="row between" style="align-items:flex-start">
                <div class="item-main">
                  <div class="item-avatar">${esc(initials(p.authorName))}</div>
                  <div>
                    <b>${esc(p.authorName)}</b>
                    ${p.authorRole === 'admin' ? '<span class="badge izinli" style="margin-left:5px">Bölüm Başkanı</span>' : (p.authorTitle ? `<span class="badge ders" style="margin-left:5px">${esc(p.authorTitle)}</span>` : '')}
                    ${p.departmentName ? `<span class="badge muted" style="margin-left:4px">${esc(p.departmentName)}</span>` : ''}
                    <div class="muted" style="font-size:11.5px;margin-top:2px">${fmtDate(p.createdAt)}</div>
                  </div>
                </div>
                ${canDelPost ? `<button class="link danger-link" data-del-post="${p.id}">Sil</button>` : ''}
              </div>
              <div class="lounge-post-body">${esc(p.body)}</div>
              <div class="lounge-replies">
                ${(p.replies || []).map((r) => {
                  const canDelReply = isAdmin || r.authorId === state.user.id;
                  return `
                    <div class="lounge-reply-item">
                      <div class="row between" style="align-items:flex-start">
                        <div>
                          <b>${esc(r.authorName)}</b>
                          ${r.authorRole === 'admin' ? '<span class="badge izinli" style="margin-left:4px">Bölüm Başkanı</span>' : ''}
                          <span class="muted" style="margin-left:6px;font-size:11.5px">${fmtDate(r.createdAt)}</span>
                        </div>
                        ${canDelReply ? `<button class="link danger-link" style="padding:2px 6px;font-size:11.5px" data-del-reply="${r.id}" data-post-id="${p.id}">Sil</button>` : ''}
                      </div>
                      <div class="lounge-reply-body">${esc(r.body)}</div>
                    </div>
                  `;
                }).join('')}
                <form class="lounge-reply-form row" data-reply-form="${p.id}">
                  <input type="text" placeholder="Yanıtınızı yazın..." required maxlength="2000" style="flex:1">
                  <button class="btn small secondary" type="submit">Yanıtla</button>
                </form>
              </div>
            </div>
          `;
        }).join('') : '<div class="card empty">Öğretmenler odasında henüz paylaşılmış bir mesaj yok.</div>'}
      </div>
    `;
  }

  function wireLoungeHandlers() {
    app.querySelector('#loungePostForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/lounge', { method: 'POST', body: { body: app.querySelector('#loungeBody').value } });
        render();
      } catch (err) { setMsg(err.message); }
    });

    on('[data-reply-form]', 'submit', async (e) => {
      e.preventDefault();
      const form = e.currentTarget;
      try {
        await api(`/lounge/${form.dataset.replyForm}/replies`, { method: 'POST', body: { body: form.querySelector('input').value } });
        render();
      } catch (err) { setMsg(err.message); }
    });

    on('[data-del-post]', 'click', async (e) => {
      if (!confirm('Mesaj silinsin mi?')) return;
      try {
        await api('/lounge/' + e.currentTarget.dataset.delPost, { method: 'DELETE' });
        render();
      } catch (err) { setMsg(err.message); }
    });

    on('[data-del-reply]', 'click', async (e) => {
      if (!confirm('Yanıt silinsin mi?')) return;
      const btn = e.currentTarget;
      try {
        await api(`/lounge/${btn.dataset.postId}/replies/${btn.dataset.delReply}`, { method: 'DELETE' });
        render();
      } catch (err) { setMsg(err.message); }
    });
  }

  /* ───────────── 9. Bölüm / Anabilim Dalı Tanımları (Admin) ───────────── */

  async function departmentsView() {
    const { departments } = await api('/departments');
    return `
      <div class="page-head"><div><h1>Bölüm & Anabilim Dalı Yönetimi</h1><div class="sub">Fakülte bünyesindeki akademik bölümleri yapılandırın</div></div></div>
      <div class="card">
        <h2>${ICONS.plus} Yeni Bölüm / Anabilim Dalı Ekle</h2>
        <form id="depForm">
          <div class="row">
            <div class="field" style="flex:2"><label>Bölüm Adı</label><input type="text" id="depName" placeholder="Örn: Yazılım Mühendisliği" required></div>
            <div class="field" style="flex:1"><label>Kısa Kod</label><input type="text" id="depCode" placeholder="YZM" required></div>
          </div>
          <button class="btn" style="margin-top:12px" type="submit">Bölümü Kaydet</button>
        </form>
      </div>
      <div class="card"><h2>${ICONS.departments} Kayıtlı Bölümler (${departments.length})</h2>
        ${departments.length ? departments.map((d) => `
          <div class="list-item">
            <div class="item-main">
              <div class="item-avatar">${esc((d.code || d.name || 'B').slice(0, 3).toUpperCase())}</div>
              <div>
                <b>${esc(d.name)}</b> <span class="badge genel" style="margin-left:6px">${esc(d.code || '')}</span><br>
                <span class="muted">${d.teacherCount || 0} öğretim elemanı · ${d.courseCount || 0} açılan ders</span>
              </div>
            </div>
            <button class="link danger-link" data-del-dep="${d.id}">Sil</button>
          </div>`).join('') : '<div class="empty">Henüz tanımlanmış bir bölüm bulunmuyor.</div>'}
      </div>`;
  }

  function wireDepartmentsHandlers() {
    app.querySelector('#depForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api('/departments', {
          method: 'POST',
          body: { name: app.querySelector('#depName').value, code: app.querySelector('#depCode').value }
        });
        setMsg('Bölüm başarıyla eklendi.', 'ok');
      } catch (err) { setMsg(err.message); }
    });

    on('[data-del-dep]', 'click', async (e) => {
      if (!confirm('Bölüm silinsin mi?')) return;
      try {
        await api('/departments/' + e.currentTarget.dataset.delDep, { method: 'DELETE' });
        setMsg('Bölüm silindi.', 'ok');
      } catch (err) { setMsg(err.message); }
    });
  }

  /* ───────────── Ana Render Döngüsü ───────────── */

  async function render() {
    if (!state.user) return renderLogin();

    try {
      state.pulse = await api('/sidebar-pulse');
    } catch (e) {
      state.pulse = null;
    }

    let body = '<div class="empty">Yükleniyor…</div>';
    if (state.tab === 'overview') body = await overviewView();
    else if (state.tab === 'meetings') body = await meetingsView();
    else if (state.tab === 'announcements') body = await announcementsView();
    else if (state.tab === 'tasks') body = await tasksView();
    else if (state.tab === 'courses') body = await coursesView();
    else if (state.tab === 'exams') body = await examsView();
    else if (state.tab === 'faculty') body = await facultyView();
    else if (state.tab === 'lounge') body = await loungeView();
    else if (state.tab === 'departments') body = await departmentsView();

    shell(body);

    if (state.tab === 'meetings') wireMeetingsHandlers();
    else if (state.tab === 'announcements') wireAnnouncementsHandlers();
    else if (state.tab === 'tasks') wireTasksHandlers();
    else if (state.tab === 'courses') wireCoursesHandlers();
    else if (state.tab === 'exams') wireExamsHandlers();
    else if (state.tab === 'faculty') wireFacultyHandlers();
    else if (state.tab === 'lounge') wireLoungeHandlers();
    else if (state.tab === 'departments') wireDepartmentsHandlers();
  }

  boot();
})();