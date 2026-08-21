/**
 * =============================================================
 *  db.js — طبقة قاعدة البيانات (SQLite عبر better-sqlite3)
 * =============================================================
 *  لماذا SQLite؟
 *  - ملف واحد، لا يحتاج خادم قاعدة بيانات منفصل (أرخص استضافة).
 *  - سريع جداً للقراءة (وهو 99% من عمل موقع المحتوى/السيو).
 *  - يمكن الترقية لاحقاً إلى MySQL/Postgres بتغيير هذا الملف فقط.
 * =============================================================
 */
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// مجلد تخزين البيانات (يُنشأ تلقائياً أول مرة)
const DATA_DIR = path.join(__dirname, '..', 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new Database(path.join(DATA_DIR, 'site.db'));

// WAL = أداء أفضل بكثير عند القراءة والكتابة المتزامنة
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

/* -------------------------------------------------------------
 *  إنشاء الجداول (Idempotent: آمن التشغيل في كل مرة)
 * ------------------------------------------------------------- */
db.exec(`
  /* المستخدمون: admin = صلاحية كاملة | editor = محتوى فقط */
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT    NOT NULL,
    email         TEXT    NOT NULL UNIQUE,
    password_hash TEXT    NOT NULL,
    role          TEXT    NOT NULL DEFAULT 'editor',
    created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  /* الخدمات المعروضة (تركيب طوب زجاجي، ترميم، تصميم...) */
  CREATE TABLE IF NOT EXISTS services (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT    NOT NULL,
    slug        TEXT    NOT NULL UNIQUE,
    icon        TEXT    DEFAULT 'brick',   -- اسم أيقونة SVG داخلية
    excerpt     TEXT,                      -- وصف مختصر لبطاقة الخدمة
    body        TEXT,                      -- الشرح الكامل (HTML مبسّط)
    price_from  TEXT,                      -- "يبدأ من 850 ج/م²"
    meta_desc   TEXT,                      -- وصف السيو
    sort_order  INTEGER DEFAULT 0,
    published   INTEGER DEFAULT 1,
    created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  /* معرض المشاريع المنفذة (قلب البورتفوليو) */
  CREATE TABLE IF NOT EXISTS projects (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT    NOT NULL,
    slug        TEXT    NOT NULL UNIQUE,
    category    TEXT    DEFAULT 'سكني',    -- سكني | تجاري | فنادق | ديكور
    location    TEXT,                      -- الإسكندرية - سموحة
    year        TEXT,
    cover       TEXT,                      -- مسار صورة الغلاف
    gallery     TEXT,                      -- صور إضافية مفصولة بفاصلة
    excerpt     TEXT,
    body        TEXT,
    meta_desc   TEXT,
    featured    INTEGER DEFAULT 0,         -- يظهر في الصفحة الرئيسية
    published   INTEGER DEFAULT 1,
    created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  /* المدونة: المحرك الأساسي لجلب زوار جوجل وأرباح أدسنس */
  CREATE TABLE IF NOT EXISTS posts (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT    NOT NULL,
    slug        TEXT    NOT NULL UNIQUE,
    cover       TEXT,
    excerpt     TEXT,
    body        TEXT,
    tags        TEXT,
    meta_desc   TEXT,
    author_id   INTEGER REFERENCES users(id) ON DELETE SET NULL,
    views       INTEGER DEFAULT 0,
    published   INTEGER DEFAULT 1,
    created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  /* الصفحات الثابتة: من نحن، سياسة الخصوصية، شروط الاستخدام... */
  CREATE TABLE IF NOT EXISTS pages (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT    NOT NULL,
    slug        TEXT    NOT NULL UNIQUE,
    body        TEXT,
    meta_desc   TEXT,
    in_footer   INTEGER DEFAULT 1,
    published   INTEGER DEFAULT 1,
    created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  /* طلبات العملاء القادمة من نموذج التواصل / طلب عرض سعر */
  CREATE TABLE IF NOT EXISTS leads (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT NOT NULL,
    phone      TEXT NOT NULL,
    city       TEXT,
    service    TEXT,
    area       TEXT,                       -- المساحة التقريبية بالمتر
    message    TEXT,
    status     TEXT DEFAULT 'جديد',        -- جديد | تم التواصل | مغلق
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  /* إعدادات عامة قابلة للتعديل من لوحة التحكم (key/value) */
  CREATE TABLE IF NOT EXISTS settings (
    key   TEXT PRIMARY KEY,
    value TEXT
  );

  /* فهارس لتسريع الاستعلامات الشائعة */
  CREATE INDEX IF NOT EXISTS idx_posts_pub    ON posts(published, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_projects_pub ON projects(published, created_at DESC);
`);


/* -------------------------------------------------------------
 *  ترحيل تلقائي: إضافة عمود البلوكات لأنواع المحتوى
 * -------------------------------------------------------------
 *  يُخزَّن المحتوى الجديد كـ JSON في العمود blocks.
 *  العمود القديم body يبقى كما هو للتوافق مع المحتوى السابق،
 *  فإن كان blocks فارغاً يعرض الموقع body تلقائياً.
 * ------------------------------------------------------------- */
for (const t of ['posts', 'pages', 'projects', 'services']) {
  const cols = db.prepare(`PRAGMA table_info(${t})`).all().map((c) => c.name);
  if (!cols.includes('blocks')) {
    db.exec(`ALTER TABLE ${t} ADD COLUMN blocks TEXT DEFAULT ''`);
    console.log(`✔ تمت إضافة عمود blocks إلى جدول ${t}`);
  }
}

/* -------------------------------------------------------------
 *  دوال مساعدة للإعدادات
 * ------------------------------------------------------------- */
const getSetting = (key, fallback = '') => {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value : fallback;
};

const setSetting = (key, value) => {
  db.prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
  ).run(key, String(value ?? ''));
};

/** يُرجع كل الإعدادات ككائن واحد لتمريره إلى القوالب */
const allSettings = () => {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
};

module.exports = { db, getSetting, setSetting, allSettings };
