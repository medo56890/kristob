/**
 * =============================================================
 *  admin.js (views) — قوالب لوحة التحكم
 * =============================================================
 *  واجهة إدارة كاملة تشبه ووردبريس:
 *  شريط جانبي + جداول محتوى + محرر + إعدادات + إدارة مستخدمين.
 * =============================================================
 */
const { esc } = require('./layout');

/* ---------- أيقونات القائمة الجانبية ---------- */
const mi = {
  dash:     '<path d="M3 13h8V3H3zM13 21h8V11h-8zM13 3v6h8V3zM3 21h8v-6H3z"/>',
  services: '<path d="M3 6h18v5H3zM3 13h18v5H3z"/>',
  projects: '<path d="M3 5h18v14H3z"/><path d="M3 15l5-5 4 4 3-3 6 6"/>',
  posts:    '<path d="M4 3h11l5 5v13H4z"/><path d="M8 12h8M8 16h6"/>',
  pages:    '<path d="M6 2h9l5 5v15H6z"/><path d="M15 2v5h5"/>',
  leads:    '<path d="M20 4H4v16h16z"/><path d="M4 7l8 6 8-6"/>',
  users:    '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  logout:   '<path d="M9 21H4V3h5"/><path d="M16 17l5-5-5-5M21 12H9"/>',
  site:     '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18 15 15 0 0 1 0-18"/>',
};
const ic = (n, sz = 18) =>
  `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${mi[n] || mi.dash}</svg>`;

/* ============================================================
 *  صفحة تسجيل الدخول
 * ============================================================ */
function login(error = '', siteName = 'لوحة التحكم') {
  // رسالة خاصة عندما يحجب المتصفح كوكي الجلسة داخل إطار (iframe)
  const alertHtml = error === 'nocookie'
    ? `<div class="alert err" style="text-align:start;line-height:1.7">
         <b>تم التحقق من بياناتك بنجاح، لكن متصفحك منع حفظ ملف الجلسة.</b><br>
         يحدث هذا عندما تُعرض اللوحة داخل نافذة معاينة مضمّنة.<br>
         <a href="/admin/login" target="_blank" rel="noopener"
            style="display:inline-block;margin-top:8px;font-weight:800;text-decoration:underline">
            ← افتح لوحة التحكم في تبويب مستقل ثم سجّل الدخول
         </a>
       </div>`
    : error ? `<div class="alert err">${esc(error)}</div>` : '';

  return `<!DOCTYPE html><html lang="ar" dir="rtl"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>تسجيل الدخول | ${esc(siteName)}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap">
<link rel="stylesheet" href="/css/admin.css">
</head><body class="login-body">
<form class="login-card" method="post" action="/admin/login">
  <div class="login-logo">
    <svg viewBox="0 0 40 40" width="52" height="52">
      <rect width="40" height="40" rx="10" fill="#0d5b7d"/>
      <rect x="9" y="7" width="7.5" height="26" rx="2.4" fill="#8ad6ef"/>
      <rect x="18" y="7" width="7.5" height="14" rx="2.4" fill="#46d6c5" opacity=".92" transform="rotate(32 21.7 14)"/>
      <rect x="18" y="19" width="7.5" height="14" rx="2.4" fill="#f7bd7c" transform="rotate(-32 21.7 26)"/>
    </svg>
  </div>
  <h1>لوحة التحكم</h1>
  <p class="sub">${esc(siteName)}</p>
  ${alertHtml}
  <label>البريد الإلكتروني</label>
  <input type="email" name="email" required autocomplete="username" dir="ltr" value="admin@example.com">
  <label>كلمة المرور</label>
  <input type="password" name="password" required autocomplete="current-password" dir="ltr" value="admin1234">
  <button class="btn primary block" type="submit">دخول</button>
  <a class="back" href="/">← العودة للموقع</a>
</form>
</body></html>`;
}

/* ============================================================
 *  الهيكل العام للوحة التحكم
 * ============================================================ */
function shell({ title, active, user, body, siteName, flash }) {
  const item = (href, key, label, iconName, badge) => `
    <a href="${href}" class="${active === key ? 'on' : ''}">
      ${ic(iconName)} <span>${label}</span>
      ${badge ? `<b class="badge">${badge}</b>` : ''}
    </a>`;

  return `<!DOCTYPE html><html lang="ar" dir="rtl"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>${esc(title)} | لوحة التحكم</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap">
<link rel="stylesheet" href="/css/admin.css">
</head><body>
<div class="adm">

  <aside class="side" id="side">
    <div class="side-top">
      <div class="brand">${ic('dash', 22)} <span>${esc(siteName)}</span></div>
    </div>
    <nav class="side-nav">
      <span class="nav-sep">عام</span>
      ${item('/admin', 'dash', 'الرئيسية', 'dash')}
      ${user.role !== 'author' ? item('/admin/leads', 'leads', 'طلبات العملاء', 'leads', flash?.newLeads) : ''}
      <span class="nav-sep">المحتوى</span>
      ${item('/admin/posts', 'posts', 'المقالات', 'posts')}
      ${user.role !== 'author' ? item('/admin/projects', 'projects', 'المشاريع', 'projects') : ''}
      ${user.role !== 'author' ? item('/admin/services', 'services', 'الخدمات', 'services') : ''}
      ${user.role !== 'author' ? item('/admin/pages', 'pages', 'الصفحات الثابتة', 'pages') : ''}
      <span class="nav-sep">النظام</span>
      ${user.role === 'admin' ? item('/admin/users', 'users', 'المستخدمون', 'users') : ''}
      ${user.role === 'admin' ? item('/admin/settings', 'settings', 'الإعدادات', 'settings') : ''}
      ${item('/', 'site', 'عرض الموقع', 'site')}
    </nav>
    <form class="side-out" method="post" action="/admin/logout">
      <button type="submit">${ic('logout')} <span>تسجيل الخروج</span></button>
    </form>
  </aside>

  <div class="main">
    <header class="topbar">
      <button class="menu-btn" onclick="document.getElementById('side').classList.toggle('open')" aria-label="القائمة">☰</button>
      <h1>${esc(title)}</h1>
      <div class="who">
        <span class="avatar">${esc((user.name || 'م')[0])}</span>
        <div><b>${esc(user.name)}</b><small>${
          { admin: 'مدير', editor: 'محرر', author: 'كاتب' }[user.role] || user.role
        }</small></div>
      </div>
    </header>
    <div class="content">
      ${flash?.ok ? `<div class="alert ok">${esc(flash.ok)}</div>` : ''}
      ${flash?.err ? `<div class="alert err">${esc(flash.err)}</div>` : ''}
      ${body}
    </div>
  </div>

</div>
<script src="/js/admin.js" defer></script>
<script src="/js/blocks.js" defer></script>
</body></html>`;
}

/* ============================================================
 *  لوحة المعلومات
 * ============================================================ */
function dashboard({ stats, recentLeads, topPosts }) {
  const card = (label, val, href, tone = '') => `
    <a class="stat ${tone}" href="${href}">
      <span class="stat-v">${val}</span>
      <span class="stat-l">${label}</span>
    </a>`;
  return `
<div class="stats">
  ${card('طلبات جديدة', stats.newLeads, '/admin/leads', 'accent')}
  ${card('إجمالي الطلبات', stats.leads, '/admin/leads')}
  ${card('المقالات', stats.posts, '/admin/posts')}
  ${card('المشاريع', stats.projects, '/admin/projects')}
  ${card('الخدمات', stats.services, '/admin/services')}
  ${card('مشاهدات المقالات', stats.views, '/admin/posts')}
</div>

<div class="cols-2">
  <section class="panel">
    <div class="panel-h"><h2>آخر طلبات العملاء</h2><a href="/admin/leads" class="lnk">عرض الكل</a></div>
    ${recentLeads.length ? `<table class="tbl">
      <thead><tr><th>الاسم</th><th>الهاتف</th><th>الخدمة</th><th>الحالة</th></tr></thead>
      <tbody>${recentLeads.map((l) => `<tr>
        <td>${esc(l.name)}</td>
        <td dir="ltr">${esc(l.phone)}</td>
        <td>${esc(l.service || '—')}</td>
        <td><span class="pill ${l.status === 'جديد' ? 'p-new' : l.status === 'مغلق' ? 'p-off' : 'p-ok'}">${esc(l.status)}</span></td>
      </tr>`).join('')}</tbody></table>` : '<p class="muted">لا توجد طلبات بعد.</p>'}
  </section>

  <section class="panel">
    <div class="panel-h"><h2>الأكثر قراءة</h2><a href="/admin/posts" class="lnk">المقالات</a></div>
    ${topPosts.length ? `<ul class="rank">${topPosts.map((p, i) => `<li>
      <span class="rk">${i + 1}</span>
      <a href="/admin/posts/${p.id}">${esc(p.title)}</a>
      <b>${p.views}</b></li>`).join('')}</ul>` : '<p class="muted">لا توجد مقالات.</p>'}
  </section>
</div>

<section class="panel">
  <div class="panel-h"><h2>إجراءات سريعة</h2></div>
  <div class="quick">
    <a class="btn primary" href="/admin/posts/new">+ مقال جديد</a>
    <a class="btn" href="/admin/projects/new">+ مشروع جديد</a>
    <a class="btn" href="/admin/services/new">+ خدمة جديدة</a>
    <a class="btn" href="/admin/pages/new">+ صفحة جديدة</a>
  </div>
</section>`;
}

/* ============================================================
 *  جدول محتوى عام (يخدم المقالات/المشاريع/الخدمات/الصفحات)
 * ============================================================ */
function listTable({ type, label, rows, cols }) {
  return `
<div class="panel-h main-h">
  <p class="muted">إجمالي: ${rows.length}</p>
  <a class="btn primary" href="/admin/${type}/new">+ إضافة ${label}</a>
</div>
<section class="panel">
${rows.length ? `<table class="tbl">
  <thead><tr>${cols.map((c) => `<th>${c.h}</th>`).join('')}<th style="width:170px">إجراءات</th></tr></thead>
  <tbody>${rows.map((r) => `<tr>
    ${cols.map((c) => `<td>${c.f(r)}</td>`).join('')}
    <td class="acts">
      <a class="btn xs" href="/admin/${type}/${r.id}">تعديل</a>
      ${r.slug ? `<a class="btn xs" target="_blank" href="${previewUrl(type, r.slug)}">معاينة</a>` : ''}
      <form method="post" action="/admin/${type}/${r.id}/delete" onsubmit="return confirm('تأكيد الحذف نهائياً؟')">
        <button class="btn xs danger" type="submit">حذف</button>
      </form>
    </td>
  </tr>`).join('')}</tbody>
</table>` : `<p class="muted">لا توجد عناصر. ابدأ بإضافة ${label}.</p>`}
</section>`;
}

const previewUrl = (type, slug) => ({
  posts: '/blog/', projects: '/projects/', services: '/services/', pages: '/page/',
}[type] + slug);

/** شارة الحالة (منشور / مسودة) */
const pubPill = (v) => v
  ? '<span class="pill p-ok">منشور</span>'
  : '<span class="pill p-off">مسودة</span>';

/* ============================================================
 *  نموذج تحرير موحّد
 * ============================================================ */
function editForm({ type, label, item = {}, fields, isNew }) {
  const f = (fd) => {
    const v = item[fd.name] ?? fd.default ?? '';
    const id = 'f_' + fd.name;
    if (fd.type === 'textarea')
      return `<div class="fld ${fd.wide ? 'wide' : ''}">
        <label for="${id}">${fd.label}</label>
        ${fd.hint ? `<small class="hint">${fd.hint}</small>` : ''}
        <textarea id="${id}" name="${fd.name}" rows="${fd.rows || 5}" ${fd.editor ? 'class="editor"' : ''}>${esc(v)}</textarea>
      </div>`;
    if (fd.type === 'select')
      return `<div class="fld"><label for="${id}">${fd.label}</label>
        <select id="${id}" name="${fd.name}">${fd.options.map((o) =>
          `<option value="${esc(o.v)}" ${String(v) === String(o.v) ? 'selected' : ''}>${esc(o.t)}</option>`).join('')}
        </select></div>`;
    if (fd.type === 'checkbox')
      return `<div class="fld chk">
        <label><input type="checkbox" name="${fd.name}" value="1" ${Number(v) ? 'checked' : ''}> ${fd.label}</label>
      </div>`;
    if (fd.type === 'blocks')
      return `<div class="fld wide">
        <div class="be">
          <div class="be-bar">
            <h3>محرر المحتوى</h3>
            <span class="be-count">0 بلوك</span>
          </div>
          <div class="be-list">
            <div class="be-empty">لا توجد بلوكات بعد — اضغط «إضافة بلوك» بالأسفل للبدء.</div>
          </div>
          <div class="be-add-wrap">
            <button type="button" class="be-add">＋ إضافة بلوك</button>
          </div>
        </div>
        <textarea id="blocksData" name="blocks" hidden>${esc(item.blocks || '')}</textarea>
        ${item.body && String(item.body).trim() ? `<details class="be-legacy">
          <summary>هذا المحتوى مكتوب بالنظام القديم (HTML) — اضغط لعرضه أو تحويله لبلوكات</summary>
          <p style="font-size:.85rem;color:#9a6b1e;margin:8px 0">
            المحتوى القديم يظهر في الموقع بشكل طبيعي. يمكنك تحويله إلى بلوكات لتحريره بسهولة.
          </p>
          <button type="button" class="btn" id="beConvert">تحويل المحتوى القديم إلى بلوكات</button>
          <textarea id="legacyBody" name="body" rows="8">${esc(item.body || '')}</textarea>
        </details>` : '<input type="hidden" name="body" value="">'}
      </div>`;

    if (fd.type === 'image')
      return `<div class="fld ${fd.wide ? 'wide' : ''}">
        <label for="${id}">${fd.label}</label>
        <div class="img-row">
          <input id="${id}" name="${fd.name}" value="${esc(v)}" placeholder="/uploads/example.jpg" dir="ltr">
          <label class="btn up-btn">رفع صورة
            <input type="file" accept="image/*" data-target="${id}" class="uploader" hidden>
          </label>
        </div>
        <img class="img-prev" src="${esc(v)}" alt="" ${v ? '' : 'style="display:none"'}>
      </div>`;
    return `<div class="fld ${fd.wide ? 'wide' : ''}">
      <label for="${id}">${fd.label}</label>
      ${fd.hint ? `<small class="hint">${fd.hint}</small>` : ''}
      <input id="${id}" name="${fd.name}" value="${esc(v)}" ${fd.required ? 'required' : ''} ${fd.dir ? `dir="${fd.dir}"` : ''}>
    </div>`;
  };

  return `
<form method="post" class="edit-form" action="/admin/${type}/${isNew ? 'new' : item.id}">
  <div class="panel-h main-h">
    <a class="lnk" href="/admin/${type}">← رجوع للقائمة</a>
    <div class="acts">
      ${!isNew && item.slug ? `<a class="btn" target="_blank" href="${previewUrl(type, item.slug)}">معاينة</a>` : ''}
      <button class="btn primary" type="submit">${isNew ? 'نشر' : 'حفظ التعديلات'}</button>
    </div>
  </div>
  <section class="panel">
    <div class="fgrid">${fields.map(f).join('')}</div>
  </section>
  <div class="form-foot">
    <button class="btn primary lg" type="submit">${isNew ? 'نشر ' + label : 'حفظ التعديلات'}</button>
  </div>
</form>`;
}

/* ============================================================
 *  صفحة الطلبات
 * ============================================================ */
function leadsPage(rows) {
  return `
<section class="panel">
${rows.length ? `<table class="tbl">
<thead><tr><th>التاريخ</th><th>الاسم</th><th>الهاتف</th><th>المدينة</th><th>الخدمة</th><th>المساحة</th><th>الرسالة</th><th>الحالة</th><th></th></tr></thead>
<tbody>${rows.map((l) => `<tr>
  <td class="nowrap">${esc((l.created_at || '').slice(0, 16))}</td>
  <td><b>${esc(l.name)}</b></td>
  <td dir="ltr" class="nowrap">
    <a href="tel:${esc(l.phone)}">${esc(l.phone)}</a>
    <a class="wa" target="_blank" href="https://wa.me/${esc(l.phone.replace(/\D/g, ''))}">واتساب</a>
  </td>
  <td>${esc(l.city || '—')}</td>
  <td>${esc(l.service || '—')}</td>
  <td>${esc(l.area || '—')}</td>
  <td class="msg" title="${esc(l.message || '')}">${esc((l.message || '—').slice(0, 60))}</td>
  <td>
    <form method="post" action="/admin/leads/${l.id}/status" class="inline">
      <select name="status" onchange="this.form.submit()">
        ${['جديد', 'تم التواصل', 'مغلق'].map((s) =>
          `<option ${l.status === s ? 'selected' : ''}>${s}</option>`).join('')}
      </select>
    </form>
  </td>
  <td>
    <form method="post" action="/admin/leads/${l.id}/delete" onsubmit="return confirm('حذف الطلب؟')">
      <button class="btn xs danger">حذف</button>
    </form>
  </td>
</tr>`).join('')}</tbody></table>` : '<p class="muted">لا توجد طلبات حتى الآن.</p>'}
</section>`;
}

/* ============================================================
 *  صفحة الإعدادات
 * ============================================================ */
function settingsPage(s) {
  // منتقي حالة الحقل: يظهر / إجباري / مخفي
  const fieldState = (name, label) => {
    const v = s[name] || 'on';
    const opt = (val, txt) => `<option value="${val}" ${v === val ? 'selected' : ''}>${txt}</option>`;
    return `<div class="fld"><label for="s_${name}">${label}</label>
      <select id="s_${name}" name="${name}">
        ${opt('on', 'يظهر (اختياري)')}${opt('req', 'يظهر (إجباري)')}${opt('off', 'مخفي')}
      </select></div>`;
  };
  const t = (name, label, hint = '', dir = '') => `
    <div class="fld"><label for="s_${name}">${label}</label>
    ${hint ? `<small class="hint">${hint}</small>` : ''}
    <input id="s_${name}" name="${name}" value="${esc(s[name] || '')}" ${dir ? `dir="${dir}"` : ''}></div>`;
  return `
<form method="post" action="/admin/settings">
  <section class="panel">
    <div class="panel-h"><h2>هوية الموقع</h2></div>
    <div class="fgrid">
      ${t('site_name', 'اسم الموقع')}
      ${t('site_tagline', 'الشعار النصي (Tagline)')}
      <div class="fld wide"><label for="s_desc">وصف الموقع (يظهر في نتائج جوجل)</label>
        <textarea id="s_desc" name="site_desc" rows="3">${esc(s.site_desc || '')}</textarea></div>
      ${t('site_url', 'رابط الموقع الكامل', 'مهم جداً لخريطة الموقع والروابط الأساسية', 'ltr')}
      ${t('primary_color', 'اللون الأساسي', 'مثال: #0f4c81', 'ltr')}
    </div>
  </section>

  <section class="panel">
    <div class="panel-h"><h2>بيانات التواصل</h2></div>
    <div class="fgrid">
      ${t('phone', 'رقم الهاتف', '', 'ltr')}
      ${t('whatsapp', 'رقم واتساب', 'بصيغة دولية بدون + مثل 201000000000', 'ltr')}
      ${t('address', 'العنوان')}
      ${t('working_hours', 'مواعيد العمل')}
      ${t('facebook', 'رابط فيسبوك', '', 'ltr')}
      ${t('instagram', 'رابط إنستجرام', '', 'ltr')}
      ${t('youtube', 'رابط يوتيوب', '', 'ltr')}
    </div>
  </section>

  <section class="panel">
    <div class="panel-h"><h2>الربح والتحليلات</h2></div>
    <div class="fgrid">
      ${t('adsense_client', 'معرّف ناشر أدسنس', 'مثال: ca-pub-1234567890123456', 'ltr')}
      <div class="fld"><label for="s_auto">الإعلانات التلقائية</label>
        <select id="s_auto" name="adsense_auto">
          <option value="1" ${s.adsense_auto === '1' ? 'selected' : ''}>مفعّلة</option>
          <option value="0" ${s.adsense_auto !== '1' ? 'selected' : ''}>معطّلة</option>
        </select></div>
      ${t('ad_slot_article', 'معرّف الوحدة الإعلانية داخل المقال', 'Ad Slot ID', 'ltr')}
      ${t('ga_id', 'معرّف Google Analytics', 'مثال: G-XXXXXXX', 'ltr')}
      ${t('gsc_verify', 'كود تحقق Search Console', 'محتوى الـ content فقط', 'ltr')}
    </div>
  </section>


  <section class="panel">
    <div class="panel-h"><h2>نموذج التواصل</h2></div>
    <p class="muted" style="font-size:.88rem;margin-top:-6px">
      تحكّم كامل في نصوص النموذج وأي حقل يظهر للزائر وأيه إجباري.
    </p>
    <div class="fgrid">
      ${t('form_title', 'عنوان النموذج')}
      ${t('form_btn', 'نص زر الإرسال')}
      <div class="fld wide"><label for="s_fi">النص التعريفي أعلى النموذج</label>
        <textarea id="s_fi" name="form_intro" rows="2">${esc(s.form_intro || '')}</textarea></div>
      <div class="fld wide"><label for="s_fs">رسالة الشكر بعد الإرسال</label>
        <textarea id="s_fs" name="form_success" rows="2">${esc(s.form_success || '')}</textarea></div>
    </div>

    <div class="panel-h" style="margin-top:18px"><h2 style="font-size:.95rem">حالة الحقول</h2></div>
    <div class="fgrid">
      ${fieldState('form_city', 'حقل المدينة')}
      ${fieldState('form_area', 'حقل المساحة التقريبية')}
      ${fieldState('form_service', 'حقل الخدمة المطلوبة')}
      ${fieldState('form_message', 'حقل التفاصيل الإضافية')}
    </div>
    <p class="muted" style="font-size:.83rem">
      حقلا <b>الاسم</b> و<b>رقم الهاتف</b> إجباريان دائماً ولا يمكن إخفاؤهما.
      لا يوجد حقل بريد إلكتروني في النموذج إطلاقاً.
    </p>
  </section>

  <div class="form-foot"><button class="btn primary lg">حفظ الإعدادات</button></div>
</form>`;
}

/* ============================================================
 *  صفحة المستخدمين
 * ============================================================ */
function usersPage({ rows, me, roles }) {
  const pill = (r) => {
    const c = { admin: 'p-new', editor: 'p-ok', author: 'p-off' }[r] || 'p-off';
    return `<span class="pill ${c}">${(roles[r] || {}).label || r}</span>`;
  };
  return `
<section class="panel">
  <div class="panel-h">
    <h2>المستخدمون (${rows.length})</h2>
    <a class="btn primary" href="#addUser">+ إضافة مستخدم</a>
  </div>
  <table class="tbl">
    <thead><tr><th>الاسم</th><th>البريد</th><th>الدور</th><th>المقالات</th><th>أُضيف في</th><th style="width:150px">إجراءات</th></tr></thead>
    <tbody>${rows.map((u) => `<tr>
      <td><b>${esc(u.name)}</b> ${u.id === me.id ? '<small class="muted">(أنت)</small>' : ''}</td>
      <td dir="ltr">${esc(u.email)}</td>
      <td>${pill(u.role)}</td>
      <td>${u.posts || 0}</td>
      <td class="nowrap">${esc((u.created_at || '').slice(0, 10))}</td>
      <td class="acts">
        <a class="btn xs" href="/admin/users/${u.id}">تعديل</a>
        ${u.id !== me.id ? `<form method="post" action="/admin/users/${u.id}/delete"
          onsubmit="return confirm('حذف المستخدم؟ مقالاته ستبقى منشورة.')">
          <button class="btn xs danger">حذف</button></form>` : ''}
      </td>
    </tr>`).join('')}</tbody>
  </table>
</section>

<section class="panel">
  <div class="panel-h"><h2>شرح الأدوار</h2></div>
  <table class="tbl">
    <thead><tr><th>الدور</th><th>المحتوى</th><th>طلبات العملاء</th><th>الإعدادات</th><th>المستخدمون</th></tr></thead>
    <tbody>
      <tr><td>${pill('admin')}</td><td>كل المحتوى</td><td>✓</td><td>✓</td><td>✓</td></tr>
      <tr><td>${pill('editor')}</td><td>كل المحتوى</td><td>✓</td><td>✗</td><td>✗</td></tr>
      <tr><td>${pill('author')}</td><td>مقالاته فقط</td><td>✗</td><td>✗</td><td>✗</td></tr>
    </tbody>
  </table>
</section>

<div class="cols-2">
  <section class="panel" id="addUser">
    <div class="panel-h"><h2>إضافة مستخدم جديد</h2></div>
    <form method="post" action="/admin/users/new" class="fgrid">
      <div class="fld"><label>الاسم</label><input name="name" required></div>
      <div class="fld"><label>البريد الإلكتروني</label><input name="email" type="email" required dir="ltr"></div>
      <div class="fld"><label>كلمة المرور</label>
        <small class="hint">8 أحرف على الأقل</small>
        <input name="password" type="password" required minlength="8" dir="ltr"></div>
      <div class="fld"><label>الدور</label>
        <select name="role">
          <option value="author">كاتب — مقالاته فقط</option>
          <option value="editor" selected>محرر — كل المحتوى</option>
          <option value="admin">مدير — كل شيء</option>
        </select></div>
      <div class="fld wide"><button class="btn primary">إضافة المستخدم</button></div>
    </form>
  </section>

  <section class="panel">
    <div class="panel-h"><h2>تغيير كلمة مروري</h2></div>
    <form method="post" action="/admin/password" class="fgrid">
      <div class="fld"><label>كلمة المرور الحالية</label><input name="current" type="password" required dir="ltr"></div>
      <div class="fld"><label>كلمة المرور الجديدة</label><input name="next" type="password" required minlength="8" dir="ltr"></div>
      <div class="fld wide"><button class="btn primary">تحديث كلمة المرور</button></div>
    </form>
  </section>
</div>`;
}

/* ============================================================
 *  صفحة تعديل مستخدم
 * ============================================================ */
function userEdit({ u, me, roles }) {
  const opt = (v, t) => `<option value="${v}" ${u.role === v ? 'selected' : ''}>${t}</option>`;
  return `
<form method="post" action="/admin/users/${u.id}">
  <div class="panel-h main-h">
    <a class="lnk" href="/admin/users">← رجوع لقائمة المستخدمين</a>
    <button class="btn primary" type="submit">حفظ التعديلات</button>
  </div>

  <section class="panel">
    <div class="panel-h"><h2>بيانات المستخدم</h2></div>
    <div class="fgrid">
      <div class="fld"><label>الاسم</label>
        <input name="name" value="${esc(u.name)}" required></div>
      <div class="fld"><label>البريد الإلكتروني</label>
        <input name="email" type="email" value="${esc(u.email)}" required dir="ltr"></div>
      <div class="fld"><label>الدور</label>
        <select name="role">
          ${opt('author', 'كاتب — مقالاته فقط')}
          ${opt('editor', 'محرر — كل المحتوى')}
          ${opt('admin', 'مدير — كل شيء')}
        </select>
        ${u.id === me.id ? '<small class="hint">لا يمكنك إزالة دور المدير عن نفسك إن كنت المدير الوحيد.</small>' : ''}
      </div>
      <div class="fld"><label>تاريخ الإضافة</label>
        <input value="${esc((u.created_at || '').slice(0, 16))}" disabled dir="ltr"></div>
    </div>
  </section>

  <section class="panel">
    <div class="panel-h"><h2>إعادة تعيين كلمة المرور</h2></div>
    <p class="muted" style="font-size:.87rem;margin-top:-6px">
      اتركه فارغاً للإبقاء على كلمة المرور الحالية.
    </p>
    <div class="fgrid">
      <div class="fld"><label>كلمة مرور جديدة</label>
        <input name="password" type="password" minlength="8" dir="ltr" placeholder="8 أحرف على الأقل">
      </div>
    </div>
  </section>

  <div class="form-foot"><button class="btn primary lg" type="submit">حفظ التعديلات</button></div>
</form>`;
}

module.exports = { login, shell, dashboard, listTable, editForm, leadsPage, settingsPage, usersPage, userEdit, pubPill };
