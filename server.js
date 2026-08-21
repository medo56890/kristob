/**
 * =============================================================
 *  server.js — نقطة تشغيل التطبيق
 * =============================================================
 *  التشغيل:  npm start      (أو npm run dev للتطوير)
 *  المنفذ:   متغير البيئة PORT أو 3000 افتراضياً
 * =============================================================
 */
/* قراءة ملف .env يدوياً — بلا حزم إضافية */
try {
  const envPath = require('path').join(__dirname, '.env');
  if (require('fs').existsSync(envPath)) {
    require('fs').readFileSync(envPath, 'utf8').split('\n').forEach((line) => {
      const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/i);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    });
  }
} catch (e) { /* تجاهل */ }

const express = require('express');
const compression = require('compression');
const session = require('express-session');
const path = require('path');
const { router: installRouter, isInstalled } = require('./src/install');
const path_ = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

/* -------------------------------------------------------------
 *  1) الثقة بالبروكسي (ضروري خلف Nginx / Cloudflare / منصات النشر)
 * ------------------------------------------------------------- */
app.set('trust proxy', 1);
app.disable('x-powered-by'); // إخفاء معلومات التقنية المستخدمة

/* -------------------------------------------------------------
 *  2) وضع التضمين داخل إطار (iframe)
 * -------------------------------------------------------------
 *  بعض بيئات المعاينة (مثل معاينة المتصفح المدمجة) تعرض الموقع
 *  داخل <iframe> من نطاق مختلف. في هذه الحالة يجب:
 *    أ) عدم إرسال X-Frame-Options وإلا رفض المتصفح عرض الموقع.
 *    ب) جعل كوكي الجلسة SameSite=None; Secure; Partitioned
 *       وإلا رفض المتصفح حفظها فيفشل تسجيل الدخول صامتاً.
 *
 *  ALLOW_EMBED=1  → السماح بالتضمين (افتراضي خارج الإنتاج)
 *  في الإنتاج يبقى الوضع المشدّد تلقائياً ما لم تفعّله يدوياً.
 * ------------------------------------------------------------- */
const IS_PROD = process.env.NODE_ENV === 'production';
const ALLOW_EMBED = process.env.ALLOW_EMBED === '1' || !IS_PROD;

/* -------------------------------------------------------------
 *  3) ترويسات الأمان (بديل خفيف عن helmet بدون تبعيات إضافية)
 * ------------------------------------------------------------- */
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');

  // نمنع التضمين في الإنتاج فقط (حماية من Clickjacking)
  if (!ALLOW_EMBED) res.setHeader('X-Frame-Options', 'SAMEORIGIN');

  if (IS_PROD)
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
});

/* -------------------------------------------------------------
 *  3.5) ضغط الاستجابات (gzip / deflate)
 * -------------------------------------------------------------
 *  يقلّص حجم HTML و CSS و JS بنسبة تتجاوز 70% لأن النصوص
 *  العربية والـ CSS قابلة للضغط بدرجة عالية جداً.
 *  الصور مستثناة لأنها مضغوطة أصلاً.
 * ------------------------------------------------------------- */
app.use(compression({
  level: 6,               // توازن مثالي بين نسبة الضغط ووقت المعالجة
  threshold: 1024,        // لا نضغط الاستجابات الأصغر من 1 كيلوبايت
  filter: (req, res) => {
    if (req.headers['x-no-compression']) return false;
    return compression.filter(req, res);
  },
}));

/* -------------------------------------------------------------
 * 4) قراءة بيانات النماذج
 * ------------------------------------------------------------- */
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(express.json({ limit: '1mb' }));

/* -------------------------------------------------------------
 *  5) الجلسات
 * ------------------------------------------------------------- */
app.use(session({
  name: 'sid',
  secret: process.env.SESSION_SECRET || 'change-this-secret-in-production-please',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,               // لا يمكن قراءته من جافاسكريبت
    sameSite: 'lax',              // القيمة الافتراضية (تُضبط ديناميكياً أدناه)
    secure: IS_PROD,
    maxAge: 1000 * 60 * 60 * 12,  // 12 ساعة
  },
}));

/* -------------------------------------------------------------
 *  6) ضبط الكوكي حسب سياق الطلب
 * -------------------------------------------------------------
 *  إذا كان الاتصال عبر HTTPS (مباشرة أو خلف بروكسي) وكان التضمين
 *  مسموحاً، نستخدم SameSite=None حتى تُحفظ الجلسة داخل الإطار.
 *  وأضفنا Partitioned (معيار CHIPS) ليعمل حتى مع المتصفحات التي
 *  تحجب كوكيز الطرف الثالث مثل Chrome الحديث و Safari.
 *  ملاحظة: حماية CSRF لدينا تعتمد على توكن وليس على SameSite،
 *  لذلك لا يوجد أي إضعاف أمني هنا.
 * ------------------------------------------------------------- */
app.use((req, res, next) => {
  const isHttps = req.secure || req.get('x-forwarded-proto') === 'https';
  if (ALLOW_EMBED && isHttps) {
    req.session.cookie.sameSite = 'none';
    req.session.cookie.secure = true;
    req.session.cookie.partitioned = true;
  }
  next();
});

// توليد توكن CSRF لكل جلسة
app.use((req, res, next) => {
  if (!req.session.csrf)
    req.session.csrf = Math.random().toString(36).slice(2) + Date.now().toString(36);
  next();
});

/* -------------------------------------------------------------
 *  6.5) تقديم صور WebP تلقائياً
 * -------------------------------------------------------------
 *  إن طلب المتصفح صورة .jpg وكان يدعم WebP ووُجدت نسخة .webp
 *  بجوارها، نقدّمها بدلاً منها (توفير ~40% من الحجم).
 *  الروابط في قاعدة البيانات تبقى .jpg دون أي تعديل،
 *  والمتصفحات القديمة تحصل على النسخة الأصلية تلقائياً.
 * ------------------------------------------------------------- */
const fs = require('fs');
app.use((req, res, next) => {
  if (!/\.(jpe?g|png)$/i.test(req.path)) return next();
  if (!/image\/webp/.test(req.headers.accept || '')) return next();

  const webpPath = req.path.replace(/\.(jpe?g|png)$/i, '.webp');
  const abs = path.join(__dirname, 'public', webpPath);
  fs.access(abs, fs.constants.R_OK, (err) => {
    if (err) return next();                 // لا توجد نسخة webp
    req.url = webpPath;                     // نعيد التوجيه داخلياً
    res.setHeader('Vary', 'Accept');        // مهم للتخزين المؤقت الوسيط
    next();
  });
});

/* -------------------------------------------------------------
 *  7) الملفات الثابتة (مع تخزين مؤقت طويل للأداء)
 * ------------------------------------------------------------- */
app.use(express.static(path.join(__dirname, 'public'), {
  maxAge: process.env.NODE_ENV === 'production' ? '30d' : 0,
  etag: true,
}));

/* -------------------------------------------------------------
 *  8) المسارات
 * ------------------------------------------------------------- */
/* -------------------------------------------------------------
 *  معالج التثبيت
 * -------------------------------------------------------------
 *  قبل اكتمال التثبيت: كل الطلبات تُحوَّل إلى /install
 *  بعد اكتماله: المسار يُغلق تماماً
 * ------------------------------------------------------------- */
app.use('/install', installRouter);

app.use((req, res, next) => {
  if (isInstalled()) return next();
  if (req.path.startsWith('/install') || req.path.startsWith('/css/') ||
      req.path.startsWith('/js/') || req.path.startsWith('/uploads/')) return next();
  res.redirect('/install');
});

/* تُحمَّل بعد التأكد من وجود قاعدة البيانات */
const siteRoutes = require('./src/routes/site');
const adminRoutes = require('./src/routes/admin');
app.use('/admin', adminRoutes);
app.use('/', siteRoutes);

/* -------------------------------------------------------------
 *  9) صفحة 404
 * ------------------------------------------------------------- */
app.use((req, res) => {
  const { allSettings, db } = require('./src/db');
  const { layout } = require('./src/views/layout');
  const V = require('./src/views/public');
  res.status(404).send(layout({
    s: allSettings(),
    footerPages: db.prepare('SELECT title,slug FROM pages WHERE published=1 AND in_footer=1').all(),
    title: 'الصفحة غير موجودة', path: req.path,
    body: V.notFound(),
  }));
});

/* -------------------------------------------------------------
 *  10) معالج الأخطاء العام (لا يكشف تفاصيل داخلية للزائر)
 * ------------------------------------------------------------- */
app.use((err, req, res, next) => {
  console.error('[ERROR]', err.message);
  res.status(500).send('حدث خطأ في الخادم. يرجى المحاولة لاحقاً.');
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n  ✔ الموقع يعمل على:      http://localhost:${PORT}`);
  console.log(`  ✔ لوحة التحكم على:     http://localhost:${PORT}/admin\n`);
});
