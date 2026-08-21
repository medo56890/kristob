/**
 * =============================================================
 *  routes/site.js — كل مسارات الموقع العام (Front-end)
 * =============================================================
 */
const express = require('express');
const { db, allSettings } = require('../db');
const { layout } = require('../views/layout');
const V = require('../views/public');
const { renderBlocks, hasCalc, faqSchema } = require('../views/blocks');
const { calculator } = require('../views/calc');

/** يستبدل علامة بلوك الحاسبة بالأداة الكاملة */
const withCalcHtml = (html, s) => html.replace(/<!--CALC-->/g, () => calculator(s, true));

const router = express.Router();

/* استعلامات جاهزة (Prepared Statements) = أداء أعلى + حماية من SQL Injection */
const Q = {
  footerPages: db.prepare('SELECT title, slug FROM pages WHERE published=1 AND in_footer=1 ORDER BY id'),
  services:    db.prepare('SELECT * FROM services WHERE published=1 ORDER BY sort_order, id'),
  serviceBySlug: db.prepare('SELECT * FROM services WHERE slug=? AND published=1'),
  featured:    db.prepare('SELECT * FROM projects WHERE published=1 ORDER BY featured DESC, id DESC LIMIT 3'),
  projects:    db.prepare('SELECT * FROM projects WHERE published=1 ORDER BY id DESC'),
  projectsCat: db.prepare('SELECT * FROM projects WHERE published=1 AND category=? ORDER BY id DESC'),
  projectBySlug: db.prepare('SELECT * FROM projects WHERE slug=? AND published=1'),
  related:     db.prepare('SELECT title, slug FROM projects WHERE published=1 AND category=? AND id!=? LIMIT 5'),
  cats:        db.prepare('SELECT DISTINCT category FROM projects WHERE published=1'),
  latestPosts: db.prepare('SELECT * FROM posts WHERE published=1 ORDER BY id DESC LIMIT ?'),
  postBySlug:  db.prepare(`SELECT p.*, u.name AS author_name FROM posts p
                           LEFT JOIN users u ON u.id=p.author_id
                           WHERE p.slug=? AND p.published=1`),
  bumpViews:   db.prepare('UPDATE posts SET views = views + 1 WHERE id=?'),
  pageBySlug:  db.prepare('SELECT * FROM pages WHERE slug=? AND published=1'),
  prevPost:    db.prepare('SELECT title, slug, cover FROM posts WHERE published=1 AND id < ? ORDER BY id DESC LIMIT 1'),
  nextPost:    db.prepare('SELECT title, slug, cover FROM posts WHERE published=1 AND id > ? ORDER BY id ASC LIMIT 1'),
  relatedPosts:db.prepare('SELECT title, slug, cover, excerpt, created_at FROM posts WHERE published=1 AND id != ? ORDER BY id DESC LIMIT 3'),
  insertLead:  db.prepare(`INSERT INTO leads (name,phone,city,service,area,message)
                           VALUES (@name,@phone,@city,@service,@area,@message)`),
};


/* -------------------------------------------------------------
 *  إعدادات نموذج التواصل — يتحكم بها المالك من لوحة التحكم
 *  كل حقل: مفعّل / إجباري / معطّل
 * ------------------------------------------------------------- */
function formFields(s) {
  const st = (k, d) => s['form_' + k] || d;
  return {
    title:   s.form_title   || 'اطلب عرض سعر مجاني',
    intro:   s.form_intro   || 'املأ البيانات التالية — كلما كانت التفاصيل أدق، كان العرض أدق.',
    success: s.form_success || 'تم استلام طلبك بنجاح. سنتواصل معك خلال ساعات العمل.',
    btn:     s.form_btn     || 'إرسال الطلب',
    city:    st('city', 'on'),      // on | req | off
    service: st('service', 'on'),
    area:    st('area', 'on'),
    message: st('message', 'on'),
  };
}

/** يجهّز الوسائط المشتركة لكل صفحة (الإعدادات + صفحات الفوتر) */
function base(req) {
  return { s: allSettings(), footerPages: Q.footerPages.all() };
}

/* ---------- الصفحة الرئيسية ---------- */
router.get('/', (req, res) => {
  const b = base(req);
  res.send(layout({
    ...b, nav: 'home', path: '/', withCalc: true,
    body: V.home({
      s: b.s,
      services: Q.services.all(),
      projects: Q.featured.all(),
      posts: Q.latestPosts.all(3),
    }),
  }));
});

/* ---------- الخدمات ---------- */
router.get('/services', (req, res) => {
  const b = base(req);
  res.send(layout({
    ...b, nav: 'services', path: '/services',
    title: 'خدماتنا في الطوب الزجاجي',
    desc: 'تركيب الطوب الزجاجي للحوائط الداخلية والحمامات والواجهات التجارية والأسقف، مع خدمات الصيانة واستبدال البلوكات التالفة.',
    body: V.servicesList({ s: b.s, services: Q.services.all() }),
  }));
});

router.get('/services/:slug', (req, res, next) => {
  const sv = Q.serviceBySlug.get(req.params.slug);
  if (!sv) return next();
  const b = base(req);
  sv.html = withCalcHtml(renderBlocks(sv.blocks, sv.body), b.s);   // بلوكات أو محتوى قديم
  res.send(layout({
    ...b, nav: 'services', path: `/services/${sv.slug}`, withCalc: hasCalc(sv.blocks),
    title: sv.title, desc: sv.meta_desc || sv.excerpt,
    schema: {
      '@context': 'https://schema.org', '@type': 'Service',
      name: sv.title, description: sv.meta_desc || sv.excerpt,
      areaServed: 'EG', provider: { '@type': 'LocalBusiness', name: b.s.site_name },
    },
    body: V.serviceSingle({
      s: b.s, sv,
      others: Q.services.all().filter((x) => x.id !== sv.id).slice(0, 6),
    }),
  }));
});

/* ---------- المشاريع ---------- */
router.get('/projects', (req, res) => {
  const b = base(req);
  const cat = req.query.cat;
  const projects = cat ? Q.projectsCat.all(cat) : Q.projects.all();
  res.send(layout({
    ...b, nav: 'projects', path: '/projects',
    title: 'معرض أعمال الطوب الزجاجي',
    desc: 'معرض أعمال كريستوب: مشاريع طوب زجاجي منفذة بالكامل في مصر — حوائط فاصلة، قواطع حمامات، واجهات تجارية مضيئة، وبيوت سلالم. صور حقيقية بتفاصيل التنفيذ والمساحات.',
    body: V.projectsList({
      s: b.s, projects, active: cat,
      cats: Q.cats.all().map((r) => r.category),
    }),
  }));
});

router.get('/projects/:slug', (req, res, next) => {
  const p = Q.projectBySlug.get(req.params.slug);
  if (!p) return next();
  const b = base(req);
  p.html = withCalcHtml(renderBlocks(p.blocks, p.body), b.s);
  res.send(layout({
    ...b, nav: 'projects', path: `/projects/${p.slug}`, ogType: 'article',
    withCalc: hasCalc(p.blocks),
    title: p.title, desc: p.meta_desc || p.excerpt, image: p.cover,
    body: V.projectSingle({ s: b.s, p, related: Q.related.all(p.category, p.id) }),
  }));
});

/* ---------- المدونة ---------- */
const PER_PAGE = 9;
router.get('/blog', (req, res) => {
  const b = base(req);
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const q = (req.query.q || '').trim();

  // بحث بسيط وآمن باستخدام معاملات مرتبطة
  const where = q ? 'published=1 AND (title LIKE @q OR body LIKE @q)' : 'published=1';
  const params = q ? { q: `%${q}%` } : {};
  const total = db.prepare(`SELECT COUNT(*) c FROM posts WHERE ${where}`).get(params).c;
  const posts = db.prepare(
    `SELECT * FROM posts WHERE ${where} ORDER BY id DESC LIMIT ${PER_PAGE} OFFSET ${(page - 1) * PER_PAGE}`
  ).all(params);

  res.send(layout({
    ...b, nav: 'blog', path: '/blog',
    title: 'المدونة',
    desc: 'مدونة كريستوب: مقالات تقنية عن أسعار الطوب الزجاجي 2026، طرق التركيب الصحيحة خطوة بخطوة، أفكار الديكور الداخلي والخارجي، ومقارنات صريحة تساعدك قبل اتخاذ القرار.',
    body: V.blogList({ s: b.s, posts, page, pages: Math.ceil(total / PER_PAGE), q }),
  }));
});

router.get('/blog/:slug', (req, res, next) => {
  const p = Q.postBySlug.get(req.params.slug);
  if (!p) return next();
  Q.bumpViews.run(p.id); // عدّاد مشاهدات بسيط
  const b = base(req);
  p.html = withCalcHtml(renderBlocks(p.blocks, p.body), b.s);
  const fq = faqSchema(p.blocks);   // بيانات منظمة للأسئلة الشائعة إن وُجدت

  // زمن القراءة التقريبي: متوسط 200 كلمة عربية في الدقيقة
  const words = String(p.html).replace(/<[^>]*>/g, ' ').trim().split(/\s+/).length;
  p.readMin = Math.max(1, Math.round(words / 200));

  res.send(layout({
    ...b, nav: 'blog', path: `/blog/${p.slug}`, ogType: 'article',
    withCalc: hasCalc(p.blocks), schema2: fq, article: true,
    title: p.title, desc: p.meta_desc || p.excerpt, image: p.cover,
    schema: {
      '@context': 'https://schema.org', '@type': 'BlogPosting',
      headline: p.title, description: p.meta_desc || p.excerpt,
      image: (b.s.site_url || '') + (p.cover || ''),
      datePublished: p.created_at, dateModified: p.created_at,
      author: { '@type': 'Person', name: p.author_name || b.s.site_name },
      publisher: { '@type': 'Organization', name: b.s.site_name },
      mainEntityOfPage: `${b.s.site_url}/blog/${p.slug}`,
    },
    body: V.postSingle({
      s: b.s, p,
      latest: Q.latestPosts.all(6).filter((x) => x.id !== p.id).slice(0, 5),
      services: Q.services.all().slice(0, 6),
      prev: Q.prevPost.get(p.id),
      next: Q.nextPost.get(p.id),
      related: Q.relatedPosts.all(p.id),
      url: `${(b.s.site_url || '').replace(/\/$/, '')}/blog/${p.slug}`,
    }),
  }));
});

/* ---------- الصفحات الثابتة ---------- */
router.get('/page/:slug', (req, res, next) => {
  const p = Q.pageBySlug.get(req.params.slug);
  if (!p) return next();
  const b = base(req);
  p.html = withCalcHtml(renderBlocks(p.blocks, p.body), b.s);
  res.send(layout({
    ...b, nav: p.slug === 'about' ? 'about' : '', path: `/page/${p.slug}`,
    withCalc: hasCalc(p.blocks), schema2: faqSchema(p.blocks),
    title: p.title, desc: p.meta_desc,
    body: V.staticPage({ s: b.s, p }),
  }));
});

/* ---------- التواصل ---------- */
const renderContact = (req, res, extra = {}) => {
  const b = base(req);
  res.send(layout({
    ...b, nav: 'contact', path: '/contact',
    title: 'تواصل معنا واطلب عرض سعر',
    desc: 'تواصل مع كريستوب لتركيب الطوب الزجاجي: معاينة وعرض سعر مجاني بلا التزام. اتصل أو راسلنا واتساب على 01288067978 — نخدم البحيرة والإسكندرية والقاهرة وجميع المحافظات.',
    body: V.contact({ s: b.s, services: Q.services.all(), fields: formFields(b.s), ...extra }),
  }));
};

router.get('/contact', (req, res) => renderContact(req, res, { sent: req.query.sent === '1' }));

router.post('/contact', (req, res) => {
  const { name, phone, city, service, area, message, website } = req.body;

  // 1) فخّ البوتات: إذا امتلأ الحقل المخفي فهو سبام — نتظاهر بالنجاح
  if (website) return res.redirect('/contact?sent=1');

  // 2) التحقق من صحة المدخلات على الخادم (لا نثق أبداً بالمتصفح)
  const s = allSettings();
  const ff = formFields(s);
  const errors = [];
  if (!name || name.trim().length < 2) errors.push('يرجى إدخال الاسم بشكل صحيح.');
  if (!phone || !/^[\d\s+()-]{7,20}$/.test(phone.trim())) errors.push('يرجى إدخال رقم هاتف صحيح.');
  // التحقق من الحقول التي جعلها المالك إجبارية
  if (ff.city === 'req' && !(city || '').trim())       errors.push('حقل المدينة مطلوب.');
  if (ff.service === 'req' && !(service || '').trim()) errors.push('يرجى اختيار الخدمة.');
  if (ff.area === 'req' && !(area || '').trim())       errors.push('حقل المساحة مطلوب.');
  if (ff.message === 'req' && !(message || '').trim()) errors.push('حقل التفاصيل مطلوب.');
  if (errors.length) {
    return renderContact(req, res, { error: errors.join(' '), old: req.body });
  }

  Q.insertLead.run({
    name: name.trim().slice(0, 80),
    phone: phone.trim().slice(0, 20),
    city: (city || '').trim().slice(0, 60),
    service: (service || '').trim().slice(0, 120),
    area: (area || '').trim().slice(0, 20),
    message: (message || '').trim().slice(0, 1500),
  });
  res.redirect('/contact?sent=1#quote');
});

/* =============================================================
 *  ملفات السيو التقنية
 * ============================================================= */

/** robots.txt */
router.get('/robots.txt', (req, res) => {
  const s = allSettings();
  res.type('text/plain').send(
`User-agent: *
Allow: /
Disallow: /admin

Sitemap: ${(s.site_url || '').replace(/\/$/, '')}/sitemap.xml`
  );
});

/** sitemap.xml — يُبنى ديناميكياً من قاعدة البيانات */
router.get('/sitemap.xml', (req, res) => {
  const s = allSettings();
  const root = (s.site_url || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
  const url = (loc, pri, date) =>
    `<url><loc>${root}${loc}</loc>${date ? `<lastmod>${date.slice(0, 10)}</lastmod>` : ''}<priority>${pri}</priority></url>`;

  const parts = [
    url('/', '1.0'), url('/services', '0.9'), url('/projects', '0.9'),
    url('/blog', '0.8'), url('/contact', '0.7'), url('/calculator', '0.9'),
    ...Q.services.all().map((x) => url(`/services/${x.slug}`, '0.8', x.created_at)),
    ...Q.projects.all().map((x) => url(`/projects/${x.slug}`, '0.7', x.created_at)),
    ...db.prepare('SELECT slug,created_at FROM posts WHERE published=1').all().map((x) => url(`/blog/${x.slug}`, '0.7', x.created_at)),
    ...db.prepare('SELECT slug,created_at FROM pages WHERE published=1').all().map((x) => url(`/page/${x.slug}`, '0.4', x.created_at)),
  ];

  res.type('application/xml').send(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${parts.join('\n')}\n</urlset>`
  );
});

/** أيقونة الموقع (SVG مضمّن = طلب أقل) */
router.get('/favicon.svg', (req, res) => {
  // أيقونة حرف K الزجاجي — تعمل على الخلفيات الفاتحة والداكنة
  res.type('image/svg+xml').send(
`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">
<rect width="40" height="40" rx="9" fill="#0d5b7d"/>
<rect x="9" y="7" width="7.5" height="26" rx="2.4" fill="#8ad6ef"/>
<rect x="18" y="7" width="7.5" height="14" rx="2.4" fill="#46d6c5" opacity=".92" transform="rotate(32 21.7 14)"/>
<rect x="18" y="19" width="7.5" height="14" rx="2.4" fill="#f7bd7c" transform="rotate(-32 21.7 26)"/>
</svg>`);
});

/* ---------- صفحة حاسبة كمية الطوب ---------- */
router.get('/calculator', (req, res) => {
  const b = base(req);
  res.send(layout({
    ...b, nav: 'calc', path: '/calculator', withCalc: true,
    title: 'حاسبة كمية الطوب الزجاجي مجاناً',
    desc: 'أداة مجانية تحسب عدد الطوب الزجاجي اللازم لحائطك بدقة. أدخل العرض والارتفاع بالمتر أو السنتيمتر، أضف الأبواب والشبابيك ونسبة الفاقد، واحصل على النتيجة فوراً.',
    schema: {
      '@context': 'https://schema.org', '@type': 'HowTo',
      name: 'كيف تحسب كمية الطوب الزجاجي المطلوبة لحائطك',
      description: 'خطوات حساب عدد الطوب الزجاجي اللازم لبناء حائط بدقة.',
      step: [
        { '@type': 'HowToStep', name: 'قياس الحائط', text: 'قِس عرض وارتفاع الحائط بدقة.' },
        { '@type': 'HowToStep', name: 'اختيار مقاس الطوبة', text: 'حدد مقاس الطوبة وسماكة فاصل المونة.' },
        { '@type': 'HowToStep', name: 'خصم الفتحات', text: 'أدخل مقاسات الأبواب والشبابيك ليتم خصمها.' },
        { '@type': 'HowToStep', name: 'إضافة الفاقد', text: 'أضف نسبة فاقد من 5% إلى 15% لتعويض الكسر.' },
      ],
    },
    body: V.calculatorPage({ s: b.s, posts: Q.latestPosts.all(4), services: Q.services.all().slice(0, 6) }),
  }));
});

module.exports = router;

