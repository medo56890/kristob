/**
 * =============================================================
 *  layout.js — القالب الأساسي المشترك لكل صفحات الموقع العامة
 * =============================================================
 *  يتولى:
 *   - وسوم <head> الكاملة للسيو (title, description, canonical)
 *   - Open Graph + Twitter Cards لمشاركات السوشيال ميديا
 *   - JSON-LD (Schema.org) لفهم جوجل لطبيعة النشاط
 *   - حقن أكواد أدسنس / أناليتكس من الإعدادات
 *   - الهيدر والفوتر وزر واتساب العائم
 * =============================================================
 */

/** حماية أساسية ضد XSS عند طباعة أي نص داخل HTML */
const esc = (s = '') =>
  String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** أيقونات SVG مضمّنة (بدون مكتبات خارجية = أداء أعلى) */
const icons = {
  wall:     '<path d="M3 5h18v4H3zM3 11h8v4H3zM13 11h8v4h-8zM3 17h18v2H3z"/>',
  drop:     '<path d="M12 2s6 7 6 11a6 6 0 1 1-12 0c0-4 6-11 6-11z"/>',
  building: '<path d="M4 21V4a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v17M15 21V9h4a1 1 0 0 1 1 1v11M7 7h3M7 11h3M7 15h3"/>',
  sun:      '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/>',
  tools:    '<path d="M14 6l4-4 4 4-4 4M3 21l6-6M9 9l6 6"/>',
  truck:    '<path d="M1 6h13v10H1zM14 9h4l3 3v4h-7z"/><circle cx="5" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
  brick:    '<path d="M3 6h18v5H3zM3 13h18v5H3z"/>',
};
const icon = (name, size = 28) =>
  `<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"
        aria-hidden="true">${icons[name] || icons.brick}</svg>`;


/** أيقونات روابط القائمة (SVG مضمّنة — بلا مكتبات خارجية) */
const navIcons = {
  home:     '<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V21h13V9.5"/><path d="M9.5 21v-6h5v6"/>',
  services: '<path d="M3 6h18v5H3zM3 13h18v5H3z"/>',
  projects: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 15l5-5 4 4 3-3 6 6"/><circle cx="8.5" cy="8.5" r="1.4"/>',
  calc:     '<rect x="4" y="2.5" width="16" height="19" rx="2.5"/><path d="M8 7h8"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h3"/>',
  blog:     '<path d="M4 3h11l5 5v13H4z"/><path d="M14.5 3v5.5H20"/><path d="M8 13h8M8 17h5"/>',
  about:    '<circle cx="12" cy="12" r="9"/><path d="M12 16v-5M12 8h.01"/>',
  contact:  '<path d="M4.5 5h15v14h-15z"/><path d="M4.5 7.5 12 13l7.5-5.5"/>',
};
const navIcon = (n) =>
  `<svg class="nv-ico" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor"
     stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${navIcons[n] || navIcons.home}</svg>`;

/** أيقونات التواصل الاجتماعي */
const socialSvg = {
  whatsapp: '<path d="M17.5 14.4c-.3-.1-1.8-.9-2-1s-.5-.1-.7.1-.8 1-1 1.2-.4.2-.7.1a8 8 0 0 1-4-3.5c-.3-.5.3-.5.8-1.5.1-.2 0-.4 0-.5S9.3 7.5 9 6.9s-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-1.2 1.3-1 2.9 0 4.4a12 12 0 0 0 5.1 4.6c2.2.9 2.9.8 3.5.7.6-.1 1.8-.7 2-1.5.3-.7.3-1.3.2-1.4s-.2-.2-.5-.3z"/><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3.1.8.8-3-.2-.3A8.2 8.2 0 1 1 12 20.2z"/>',
  facebook: '<path d="M14 9h3V6h-3c-2 0-3.4 1.5-3.4 3.5V12H8v3h2.6v7h3.1v-7H17l.5-3h-3.8V9.7c0-.4.3-.7.8-.7z"/>',
  instagram:'<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="17.2" cy="6.8" r="1.3"/>',
  youtube:  '<path d="M22 12s0-3.2-.4-4.7a2.5 2.5 0 0 0-1.8-1.8C18.3 5 12 5 12 5s-6.3 0-7.8.5a2.5 2.5 0 0 0-1.8 1.8C2 8.8 2 12 2 12s0 3.2.4 4.7c.2.9.9 1.6 1.8 1.8C5.7 19 12 19 12 19s6.3 0 7.8-.5a2.5 2.5 0 0 0 1.8-1.8C22 15.2 22 12 22 12z" fill="currentColor" stroke="none"/><path d="M10 15V9l5 3z" fill="#fff" stroke="none"/>',
  phone:    '<path d="M6.6 3h3l1.5 4-2 1.4a12 12 0 0 0 5.5 5.5l1.4-2 4 1.5v3a2 2 0 0 1-2.2 2A17 17 0 0 1 4.6 5.2 2 2 0 0 1 6.6 3z"/>',
};
const socialIcon = (n) =>
  `<svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${socialSvg[n]}</svg>`;

/**
 * يبني صفحة HTML كاملة.
 * @param {object} o - خيارات الصفحة
 * @param {object} o.s - كائن الإعدادات القادم من قاعدة البيانات
 */
function layout(o) {
  const s = o.s || {};
  const siteName = s.site_name || 'الموقع';
  const title    = o.title ? `${o.title} | ${siteName}` : `${siteName} — ${s.site_tagline || ''}`;
  const desc     = o.desc || s.site_desc || '';
  const url      = (s.site_url || '').replace(/\/$/, '') + (o.path || '/');
  const ogImage  = (s.site_url || '').replace(/\/$/, '') + (o.image || '/uploads/hero-glass-wall.jpg');
  const nav      = o.nav || '';

  /* ----- بيانات منظمة: نشاط تجاري محلي (مهم جداً لسيو الخدمات) ----- */
  const orgSchema = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: siteName,
    description: s.site_desc,
    image: ogImage,
    url: s.site_url,
    telephone: s.phone,
    address: { '@type': 'PostalAddress', addressLocality: s.address, addressCountry: 'EG' },
    openingHours: s.working_hours,
    priceRange: '$$',
  };

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="${esc(s.primary_color || '#0f4c81')}">

<!-- ============ وسوم السيو الأساسية ============ -->
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(url)}">
<meta name="robots" content="index, follow, max-image-preview:large">
${s.gsc_verify ? `<meta name="google-site-verification" content="${esc(s.gsc_verify)}">` : ''}

<!-- ============ Open Graph / Twitter ============ -->
<meta property="og:type" content="${o.ogType || 'website'}">
<meta property="og:site_name" content="${esc(siteName)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(ogImage)}">
<meta property="og:locale" content="ar_EG">
<meta name="twitter:card" content="summary_large_image">

<!-- ============ الخطوط (مع تحميل غير حاجب) ============ -->
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<!-- تحميل الخط بأسلوب غير حاجب: الصفحة تظهر فوراً بخط النظام ثم يُستبدل -->
<link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap"
      media="print" onload="this.media='all'">
<noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap"></noscript>
<link rel="stylesheet" href="/css/site.css">
${o.nav === 'home' ? '<link rel="preload" as="image" href="/uploads/hero-glass-wall.jpg" fetchpriority="high">' : ''}
<link rel="icon" href="/favicon.svg" type="image/svg+xml">

<!-- تطبيق الوضع المحفوظ قبل رسم الصفحة لمنع وميض اللون (FOUC) -->
<script>
(function(){try{
  var t=localStorage.getItem('theme');
  if(!t) t = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', t);
}catch(e){}})();
</script>

<!-- ============ البيانات المنظمة ============ -->
<script type="application/ld+json">${JSON.stringify(orgSchema)}</script>
${o.schema ? `<script type="application/ld+json">${JSON.stringify(o.schema)}</script>` : ''}
${o.schema2 ? `<script type="application/ld+json">${JSON.stringify(o.schema2)}</script>` : ''}

<!-- ============ Google AdSense ============ -->
${s.adsense_client && s.adsense_auto === '1'
  ? `<script async crossorigin="anonymous"
      src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(s.adsense_client)}"></script>`
  : '<!-- أدسنس غير مفعّل: فعّله من لوحة التحكم > الإعدادات -->'}

<!-- ============ Google Analytics ============ -->
${s.ga_id ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${esc(s.ga_id)}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}
gtag('js',new Date());gtag('config','${esc(s.ga_id)}');</script>` : ''}
</head>
<body class="${o.nav === 'home' ? '' : 'no-hero'}">

<!-- تخطي إلى المحتوى: مهم لإمكانية الوصول (Accessibility) -->
<a href="#main" class="skip-link">تخطي إلى المحتوى الرئيسي</a>

<!-- ================= الشريط العلوي ================= -->
<div class="topbar">
  <div class="container topbar-in">
    <span>${icon('sun',15)} ${esc(s.working_hours || '')}</span>
    <span class="tb-contact">
      <a href="tel:${esc(s.phone)}" dir="ltr">${esc(s.phone)}</a>
      <a href="https://wa.me/${esc(s.whatsapp)}" target="_blank" rel="noopener">واتساب</a>
    </span>
  </div>
</div>

<!-- ================= الهيدر ================= -->
<header class="header" id="header">
  <div class="container header-in">
    <a href="/" class="logo" aria-label="${esc(siteName)}">
      <span class="logo-mark" aria-hidden="true">
        <!-- نسخة الوضع الفاتح: ألوان أعمق لتباين أعلى على الخلفية البيضاء -->
        <svg class="lg-light" viewBox="0 0 40 40" width="40" height="40">
          <defs>
            <linearGradient id="kL1" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="#8ad6ef"/><stop offset="1" stop-color="#2f9fc9"/></linearGradient>
            <linearGradient id="kL2" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stop-color="#46d6c5"/><stop offset="1" stop-color="#13998c"/></linearGradient>
            <linearGradient id="kL3" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stop-color="#f7bd7c"/><stop offset="1" stop-color="#e8913a"/></linearGradient>
          </defs>
          <rect x="7" y="5" width="8" height="30" rx="2.6" fill="url(#kL1)"/>
          <rect x="17" y="5" width="8" height="16" rx="2.6" fill="url(#kL2)" opacity=".9"
                transform="rotate(32 21 13)"/>
          <rect x="17" y="19" width="8" height="16" rx="2.6" fill="url(#kL3)" opacity=".95"
                transform="rotate(-32 21 27)"/>
          <rect x="8.6" y="7" width="3.4" height="10" rx="1.7" fill="#fff" opacity=".5"/>
        </svg>
        <!-- نسخة الوضع الداكن: ألوان أفتح وأكثر إشراقاً لتتوهج على الخلفية الداكنة -->
        <svg class="lg-dark" viewBox="0 0 40 40" width="40" height="40">
          <defs>
            <linearGradient id="kD1" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stop-color="#b3e8f8"/><stop offset="1" stop-color="#5bb8e0"/></linearGradient>
            <linearGradient id="kD2" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stop-color="#79ecdd"/><stop offset="1" stop-color="#2fd0bd"/></linearGradient>
            <linearGradient id="kD3" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stop-color="#ffd6a5"/><stop offset="1" stop-color="#f7bd7c"/></linearGradient>
          </defs>
          <rect x="7" y="5" width="8" height="30" rx="2.6" fill="url(#kD1)"/>
          <rect x="17" y="5" width="8" height="16" rx="2.6" fill="url(#kD2)" opacity=".92"
                transform="rotate(32 21 13)"/>
          <rect x="17" y="19" width="8" height="16" rx="2.6" fill="url(#kD3)"
                transform="rotate(-32 21 27)"/>
          <rect x="8.6" y="7" width="3.4" height="10" rx="1.7" fill="#fff" opacity=".55"/>
        </svg>
      </span>
      <span class="logo-txt">
        <strong>${esc(siteName)}</strong>
        <small>${esc(s.site_tagline || '')}</small>
      </span>
    </a>

    <button class="burger" id="burger" aria-label="القائمة" aria-expanded="false" aria-controls="nav">
      <span></span><span></span><span></span>
    </button>

    <nav class="nav" id="nav" aria-label="القائمة الرئيسية">

      <!-- رأس القائمة: اللوجو + زر الإغلاق (يظهر على الموبايل فقط) -->
      <div class="nav-top">
        <span class="nav-brand">${esc(siteName)}</span>
        <button type="button" class="nav-close" id="navClose" aria-label="إغلاق القائمة">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
               stroke-width="2.3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </div>

      <a href="/"           class="${nav === 'home'     ? 'active' : ''}">${navIcon('home')}<span>الرئيسية</span></a>
      <a href="/services"   class="${nav === 'services' ? 'active' : ''}">${navIcon('services')}<span>خدماتنا</span></a>
      <a href="/projects"   class="${nav === 'projects' ? 'active' : ''}">${navIcon('projects')}<span>أعمالنا</span></a>
      <a href="/calculator" class="${nav === 'calc'     ? 'active' : ''}">${navIcon('calc')}<span>حاسبة الكمية</span></a>
      <a href="/blog"       class="${nav === 'blog'     ? 'active' : ''}">${navIcon('blog')}<span>المدونة</span></a>
      <a href="/page/about" class="${nav === 'about'    ? 'active' : ''}">${navIcon('about')}<span>من نحن</span></a>
      <a href="/contact"    class="${nav === 'contact'  ? 'active' : ''}">${navIcon('contact')}<span>تواصل معنا</span></a>
      <a href="/contact#quote" class="btn btn-primary nav-cta">اطلب عرض سعر</a>

      <!-- تذييل القائمة: أيقونات التواصل (تظهر على الموبايل فقط) -->
      <div class="nav-social">
        <span class="nav-social-t">تابعنا وتواصل معنا</span>
        <div class="nav-social-row">
          <a href="https://wa.me/${esc(s.whatsapp)}" target="_blank" rel="noopener"
             class="soc soc-wa" aria-label="واتساب" title="واتساب">${socialIcon('whatsapp')}</a>
          <a href="tel:${esc(s.phone)}" class="soc soc-tel" aria-label="اتصل بنا" title="اتصل بنا">${socialIcon('phone')}</a>
          ${s.facebook  ? `<a href="${esc(s.facebook)}"  target="_blank" rel="noopener nofollow" class="soc soc-fb" aria-label="فيسبوك" title="فيسبوك">${socialIcon('facebook')}</a>` : ''}
          ${s.instagram ? `<a href="${esc(s.instagram)}" target="_blank" rel="noopener nofollow" class="soc soc-ig" aria-label="إنستجرام" title="إنستجرام">${socialIcon('instagram')}</a>` : ''}
          ${s.youtube   ? `<a href="${esc(s.youtube)}"   target="_blank" rel="noopener nofollow" class="soc soc-yt" aria-label="يوتيوب" title="يوتيوب">${socialIcon('youtube')}</a>` : ''}
        </div>
      </div>

      <!-- روابط الصفحات الثابتة (أسفل أيقونات التواصل) -->
      <div class="nav-pages">
        <span class="nav-pages-t">معلومات هامة</span>
        <div class="nav-pages-list">
          ${(o.footerPages || []).map((pg) =>
            `<a href="/page/${esc(pg.slug)}">${esc(pg.title)}</a>`).join('')}
        </div>
      </div>
    </nav>

    <!-- زر تبديل الوضع الفاتح/الداكن -->
    <button class="theme-btn" id="themeBtn" type="button"
            aria-label="تبديل الوضع الليلي" title="تبديل الوضع الليلي">
      <svg class="i-sun" viewBox="0 0 24 24" width="19" height="19" fill="none"
           stroke="currentColor" stroke-width="2" stroke-linecap="round">
        <circle cx="12" cy="12" r="4.2"/>
        <path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/>
      </svg>
      <svg class="i-moon" viewBox="0 0 24 24" width="19" height="19" fill="none"
           stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M20.5 14.3A8.5 8.5 0 1 1 9.7 3.5a6.8 6.8 0 0 0 10.8 10.8z"/>
      </svg>
    </button>
  </div>
</header>

<main id="main">
${o.body}
</main>

<!-- ================= الفوتر ================= -->
<footer class="footer">
  <div class="container footer-grid">

    <div class="f-col f-about">
      <div class="f-logo">${esc(siteName)}</div>
      <p>${esc(s.site_desc || '')}</p>
      <div class="f-social">
        <a href="https://wa.me/${esc(s.whatsapp)}" target="_blank" rel="noopener" aria-label="واتساب" title="واتساب">${socialIcon('whatsapp')}</a>
        <a href="tel:${esc(s.phone)}" aria-label="اتصل بنا" title="اتصل بنا">${socialIcon('phone')}</a>
        ${s.facebook  ? `<a href="${esc(s.facebook)}"  target="_blank" rel="noopener nofollow" aria-label="فيسبوك" title="فيسبوك">${socialIcon('facebook')}</a>` : ''}
        ${s.instagram ? `<a href="${esc(s.instagram)}" target="_blank" rel="noopener nofollow" aria-label="إنستجرام" title="إنستجرام">${socialIcon('instagram')}</a>` : ''}
        ${s.youtube   ? `<a href="${esc(s.youtube)}"   target="_blank" rel="noopener nofollow" aria-label="يوتيوب" title="يوتيوب">${socialIcon('youtube')}</a>` : ''}
      </div>
    </div>

    <div class="f-col">
      <h4>روابط سريعة</h4>
      <ul>
        <li><a href="/">الرئيسية</a></li>
        <li><a href="/services">الخدمات</a></li>
        <li><a href="/projects">معرض الأعمال</a></li>
        <li><a href="/calculator">حاسبة كمية الطوب</a></li>
        <li><a href="/blog">المدونة</a></li>
        <li><a href="/contact">طلب عرض سعر</a></li>
      </ul>
    </div>

    <div class="f-col">
      <h4>معلومات هامة</h4>
      <ul>${(o.footerPages || [])
        .map((p) => `<li><a href="/page/${esc(p.slug)}">${esc(p.title)}</a></li>`)
        .join('')}
      </ul>
    </div>

    <div class="f-col">
      <h4>تواصل معنا</h4>
      <ul class="f-contact">
        <li><a href="tel:${esc(s.phone)}" dir="ltr">${esc(s.phone)}</a></li>
        <li><a href="https://wa.me/${esc(s.whatsapp)}" target="_blank" rel="noopener">واتساب: +${esc(s.whatsapp)}</a></li>
        <li>${esc(s.address || '')}</li>
        <li>${esc(s.working_hours || '')}</li>
      </ul>
    </div>

  </div>
  <div class="footer-bar">
    <div class="container footer-bar-in">
      <span>© ${new Date().getFullYear()} ${esc(siteName)} — جميع الحقوق محفوظة.</span>
    </div>
  </div>
</footer>

<!-- زر واتساب عائم: أهم عنصر لتحويل الزائر إلى عميل -->
<a class="wa-float" target="_blank" rel="noopener"
   href="https://wa.me/${esc(s.whatsapp)}?text=${encodeURIComponent('مرحباً، أرغب في الاستفسار عن الطوب الزجاجي')}"
   aria-label="تواصل عبر واتساب">
  <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true">
    <path d="M17.5 14.4c-.3-.1-1.8-.9-2-1s-.5-.1-.7.1-.8 1-1 1.2-.4.2-.7.1a8 8 0 0 1-4-3.5c-.3-.5.3-.5.8-1.5.1-.2 0-.4 0-.5S9.3 7.5 9 6.9s-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-1.2 1.3-1 2.9 0 4.4a12 12 0 0 0 5.1 4.6c2.2.9 2.9.8 3.5.7.6-.1 1.8-.7 2-1.5.3-.7.3-1.3.2-1.4s-.2-.2-.5-.3z"/>
    <path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3.1.8.8-3-.2-.3A8.2 8.2 0 1 1 12 20.2z"/>
  </svg>
  <span>راسلنا واتساب</span>
</a>

<!-- زر العودة إلى أعلى الصفحة -->
<button type="button" class="to-top" id="toTop" aria-label="العودة إلى أعلى الصفحة" title="العودة للأعلى">
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
       stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 19V5M5 12l7-7 7 7"/>
  </svg>
</button>

<script src="/js/site.js" defer></script>
${o.withCalc ? '<script src="/js/calc.js" defer></script>' : ''}
</body>
</html>`;
}

/** كتلة إعلانية: تظهر فقط إذا فعّل المالك أدسنس (تجنّب المساحات الفارغة) */
function adBlock(s, slot, label = 'مساحة إعلانية') {
  if (!s.adsense_client) return '';
  const slotId = slot || s.ad_slot_article;
  if (!slotId) return '';
  return `<div class="ad-box"><span class="ad-label">${label}</span>
  <ins class="adsbygoogle" style="display:block" data-ad-client="${esc(s.adsense_client)}"
       data-ad-slot="${esc(slotId)}" data-ad-format="auto" data-full-width-responsive="true"></ins>
  <script>(adsbygoogle=window.adsbygoogle||[]).push({});</script></div>`;
}

module.exports = { layout, esc, icon, adBlock };
