/**
 * =============================================================
 *  install.js — معالج التثبيت التلقائي
 * =============================================================
 *  يعمل مرة واحدة فقط عند أول تشغيل:
 *   1) يفحص متطلبات الخادم
 *   2) يستقبل بيانات الموقع وحساب المدير من نموذج ويب
 *   3) ينشئ قاعدة البيانات والجداول والمحتوى المبدئي
 *   4) يولّد ملف الإعدادات ومفتاح الجلسة السري
 *   5) يقفل نفسه نهائياً
 *
 *  بعد التثبيت يُنشأ ملف data/.installed فيتوقف المعالج
 *  عن العمل تلقائياً ويصبح الوصول إليه ممنوعاً.
 * =============================================================
 */
const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const router = express.Router();
const ROOT = path.join(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const LOCK = path.join(DATA_DIR, '.installed');
const ENV_FILE = path.join(ROOT, '.env');

/** هل تم التثبيت من قبل؟ */
const isInstalled = () => fs.existsSync(LOCK);

/** تهريب النصوص */
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* -------------------------------------------------------------
 *  فحص متطلبات الخادم
 * ------------------------------------------------------------- */
function checkRequirements() {
  const checks = [];
  const add = (name, ok, detail, fatal = true) =>
    checks.push({ name, ok, detail, fatal });

  // إصدار Node.js
  const major = parseInt(process.versions.node.split('.')[0], 10);
  add('إصدار Node.js', major >= 18, `الحالي: ${process.versions.node} (المطلوب 18 فأحدث)`);

  // صلاحية الكتابة في مجلد البيانات
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    const t = path.join(DATA_DIR, '.wtest');
    fs.writeFileSync(t, 'ok'); fs.unlinkSync(t);
    add('صلاحية الكتابة في مجلد data/', true, 'يمكن إنشاء قاعدة البيانات');
  } catch (e) {
    add('صلاحية الكتابة في مجلد data/', false, 'اضبط صلاحية المجلد على 755 أو 775');
  }

  // صلاحية الكتابة في مجلد الرفع
  try {
    const up = path.join(ROOT, 'public', 'uploads');
    if (!fs.existsSync(up)) fs.mkdirSync(up, { recursive: true });
    const t = path.join(up, '.wtest');
    fs.writeFileSync(t, 'ok'); fs.unlinkSync(t);
    add('صلاحية الكتابة في public/uploads/', true, 'يمكن رفع الصور');
  } catch {
    add('صلاحية الكتابة في public/uploads/', false, 'اضبط صلاحية المجلد على 755');
  }

  // محرك قاعدة البيانات
  try {
    require('better-sqlite3');
    add('محرك قاعدة البيانات (SQLite)', true, 'better-sqlite3 مثبّت ويعمل');
  } catch {
    add('محرك قاعدة البيانات (SQLite)', false,
      'شغّل الأمر: npm install --build-from-source better-sqlite3');
  }

  // الحزم الأساسية
  const mods = ['express', 'express-session', 'bcryptjs', 'multer', 'compression'];
  const missing = mods.filter((m) => { try { require.resolve(m); return false; } catch { return true; } });
  add('الحزم المطلوبة', missing.length === 0,
    missing.length ? 'ناقص: ' + missing.join('، ') : 'كل الحزم مثبّتة');

  // إمكانية الكتابة في الجذر (لملف .env)
  try {
    const t = path.join(ROOT, '.wtest');
    fs.writeFileSync(t, 'ok'); fs.unlinkSync(t);
    add('صلاحية الكتابة في المجلد الرئيسي', true, 'يمكن إنشاء ملف الإعدادات .env');
  } catch {
    add('صلاحية الكتابة في المجلد الرئيسي', false,
      'سنعرض لك محتوى ملف .env لتنشئه يدوياً', false);
  }

  return checks;
}

/* -------------------------------------------------------------
 *  قالب صفحة المعالج
 * ------------------------------------------------------------- */
function page(title, body, step = 1) {
  const stepName = ['فحص المتطلبات', 'بيانات الموقع', 'اكتمل التثبيت'];
  return `<!DOCTYPE html><html lang="ar" dir="rtl"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>${esc(title)} — تثبيت كريستوب</title>
<style>
*,*::before,*::after{box-sizing:border-box}
body{margin:0;font-family:'Segoe UI',Tahoma,sans-serif;color:#0e2836;line-height:1.85;
  background:linear-gradient(135deg,#0a3547,#0d5b7d 55%,#12564f);min-height:100vh;padding:26px 14px}
.wrap{max-width:720px;margin:auto}
.card{background:#fff;border-radius:18px;padding:32px;box-shadow:0 24px 70px rgba(0,0,0,.32)}
.logo{text-align:center;margin-bottom:8px}
h1{text-align:center;font-size:1.5rem;margin:0 0 4px}
.sub{text-align:center;color:#5d7a8c;font-size:.92rem;margin:0 0 26px}
.steps{display:flex;gap:8px;margin-bottom:26px}
.st{flex:1;text-align:center;font-size:.78rem;font-weight:700;color:#9ab0be;
  padding-top:10px;border-top:3px solid #e3ebf1}
.st.on{color:#0d5b7d;border-top-color:#22b8a6}
.st.done{color:#17a294;border-top-color:#17a294}
table{width:100%;border-collapse:collapse;margin-bottom:20px}
td{padding:11px 8px;border-bottom:1px solid #eef3f7;font-size:.92rem;vertical-align:top}
td.i{width:34px;font-size:1.05rem;text-align:center}
.ok{color:#17a294}.bad{color:#d04545}.warn{color:#d9832c}
.d{display:block;color:#7a94a4;font-size:.82rem}
label{display:block;font-weight:700;font-size:.88rem;margin:14px 0 5px}
.hint{font-weight:400;color:#7a94a4;font-size:.8rem;display:block;margin-bottom:5px}
input,select{width:100%;padding:11px 13px;border:1.5px solid #dde7ee;border-radius:10px;
  font-family:inherit;font-size:.95rem;background:#fdfefe}
input:focus,select:focus{outline:none;border-color:#2f9fc9;box-shadow:0 0 0 3px rgba(47,159,201,.14)}
.row{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.btn{display:block;width:100%;margin-top:24px;padding:14px;border:0;border-radius:11px;
  background:linear-gradient(135deg,#2f9fc9,#0d5b7d);color:#fff;font-family:inherit;
  font-size:1rem;font-weight:800;cursor:pointer;transition:.2s;text-align:center;text-decoration:none}
.btn:hover{background:linear-gradient(135deg,#0d5b7d,#0a3547)}
.btn.g{background:linear-gradient(135deg,#2fd0bd,#17a294)}
.alert{padding:13px 16px;border-radius:10px;margin-bottom:18px;font-size:.92rem;font-weight:600}
.alert.e{background:#fdecec;color:#a52a2a;border:1px solid #f4c9c9}
.alert.s{background:#e7f7ef;color:#0f6f64;border:1px solid #b9e7cf}
.alert.w{background:#fff6e9;color:#8a5a18;border:1px solid #f2dfc0}
.fin{text-align:center}
.fin .big{font-size:3rem;margin-bottom:6px}
.box{background:#f5f9fc;border:1px solid #dfeaf1;border-radius:11px;padding:16px;
  margin:16px 0;font-size:.9rem}
.box b{color:#0d5b7d}
code{background:#0e2836;color:#8ad6ef;padding:2px 7px;border-radius:5px;
  font-size:.85rem;direction:ltr;display:inline-block}
pre{background:#0e2836;color:#a8e2f5;padding:14px;border-radius:10px;overflow-x:auto;
  font-size:.82rem;direction:ltr;text-align:left}
h3{font-size:1rem;margin:20px 0 8px}
</style></head><body><div class="wrap"><div class="card">
<div class="logo">
  <svg viewBox="0 0 40 40" width="54" height="54">
    <rect width="40" height="40" rx="10" fill="#0d5b7d"/>
    <rect x="9" y="7" width="7.5" height="26" rx="2.4" fill="#8ad6ef"/>
    <rect x="18" y="7" width="7.5" height="14" rx="2.4" fill="#46d6c5" opacity=".92" transform="rotate(32 21.7 14)"/>
    <rect x="18" y="19" width="7.5" height="14" rx="2.4" fill="#f7bd7c" transform="rotate(-32 21.7 26)"/>
  </svg>
</div>
<h1>${esc(title)}</h1>
<p class="sub">معالج تثبيت موقع كريستوب</p>
<div class="steps">
  ${stepName.map((n, i) => `<div class="st ${step === i + 1 ? 'on' : (step > i + 1 ? 'done' : '')}">
    ${step > i + 1 ? '✓ ' : ''}${n}</div>`).join('')}
</div>
${body}
</div></div></body></html>`;
}

/* -------------------------------------------------------------
 *  الخطوة 1 — فحص المتطلبات
 * ------------------------------------------------------------- */
router.get('/', (req, res) => {
  if (isInstalled()) return res.send(page('الموقع مثبّت بالفعل', `
    <div class="alert w">هذا الموقع مثبّت مسبقاً. لإعادة التثبيت احذف الملف
      <code>data/.installed</code> ثم أعد تحميل الصفحة.</div>
    <a class="btn" href="/">الذهاب إلى الموقع</a>`, 3));

  const checks = checkRequirements();
  const fatalFail = checks.some((c) => !c.ok && c.fatal);

  res.send(page('فحص متطلبات الخادم', `
    ${fatalFail
      ? '<div class="alert e">بعض المتطلبات الأساسية غير متوفرة. عالجها ثم أعد تحميل الصفحة.</div>'
      : '<div class="alert s">✓ الخادم جاهز تماماً للتثبيت.</div>'}
    <table>${checks.map((c) => `<tr>
      <td class="i ${c.ok ? 'ok' : (c.fatal ? 'bad' : 'warn')}">${c.ok ? '✓' : (c.fatal ? '✕' : '!')}</td>
      <td><b>${esc(c.name)}</b><span class="d">${esc(c.detail)}</span></td>
    </tr>`).join('')}</table>
    ${fatalFail
      ? '<a class="btn" href="/install">إعادة الفحص</a>'
      : '<a class="btn" href="/install/setup">التالي — بيانات الموقع ←</a>'}
  `, 1));
});

/* -------------------------------------------------------------
 *  الخطوة 2 — نموذج البيانات
 * ------------------------------------------------------------- */
router.get('/setup', (req, res) => {
  if (isInstalled()) return res.redirect('/install');
  const err = req.query.err;
  const guessUrl = 'https://' + (req.get('host') || 'example.com');

  res.send(page('بيانات الموقع', `
    ${err ? `<div class="alert e">${esc(err)}</div>` : ''}
    <form method="post" action="/install/setup">

      <h3>معلومات الموقع</h3>
      <label>اسم الموقع
        <span class="hint">يظهر في الهيدر ونتائج البحث</span>
        <input name="site_name" value="كريستوب | kristob" required></label>
      <label>الشعار النصي
        <input name="site_tagline" value="نبني بالضوء — نحافظ على الخصوصية"></label>
      <label>رابط الموقع الكامل
        <span class="hint">مهم جداً لخريطة الموقع وروابط جوجل</span>
        <input name="site_url" value="${esc(guessUrl)}" dir="ltr" required></label>

      <h3>بيانات التواصل</h3>
      <div class="row">
        <label>رقم الهاتف<input name="phone" value="01288067978" dir="ltr" required></label>
        <label>واتساب (بصيغة دولية)
          <input name="whatsapp" value="201288067978" dir="ltr" required></label>
      </div>
      <label>العنوان
        <input name="address" value="البحيرة – إدكو – شارع المستشفى – بجوار مصنع السيد نمير"></label>
      <label>مواعيد العمل<input name="working_hours" value="السبت - الخميس: 9 ص إلى 7 م"></label>

      <h3>حساب المدير</h3>
      <div class="row">
        <label>الاسم<input name="admin_name" value="مدير الموقع" required></label>
        <label>البريد الإلكتروني
          <input name="admin_email" type="email" dir="ltr" placeholder="you@example.com" required></label>
      </div>
      <div class="row">
        <label>كلمة المرور
          <span class="hint">8 أحرف على الأقل</span>
          <input name="admin_pass" type="password" minlength="8" dir="ltr" required></label>
        <label>تأكيد كلمة المرور
          <input name="admin_pass2" type="password" minlength="8" dir="ltr" required></label>
      </div>

      <h3>المحتوى المبدئي</h3>
      <label>هل تريد تعبئة الموقع بمحتوى جاهز؟
        <span class="hint">5 خدمات و4 مشاريع و5 مقالات و4 صفحات — يمكنك تعديلها أو حذفها لاحقاً</span>
        <select name="seed">
          <option value="1" selected>نعم — املأ الموقع بمحتوى جاهز (موصى به)</option>
          <option value="0">لا — ابدأ بموقع فارغ</option>
        </select></label>

      <button class="btn" type="submit">تثبيت الموقع الآن</button>
    </form>
  `, 2));
});

/* -------------------------------------------------------------
 *  تنفيذ التثبيت
 * ------------------------------------------------------------- */
router.post('/setup', (req, res) => {
  if (isInstalled()) return res.redirect('/install');
  const b = req.body;
  const fail = (m) => res.redirect('/install/setup?err=' + encodeURIComponent(m));

  if (!b.admin_email || !b.admin_pass) return fail('البريد وكلمة المرور مطلوبان.');
  if (b.admin_pass.length < 8) return fail('كلمة المرور يجب ألا تقل عن 8 أحرف.');
  if (b.admin_pass !== b.admin_pass2) return fail('كلمتا المرور غير متطابقتين.');

  try {
    /* 1) توليد ملف الإعدادات بمفتاح جلسة عشوائي قوي */
    const secret = crypto.randomBytes(32).toString('hex');
    const env =
`# ملف إعدادات موقع كريستوب — أُنشئ تلقائياً بواسطة المثبّت
# لا تشارك هذا الملف مع أحد ولا ترفعه على GitHub

NODE_ENV=production
PORT=3000

# مفتاح تشفير الجلسات — عشوائي وفريد لموقعك
SESSION_SECRET=${secret}
`;
    let envWritten = true;
    try { fs.writeFileSync(ENV_FILE, env, { mode: 0o600 }); }
    catch { envWritten = false; }

    /* 2) إنشاء قاعدة البيانات والجداول */
    process.env.SESSION_SECRET = secret;
    const { db, setSetting } = require('./db');   // يُنشئ الجداول تلقائياً عند التحميل

    /* 3) حساب المدير */
    const bcrypt = require('bcryptjs');
    db.prepare('DELETE FROM users').run();
    db.prepare('INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,?)')
      .run(String(b.admin_name || 'مدير الموقع').trim(),
           String(b.admin_email).trim().toLowerCase(),
           bcrypt.hashSync(b.admin_pass, 10), 'admin');

    /* 4) إعدادات الموقع */
    const settings = {
      site_name: b.site_name, site_tagline: b.site_tagline,
      site_url: String(b.site_url || '').replace(/\/+$/, ''),
      phone: b.phone, whatsapp: b.whatsapp, address: b.address,
      working_hours: b.working_hours,
      site_desc: 'كريستوب متخصصون في تركيب الطوب الزجاجي في مصر. حوائط فاصلة، حمامات، واجهات تجارية وأسقف مضيئة — تنفيذ احترافي بأيدي فنيين متخصصين مع ضمان مكتوب.',
      primary_color: '#0d5b7d', email: '',
      facebook: '', instagram: '', youtube: '',
      adsense_client: '', adsense_auto: '0', ad_slot_article: '', ga_id: '', gsc_verify: '',
      form_title: 'اطلب عرض سعر مجاني',
      form_intro: 'املأ البيانات التالية — كلما كانت التفاصيل أدق، كان العرض أدق.',
      form_success: 'تم استلام طلبك بنجاح. سنتواصل معك خلال ساعات العمل.',
      form_btn: 'إرسال الطلب',
      form_city: 'on', form_service: 'on', form_area: 'on', form_message: 'on',
    };
    for (const [k, v] of Object.entries(settings)) setSetting(k, v ?? '');

    /* 5) المحتوى المبدئي */
    if (b.seed === '1') {
      try { require('./seed'); } catch (e) { console.error('تعذر تحميل المحتوى المبدئي:', e.message); }
      // نعيد ضبط الإعدادات لأن ملف البذرة قد يكتب قيماً افتراضية
      for (const [k, v] of Object.entries(settings)) setSetting(k, v ?? '');
      // ونحافظ على حساب المدير الذي أنشأناه
      db.prepare("DELETE FROM users WHERE email != ?").run(String(b.admin_email).trim().toLowerCase());
    }

    /* 6) قفل المثبّت نهائياً */
    fs.writeFileSync(LOCK, new Date().toISOString());

    /* 7) صفحة النجاح */
    res.send(page('تم التثبيت بنجاح', `
      <div class="fin">
        <div class="big">🎉</div>
        <div class="alert s">تم تثبيت الموقع وإنشاء قاعدة البيانات بنجاح.</div>
      </div>

      ${!envWritten ? `<div class="alert w">
        <b>خطوة يدوية واحدة مطلوبة:</b> لم نتمكن من كتابة ملف <code>.env</code>.
        أنشئه بنفسك في المجلد الرئيسي بهذا المحتوى:
        <pre>NODE_ENV=production
PORT=3000
SESSION_SECRET=${secret}</pre>
      </div>` : ''}

      <div class="box">
        <b>بيانات الدخول إلى لوحة التحكم:</b><br>
        البريد: <code>${esc(b.admin_email)}</code><br>
        كلمة المرور: التي أدخلتها للتو
      </div>

      <div class="alert w">
        <b>مهم للأمان:</b> احذف مجلد <code>src/install.js</code> أو تأكد من بقاء الملف
        <code>data/.installed</code> — فوجوده يمنع تشغيل المثبّت مرة أخرى.
      </div>

      <a class="btn g" href="/admin">الدخول إلى لوحة التحكم</a>
      <a class="btn" href="/" style="background:#eef4f8;color:#0d5b7d;margin-top:10px">معاينة الموقع</a>
    `, 3));
  } catch (e) {
    console.error('[INSTALL ERROR]', e);
    return fail('حدث خطأ أثناء التثبيت: ' + e.message);
  }
});

module.exports = { router, isInstalled };
