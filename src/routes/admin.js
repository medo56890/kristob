/**
 * =============================================================
 *  routes/admin.js — لوحة التحكم: مصادقة + CRUD كامل + رفع صور
 * =============================================================
 *  الحماية المطبقة:
 *   - كلمات المرور مشفّرة بـ bcrypt (لا تُخزَّن أبداً كنص صريح)
 *   - جلسات عبر كوكي httpOnly + sameSite=lax
 *   - حماية CSRF بتوكن لكل جلسة على كل طلب POST
 *   - منع فهرسة اللوحة (noindex) وتحديد محاولات الدخول
 * =============================================================
 */
const express = require('express');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { db, allSettings, setSetting } = require('../db');
const A = require('../views/admin');

const router = express.Router();

/* ---------- إعداد رفع الصور ---------- */
const UP_DIR = path.join(__dirname, '..', '..', 'public', 'uploads');
if (!fs.existsSync(UP_DIR)) fs.mkdirSync(UP_DIR, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, UP_DIR),
    filename: (req, file, cb) => {
      // اسم آمن: بدون مسافات أو محارف خاصة قد تُستغل
      const ext = path.extname(file.originalname).toLowerCase().slice(0, 5);
      cb(null, Date.now() + '-' + Math.random().toString(36).slice(2, 8) + ext);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 ميجابايت كحد أقصى
  fileFilter: (req, file, cb) =>
    cb(null, /^image\/(jpeg|png|webp|gif|avif|svg\+xml)$/.test(file.mimetype)),
});

/* ---------- أدوات مساعدة ---------- */

/** توليد slug صالح للروابط يدعم العربية */
function slugify(str, fallback = 'item') {
  const s = String(str || '').trim().toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/[^\p{L}\p{N}-]/gu, '')
    .replace(/-+/g, '-').replace(/^-|-$/g, '');
  return s || fallback + '-' + Date.now();
}

/** يضمن عدم تكرار الـ slug داخل الجدول */
function uniqueSlug(table, slug, id = 0) {
  let out = slug, i = 2;
  while (db.prepare(`SELECT id FROM ${table} WHERE slug=? AND id!=?`).get(out, id)) out = `${slug}-${i++}`;
  return out;
}

/** بوابة المصادقة: تُطبَّق على كل مسارات /admin عدا الدخول */
function auth(req, res, next) {
  if (!req.session.user) {
    // إن جاء المستخدم للتو من عملية دخول ناجحة ولا توجد جلسة،
    // فهذا يعني أن المتصفح رفض حفظ الكوكي (شائع داخل الإطارات).
    if (req.query.welcome) return res.redirect('/admin/login?nocookie=1');
    return res.redirect('/admin/login');
  }
  req.user = req.session.user;
  next();
}

/* -------------------------------------------------------------
 *  نظام الصلاحيات (ثلاثة أدوار)
 * -------------------------------------------------------------
 *  admin  : كل شيء — الإعدادات والمستخدمون وكل المحتوى
 *  editor : كل المحتوى والطلبات، بلا إعدادات أو مستخدمين
 *  author : محتواه هو فقط (ينشئ ويحرر ويحذف ما كتبه)
 * ------------------------------------------------------------- */
const ROLES = {
  admin:  { label: 'مدير',  rank: 3 },
  editor: { label: 'محرر',  rank: 2 },
  author: { label: 'كاتب',  rank: 1 },
};
const validRole = (r) => (Object.prototype.hasOwnProperty.call(ROLES, r) ? r : 'author');

/** يمنع غير المدير من الوصول للإعدادات والمستخدمين */
function adminOnly(req, res, next) {
  if (req.user.role !== 'admin')
    return res.status(403).send('غير مصرح لك بالوصول إلى هذا القسم.');
  next();
}

/** الطلبات: للمدير والمحرر فقط */
function editorUp(req, res, next) {
  if (ROLES[req.user.role].rank < 2)
    return res.status(403).send('غير مصرح لك بالوصول إلى طلبات العملاء.');
  next();
}

/**
 * هل يملك المستخدم الحالي حق التصرف في هذا العنصر؟
 * الكاتب لا يتحكم إلا فيما أنشأه بنفسه.
 */
function canTouch(user, table, id) {
  if (ROLES[user.role].rank >= 2) return true;
  if (table !== 'posts') return false;        // الكاتب يتعامل مع المقالات فقط
  const row = db.prepare('SELECT author_id FROM posts WHERE id=?').get(id);
  return !!row && Number(row.author_id) === Number(user.id);
}

/** التحقق من توكن CSRF في كل طلب POST */
function csrfCheck(req, res, next) {
  if (req.method !== 'POST') return next();
  if (req.body._csrf && req.body._csrf === req.session.csrf) return next();
  return res.status(403).send('طلب غير صالح (CSRF). أعد تحميل الصفحة وحاول مجدداً.');
}

/** يحقن حقل CSRF المخفي داخل كل نموذج في صفحات اللوحة */
function injectCsrf(html, token) {
  return html.replace(/<form([^>]*)>/g, (m, attrs) =>
    /method=["']?post/i.test(attrs)
      ? `<form${attrs}><input type="hidden" name="_csrf" value="${token}">`
      : m);
}

/** يختصر بناء الصفحة داخل الهيكل العام */
function view(req, res, { title, active, body, flash }) {
  const s = allSettings();
  const newLeads = db.prepare("SELECT COUNT(*) c FROM leads WHERE status='جديد'").get().c;
  const html = A.shell({
    title, active, user: req.user, siteName: s.site_name,
    flash: { ...flash, newLeads: newLeads || 0 },
    body,
  });
  res.send(injectCsrf(html, req.session.csrf));
}

/** يقرأ رسالة الفلاش من الاستعلام (?ok=... / ?err=...) */
const flashOf = (req) => ({ ok: req.query.ok, err: req.query.err });

/* =============================================================
 *  المصادقة
 * ============================================================= */
const loginAttempts = new Map(); // حد بسيط للمحاولات في الذاكرة

router.get('/login', (req, res) => {
  if (req.session.user) return res.redirect('/admin');
  const s = allSettings();
  let msg = '';
  if (req.query.e) msg = 'بيانات الدخول غير صحيحة.';
  if (req.query.nocookie) msg = 'nocookie';
  res.send(injectCsrf(A.login(msg, s.site_name), req.session.csrf));
});

router.post('/login', (req, res) => {
  const ip = req.ip;
  const rec = loginAttempts.get(ip) || { n: 0, t: Date.now() };
  if (Date.now() - rec.t > 15 * 60 * 1000) { rec.n = 0; rec.t = Date.now(); } // نافذة 15 دقيقة
  if (rec.n >= 8) return res.status(429).send('محاولات كثيرة. حاول بعد 15 دقيقة.');

  const { email, password } = req.body;
  const u = db.prepare('SELECT * FROM users WHERE email=?').get(String(email || '').trim().toLowerCase());

  if (!u || !bcrypt.compareSync(String(password || ''), u.password_hash)) {
    rec.n++; loginAttempts.set(ip, rec);
    return res.redirect('/admin/login?e=1');
  }

  loginAttempts.delete(ip);
  req.session.regenerate((err) => {          // تجديد الجلسة = حماية من Session Fixation
    if (err) return res.status(500).send('خطأ');
    req.session.user = { id: u.id, name: u.name, email: u.email, role: u.role };
    req.session.csrf = Math.random().toString(36).slice(2) + Date.now().toString(36);
    // نحفظ الجلسة صراحةً قبل التحويل لضمان كتابة الكوكي أولاً
    req.session.save(() => res.redirect('/admin?welcome=1'));
  });
});

router.post('/logout', (req, res) => req.session.destroy(() => res.redirect('/admin/login')));

/* من هنا فصاعداً: كل شيء يتطلب تسجيل دخول */
router.use(auth, csrfCheck);

/* =============================================================
 *  لوحة المعلومات
 * ============================================================= */
router.get('/', (req, res) => {
  const one = (q) => db.prepare(q).get().c;
  view(req, res, {
    title: 'لوحة المعلومات', active: 'dash', flash: flashOf(req),
    body: A.dashboard({
      stats: {
        leads:    one('SELECT COUNT(*) c FROM leads'),
        newLeads: one("SELECT COUNT(*) c FROM leads WHERE status='جديد'"),
        posts:    one('SELECT COUNT(*) c FROM posts'),
        projects: one('SELECT COUNT(*) c FROM projects'),
        services: one('SELECT COUNT(*) c FROM services'),
        views:    db.prepare('SELECT COALESCE(SUM(views),0) c FROM posts').get().c,
      },
      recentLeads: db.prepare('SELECT * FROM leads ORDER BY id DESC LIMIT 6').all(),
      topPosts:    db.prepare('SELECT id,title,views FROM posts ORDER BY views DESC LIMIT 6').all(),
    }),
  });
});

/* =============================================================
 *  رفع الصور (يستدعيه محرر المحتوى عبر fetch)
 * ============================================================= */
router.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'ملف غير صالح' });
  res.json({ url: '/uploads/' + req.file.filename });
});

/* =============================================================
 *  مولّد CRUD عام — يبني مسارات كاملة لأي نوع محتوى
 * ============================================================= */
function crud({ type, table, label, columns, fields, normalize }) {
  /* حارس: الكاتب مسموح له بالمقالات فقط */
  const guard = (req, res, next) => {
    if (ROLES[req.user.role].rank < 2 && table !== 'posts')
      return res.status(403).send('غير مصرح لك بالوصول إلى هذا القسم.');
    next();
  };
  router.use(`/${type}`, guard);

  /* قائمة العناصر */
  router.get(`/${type}`, (req, res) => {
    view(req, res, {
      title: label.plural, active: type, flash: flashOf(req),
      body: A.listTable({
        type, label: label.single,
        rows: (ROLES[req.user.role].rank < 2 && table === 'posts')
          ? db.prepare('SELECT * FROM posts WHERE author_id=? ORDER BY id DESC').all(req.user.id)
          : db.prepare(`SELECT * FROM ${table} ORDER BY id DESC`).all(),
        cols: columns,
      }),
    });
  });

  /* نموذج الإضافة */
  router.get(`/${type}/new`, (req, res) => {
    view(req, res, {
      title: `إضافة ${label.single}`, active: type,
      body: A.editForm({ type, label: label.single, fields, isNew: true, item: {} }),
    });
  });

  /* نموذج التعديل */
  router.get(`/${type}/:id`, (req, res) => {
    const item = db.prepare(`SELECT * FROM ${table} WHERE id=?`).get(req.params.id);
    if (!item) return res.redirect(`/admin/${type}?err=العنصر غير موجود`);
    view(req, res, {
      title: `تعديل: ${item.title}`, active: type, flash: flashOf(req),
      body: A.editForm({ type, label: label.single, fields, item, isNew: false }),
    });
  });

  /** يحوّل بيانات النموذج إلى صف قاعدة بيانات */
  const buildRow = (body, id = 0) => {
    const row = {};
    for (const f of fields) {
      if (f.type === 'checkbox') row[f.name] = body[f.name] ? 1 : 0;
      else if (f.type === 'blocks') {
        // المحرر يرسل حقلين: blocks (JSON) و body (المحتوى القديم إن وُجد)
        row.body = (body.body ?? '').toString();
        let bl = (body.blocks ?? '').toString().trim();
        try {
          const parsed = JSON.parse(bl || '[]');
          bl = Array.isArray(parsed) ? JSON.stringify(parsed) : '';
        } catch { bl = ''; }
        row.blocks = bl;
      }
      else row[f.name] = (body[f.name] ?? '').toString().trim();
    }
    if ('slug' in row) row.slug = uniqueSlug(table, slugify(row.slug || row.title), id);
    return normalize ? normalize(row, body) : row;
  };

  /* حفظ عنصر جديد */
  router.post(`/${type}/new`, (req, res) => {
    const row = buildRow(req.body);
    // نسبة المقال لكاتبه الفعلي (كان مثبتاً على المستخدم رقم 1)
    if (table === 'posts') row.author_id = req.user.id;
    const keys = Object.keys(row);
    db.prepare(`INSERT INTO ${table} (${keys.join(',')}) VALUES (${keys.map((k) => '@' + k).join(',')})`).run(row);
    res.redirect(`/admin/${type}?ok=تمت الإضافة بنجاح`);
  });

  /* تحديث عنصر */
  router.post(`/${type}/:id`, (req, res) => {
    const id = Number(req.params.id);
    if (!canTouch(req.user, table, id))
      return res.redirect(`/admin/${type}?err=لا تملك صلاحية تعديل هذا العنصر`);
    const row = buildRow(req.body, id);
    db.prepare(`UPDATE ${table} SET ${Object.keys(row).map((k) => `${k}=@${k}`).join(',')} WHERE id=@id`)
      .run({ ...row, id });
    res.redirect(`/admin/${type}/${id}?ok=تم حفظ التعديلات`);
  });

  /* حذف عنصر */
  router.post(`/${type}/:id/delete`, (req, res) => {
    if (!canTouch(req.user, table, Number(req.params.id)))
      return res.redirect(`/admin/${type}?err=لا تملك صلاحية حذف هذا العنصر`);
    db.prepare(`DELETE FROM ${table} WHERE id=?`).run(req.params.id);
    res.redirect(`/admin/${type}?ok=تم الحذف`);
  });
}

/* ---------- حقول مشتركة ---------- */
const seoFields = [
  { name: 'slug', label: 'الرابط (Slug)', hint: 'يُولَّد تلقائياً من العنوان إن تُرك فارغاً', dir: 'ltr' },
  { name: 'meta_desc', label: 'وصف السيو (Meta Description)', type: 'textarea', rows: 2, wide: true,
    hint: 'من 120 إلى 160 حرفاً — هو ما يظهر تحت العنوان في نتائج جوجل' },
];

/* ---------- المقالات ---------- */
crud({
  type: 'posts', table: 'posts',
  label: { single: 'مقال', plural: 'المقالات' },
  columns: [
    { h: 'الصورة', f: (r) => r.cover ? `<img class="th" src="${r.cover}" alt="">` : '—' },
    { h: 'العنوان', f: (r) => `<a href="/admin/posts/${r.id}"><b>${r.title}</b></a>` },
    { h: 'المشاهدات', f: (r) => r.views },
    { h: 'الحالة', f: (r) => A.pubPill(r.published) },
    { h: 'التاريخ', f: (r) => `<span class="nowrap">${(r.created_at || '').slice(0, 10)}</span>` },
  ],
  fields: [
    { name: 'title', label: 'عنوان المقال', required: true, wide: true },
    ...seoFields,
    { name: 'cover', label: 'صورة الغلاف', type: 'image', wide: true },
    { name: 'excerpt', label: 'مقتطف قصير', type: 'textarea', rows: 2, wide: true },
    { name: 'tags', label: 'الوسوم', hint: 'مفصولة بفاصلة' },
    { name: 'published', label: 'منشور', type: 'checkbox', default: 1 },
    { name: 'body', label: 'المحتوى', type: 'blocks', wide: true },
  ],

});

/* ---------- المشاريع ---------- */
crud({
  type: 'projects', table: 'projects',
  label: { single: 'مشروع', plural: 'المشاريع' },
  columns: [
    { h: 'الصورة', f: (r) => r.cover ? `<img class="th" src="${r.cover}" alt="">` : '—' },
    { h: 'العنوان', f: (r) => `<a href="/admin/projects/${r.id}"><b>${r.title}</b></a>` },
    { h: 'التصنيف', f: (r) => r.category },
    { h: 'الموقع', f: (r) => r.location || '—' },
    { h: 'مميز', f: (r) => r.featured ? '★' : '—' },
    { h: 'الحالة', f: (r) => A.pubPill(r.published) },
  ],
  fields: [
    { name: 'title', label: 'اسم المشروع', required: true, wide: true },
    ...seoFields,
    { name: 'category', label: 'التصنيف', type: 'select', options:
      ['سكني', 'تجاري', 'فنادق', 'ديكور', 'صيانة'].map((v) => ({ v, t: v })) },
    { name: 'location', label: 'الموقع' },
    { name: 'year', label: 'سنة التنفيذ' },
    { name: 'cover', label: 'صورة الغلاف', type: 'image' },
    { name: 'gallery', label: 'صور إضافية', wide: true, hint: 'مسارات مفصولة بفاصلة، مثال: /uploads/a.jpg,/uploads/b.jpg' },
    { name: 'excerpt', label: 'وصف مختصر', type: 'textarea', rows: 2, wide: true },
    { name: 'featured', label: 'إظهار في الصفحة الرئيسية', type: 'checkbox' },
    { name: 'published', label: 'منشور', type: 'checkbox', default: 1 },
    { name: 'body', label: 'المحتوى', type: 'blocks', wide: true },
  ],
});

/* ---------- الخدمات ---------- */
crud({
  type: 'services', table: 'services',
  label: { single: 'خدمة', plural: 'الخدمات' },
  columns: [
    { h: 'العنوان', f: (r) => `<a href="/admin/services/${r.id}"><b>${r.title}</b></a>` },
    { h: 'السعر', f: (r) => r.price_from || '—' },
    { h: 'الترتيب', f: (r) => r.sort_order },
    { h: 'الحالة', f: (r) => A.pubPill(r.published) },
  ],
  fields: [
    { name: 'title', label: 'اسم الخدمة', required: true, wide: true },
    ...seoFields,
    { name: 'icon', label: 'الأيقونة', type: 'select', options: [
      { v: 'wall', t: 'حائط' }, { v: 'drop', t: 'قطرة ماء' }, { v: 'building', t: 'مبنى' },
      { v: 'sun', t: 'شمس' }, { v: 'tools', t: 'أدوات' }, { v: 'truck', t: 'شاحنة' }, { v: 'brick', t: 'طوبة' }] },
    { name: 'price_from', label: 'السعر يبدأ من' },
    { name: 'sort_order', label: 'ترتيب العرض', hint: 'الأصغر يظهر أولاً' },
    { name: 'published', label: 'منشورة', type: 'checkbox', default: 1 },
    { name: 'excerpt', label: 'وصف مختصر (يظهر في البطاقة)', type: 'textarea', rows: 2, wide: true },
    { name: 'body', label: 'المحتوى', type: 'blocks', wide: true },
  ],
});

/* ---------- الصفحات الثابتة ---------- */
crud({
  type: 'pages', table: 'pages',
  label: { single: 'صفحة', plural: 'الصفحات الثابتة' },
  columns: [
    { h: 'العنوان', f: (r) => `<a href="/admin/pages/${r.id}"><b>${r.title}</b></a>` },
    { h: 'الرابط', f: (r) => `<span dir="ltr">/page/${r.slug}</span>` },
    { h: 'في الفوتر', f: (r) => r.in_footer ? 'نعم' : 'لا' },
    { h: 'الحالة', f: (r) => A.pubPill(r.published) },
  ],
  fields: [
    { name: 'title', label: 'عنوان الصفحة', required: true, wide: true },
    ...seoFields,
    { name: 'in_footer', label: 'إظهار الرابط في الفوتر', type: 'checkbox', default: 1 },
    { name: 'published', label: 'منشورة', type: 'checkbox', default: 1 },
    { name: 'body', label: 'المحتوى', type: 'blocks', wide: true },
  ],
});

/* =============================================================
 *  طلبات العملاء
 * ============================================================= */
router.get('/leads', editorUp, (req, res) => {
  view(req, res, {
    title: 'طلبات العملاء', active: 'leads', flash: flashOf(req),
    body: A.leadsPage(db.prepare('SELECT * FROM leads ORDER BY id DESC').all()),
  });
});

router.post('/leads/:id/status', editorUp, (req, res) => {
  db.prepare('UPDATE leads SET status=? WHERE id=?').run(req.body.status, req.params.id);
  res.redirect('/admin/leads?ok=تم تحديث الحالة');
});

router.post('/leads/:id/delete', editorUp, (req, res) => {
  db.prepare('DELETE FROM leads WHERE id=?').run(req.params.id);
  res.redirect('/admin/leads?ok=تم حذف الطلب');
});

/* =============================================================
 *  الإعدادات (للمدير فقط)
 * ============================================================= */
router.get('/settings', adminOnly, (req, res) => {
  view(req, res, {
    title: 'إعدادات الموقع', active: 'settings', flash: flashOf(req),
    body: A.settingsPage(allSettings()),
  });
});

router.post('/settings', adminOnly, (req, res) => {
  for (const [k, v] of Object.entries(req.body)) {
    if (k === '_csrf') continue;
    setSetting(k, v);
  }
  res.redirect('/admin/settings?ok=تم حفظ الإعدادات');
});

/* =============================================================
 *  المستخدمون
 * ============================================================= */
router.get('/users', adminOnly, (req, res) => {
  view(req, res, {
    title: 'المستخدمون', active: 'users', flash: flashOf(req),
    body: A.usersPage({
      rows: db.prepare(`SELECT u.id,u.name,u.email,u.role,u.created_at,
        (SELECT COUNT(*) FROM posts WHERE author_id=u.id) posts
        FROM users u ORDER BY u.id`).all(),
      me: req.user, roles: ROLES,
    }),
  });
});

router.post('/users/new', adminOnly, (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password || password.length < 8)
    return res.redirect('/admin/users?err=بيانات ناقصة أو كلمة مرور أقل من 8 أحرف');
  try {
    db.prepare('INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,?)')
      .run(name.trim(), email.trim().toLowerCase(), bcrypt.hashSync(password, 10), validRole(role));
    res.redirect('/admin/users?ok=تمت إضافة المستخدم');
  } catch {
    res.redirect('/admin/users?err=البريد الإلكتروني مستخدم بالفعل');
  }
});

/** صفحة تعديل مستخدم */
router.get('/users/:id', adminOnly, (req, res) => {
  const u = db.prepare('SELECT id,name,email,role,created_at FROM users WHERE id=?').get(req.params.id);
  if (!u) return res.redirect('/admin/users?err=المستخدم غير موجود');
  view(req, res, {
    title: `تعديل: ${u.name}`, active: 'users', flash: flashOf(req),
    body: A.userEdit({ u, me: req.user, roles: ROLES }),
  });
});

/** حفظ تعديلات مستخدم */
router.post('/users/:id', adminOnly, (req, res) => {
  const id = Number(req.params.id);
  const u = db.prepare('SELECT * FROM users WHERE id=?').get(id);
  if (!u) return res.redirect('/admin/users?err=المستخدم غير موجود');

  const { name, email, role, password } = req.body;
  if (!name || !email) return res.redirect(`/admin/users/${id}?err=الاسم والبريد مطلوبان`);

  // حماية: المدير لا يستطيع تنزيل دور نفسه (منعاً لفقد آخر مدير)
  let newRole = validRole(role);
  if (id === req.user.id && newRole !== 'admin') {
    const admins = db.prepare("SELECT COUNT(*) c FROM users WHERE role='admin'").get().c;
    if (admins <= 1) return res.redirect(`/admin/users/${id}?err=لا يمكن إزالة آخر مدير في الموقع`);
  }

  try {
    db.prepare('UPDATE users SET name=?, email=?, role=? WHERE id=?')
      .run(name.trim(), email.trim().toLowerCase(), newRole, id);
    // إعادة تعيين كلمة المرور إن أُدخلت واحدة جديدة
    if (password && password.length >= 8) {
      db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(bcrypt.hashSync(password, 10), id);
    }
    // تحديث بيانات الجلسة إن عدّل المدير نفسه
    if (id === req.user.id) {
      req.session.user = { id, name: name.trim(), email: email.trim().toLowerCase(), role: newRole };
    }
    res.redirect('/admin/users?ok=تم حفظ بيانات المستخدم');
  } catch {
    res.redirect(`/admin/users/${id}?err=البريد الإلكتروني مستخدم بالفعل`);
  }
});

router.post('/users/:id/delete', adminOnly, (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user.id) return res.redirect('/admin/users?err=لا يمكنك حذف حسابك');
  const target = db.prepare('SELECT role FROM users WHERE id=?').get(id);
  if (target && target.role === 'admin') {
    const admins = db.prepare("SELECT COUNT(*) c FROM users WHERE role='admin'").get().c;
    if (admins <= 1) return res.redirect('/admin/users?err=لا يمكن حذف آخر مدير في الموقع');
  }
  // مقالات المستخدم المحذوف تبقى وتُنسب للموقع
  db.prepare('UPDATE posts SET author_id=NULL WHERE author_id=?').run(id);
  db.prepare('DELETE FROM users WHERE id=?').run(id);
  res.redirect('/admin/users?ok=تم حذف المستخدم');
});

/** تغيير كلمة مرور الحساب الحالي */
router.post('/password', (req, res) => {
  const u = db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id);
  if (!bcrypt.compareSync(String(req.body.current || ''), u.password_hash))
    return res.redirect('/admin/users?err=كلمة المرور الحالية غير صحيحة');
  if (String(req.body.next || '').length < 8)
    return res.redirect('/admin/users?err=كلمة المرور الجديدة قصيرة جداً');
  db.prepare('UPDATE users SET password_hash=? WHERE id=?')
    .run(bcrypt.hashSync(req.body.next, 10), u.id);
  res.redirect('/admin/users?ok=تم تحديث كلمة المرور');
});

module.exports = router;
