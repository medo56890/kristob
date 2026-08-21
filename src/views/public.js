/**
 * =============================================================
 *  public.js — قوالب صفحات الموقع العامة (Front-end views)
 * =============================================================
 *  كل دالة هنا تُرجع HTML الخاص بجسم الصفحة فقط،
 *  ثم يغلّفه layout() بالهيدر والفوتر ووسوم السيو.
 * =============================================================
 */
const { esc, icon, adBlock } = require('./layout');
const { calculator } = require('./calc');

/**
 * صياغة عدد الدقائق بقواعد الجمع العربية الصحيحة:
 *   1 → دقيقة واحدة | 2 → دقيقتان | 3-10 → دقائق | 11+ → دقيقة
 */
function arMinutes(n) {
  n = Number(n) || 1;
  if (n === 1) return 'دقيقة واحدة';
  if (n === 2) return 'دقيقتان';
  if (n >= 3 && n <= 10) return n + ' دقائق';
  return n + ' دقيقة';
}

/** صياغة عدد المشاهدات بقواعد الجمع العربية */
function arViews(n) {
  n = Number(n) || 0;
  if (n === 0) return 'لا مشاهدات بعد';
  if (n === 1) return 'مشاهدة واحدة';
  if (n === 2) return 'مشاهدتان';
  if (n >= 3 && n <= 10) return n + ' مشاهدات';
  return n.toLocaleString('ar-EG') + ' مشاهدة';
}

/** تنسيق التاريخ بالعربية */
const arDate = (iso) => {
  try {
    return new Date(iso.replace(' ', 'T') + 'Z').toLocaleDateString('ar-EG', {
      year: 'numeric', month: 'long', day: 'numeric',
    });
  } catch { return iso; }
};

/* ============================================================
 *  الصفحة الرئيسية (تعمل كصفحة هبوط تسويقية)
 * ============================================================ */
function home({ s, services, projects, posts }) {
  return `
<!-- ===== قسم البطل ===== -->
<section class="hero">
  <img class="hero-bg" src="/uploads/hero-glass-wall.jpg" alt="حائط من الطوب الزجاجي في مساحة داخلية عصرية" fetchpriority="high" width="1600" height="900">
  <div class="container hero-in">
    <span class="eyebrow">${icon('sun',15)} خبرة ميدانية في تنفيذ الطوب الزجاجي</span>
    <h1>ضوء طبيعي بلا تنازل عن <em>الخصوصية</em></h1>
    <p class="lead">${esc(s.site_desc)}</p>
    <div class="hero-actions">
      <a href="/contact#quote" class="btn btn-gold btn-lg">احصل على عرض سعر مجاني</a>
      <a href="/projects" class="btn btn-ghost btn-lg">شاهد أعمالنا المنفذة</a>
    </div>
    <div class="hero-stats">
      <div><b>+250</b><span>مشروع منفذ</span></div>
      <div><b>+12</b><span>سنة خبرة</span></div>
      <div><b>100%</b><span>ضمان على التنفيذ</span></div>
      <div><b>مجاناً</b><span>المعاينة وعرض السعر</span></div>
    </div>
  </div>
</section>

<!-- ===== شريط الثقة ===== -->
<section class="trust">
  <div class="container trust-in">
    <div>✓ فنيون متخصصون في الطوب الزجاجي حصراً</div>
    <div>✓ التزام بموعد التسليم</div>
    <div>✓ خامات أصلية بضمان</div>
    <div>✓ تسليم الموقع نظيفاً</div>
  </div>
</section>

<!-- ===== الخدمات ===== -->
<section class="section">
  <div class="container">
    <div class="sec-head">
      <span class="kicker">ماذا نقدم</span>
      <h2>خدماتنا في الطوب الزجاجي</h2>
      <p>من الحائط الفاصل الصغير إلى الواجهة التجارية الكاملة — نتولى المشروع من المعاينة حتى التسليم النهائي.</p>
    </div>
    <div class="grid g-3">
      ${services.slice(0, 6).map((sv) => `
      <article class="card reveal">
        <div class="ico-box">${icon(sv.icon, 28)}</div>
        <h3>${esc(sv.title)}</h3>
        <p>${esc(sv.excerpt)}</p>
        ${sv.price_from ? `<span class="price">${esc(sv.price_from)}</span>` : ''}
        <a class="more" href="/services/${esc(sv.slug)}">تفاصيل الخدمة ←</a>
      </article>`).join('')}
    </div>
  </div>
</section>

${adBlock(s, s.ad_slot_article, 'إعلان')}

<!-- ===== حاسبة كمية الطوب ===== -->
<section class="section section-soft" id="calculator">
  <div class="container">
    <div class="sec-head">
      <span class="kicker">أداة مجانية</span>
      <h2>كم طوبة يحتاج حائطك؟ اعرف في ثانية</h2>
      <p>أدخل مقاسات الحائط، أضف الأبواب والشبابيك، وحدد نسبة الفاقد — واحصل على العدد الدقيق فوراً.</p>
    </div>
    ${calculator(s, true)}
  </div>
</section>

<!-- ===== أحدث المشاريع ===== -->
<section class="section section-soft">
  <div class="container">
    <div class="sec-head">
      <span class="kicker">معرض الأعمال</span>
      <h2>مشاريع نفذناها بأيدينا</h2>
      <p>كل صورة هنا لمشروع حقيقي سلّمناه لعميل — لا صور مستعارة من الإنترنت.</p>
    </div>
    <div class="grid g-3">
      ${projects.map((p) => projectCard(p)).join('')}
    </div>
    <div style="text-align:center;margin-top:38px">
      <a href="/projects" class="btn btn-outline btn-lg">تصفح كل المشاريع</a>
    </div>
  </div>
</section>

<!-- ===== خطوات العمل ===== -->
<section class="section">
  <div class="container">
    <div class="sec-head">
      <span class="kicker">كيف نعمل</span>
      <h2>أربع خطوات من الفكرة إلى التسليم</h2>
    </div>
    <div class="steps">
      <div class="step reveal"><h3>المعاينة</h3><p>زيارة الموقع وقياس المساحة ومناقشة الفكرة والاحتياج الفعلي.</p></div>
      <div class="step reveal"><h3>عرض السعر</h3><p>عرض مكتوب واضح يشمل الخامة والعمالة والمدة — بلا بنود مخفية.</p></div>
      <div class="step reveal"><h3>التنفيذ</h3><p>تجهيز القاعدة والتسليح والبناء بفواصل منتظمة تحت إشراف فني.</p></div>
      <div class="step reveal"><h3>التسليم</h3><p>اللحام النهائي والتنظيف الكامل وتسليم الضمان المكتوب.</p></div>
    </div>
  </div>
</section>

<!-- ===== أحدث المقالات ===== -->
<section class="section section-soft">
  <div class="container">
    <div class="sec-head">
      <span class="kicker">المدونة</span>
      <h2>معرفة تساعدك قبل أن تقرر</h2>
      <p>أسعار، طرق تنفيذ، ومقارنات صريحة — نكتبها من واقع الميدان.</p>
    </div>
    <div class="grid g-3">${posts.map((p) => postCard(p)).join('')}</div>
    <div style="text-align:center;margin-top:38px">
      <a href="/blog" class="btn btn-outline btn-lg">كل المقالات</a>
    </div>
  </div>
</section>

${ctaBand(s)}`;
}

/* ---------- مكونات صغيرة معاد استخدامها ---------- */
function projectCard(p) {
  return `<article class="pcard reveal">
    <a href="/projects/${esc(p.slug)}" class="thumb">
      <img src="${esc(p.cover || '/uploads/hero-glass-wall.jpg')}" alt="${esc(p.title)}" loading="lazy" width="600" height="450">
      <span class="tag">${esc(p.category)}</span>
    </a>
    <div class="body">
      <h3><a href="/projects/${esc(p.slug)}">${esc(p.title)}</a></h3>
      <div class="meta">${esc(p.location || '')} ${p.year ? '• ' + esc(p.year) : ''}</div>
      <p>${esc(p.excerpt || '')}</p>
    </div>
  </article>`;
}

function postCard(p) {
  return `<article class="bcard reveal">
    <a href="/blog/${esc(p.slug)}" class="thumb">
      <img src="${esc(p.cover || '/uploads/hero-glass-wall.jpg')}" alt="${esc(p.title)}" loading="lazy" width="600" height="338">
    </a>
    <div class="body">
      <time datetime="${esc(p.created_at)}">${arDate(p.created_at)}</time>
      <h3><a href="/blog/${esc(p.slug)}">${esc(p.title)}</a></h3>
      <p>${esc(p.excerpt || '')}</p>
      <a class="more" href="/blog/${esc(p.slug)}">اقرأ المقال ←</a>
    </div>
  </article>`;
}

function ctaBand(s) {
  return `<section class="cta-band">
  <div class="container">
    <h2>جاهز لتحويل الفكرة إلى حائط حقيقي؟</h2>
    <p>أرسل مقاس المساحة وسنرد عليك بعرض سعر تقريبي خلال ساعات — المعاينة مجانية.</p>
    <div class="cta-actions">
      <a href="/contact#quote" class="btn btn-gold btn-lg">اطلب عرض سعر الآن</a>
      <a href="tel:${esc(s.phone)}" class="btn btn-ghost btn-lg" dir="ltr">${esc(s.phone)}</a>
    </div>
  </div>
</section>`;
}

/** ترويسة صفحة داخلية + فتات الخبز */
function pageHero(title, sub, crumbs = []) {
  return `<section class="page-hero">
  <div class="container">
    <nav class="crumbs" aria-label="مسار التصفح">
      <a href="/">الرئيسية</a>
      ${crumbs.map((c) => ` › ${c.url ? `<a href="${esc(c.url)}">${esc(c.t)}</a>` : esc(c.t)}`).join('')}
    </nav>
    <h1>${esc(title)}</h1>
    ${sub ? `<p style="color:var(--muted);margin:0;max-width:720px">${esc(sub)}</p>` : ''}
  </div>
</section>`;
}


/* ============================================================
 *  صفحة حاسبة كمية الطوب + الشرح المفصل
 *  (صفحة محتوى قوية للسيو: أداة + دليل)
 * ============================================================ */
function calculatorPage({ s, posts, services }) {
  return pageHero(
    'حاسبة كمية الطوب الزجاجي',
    'أداة مجانية تحسب لك العدد المطلوب بدقة — مع شرح كامل لطريقة الحساب.',
    [{ t: 'حاسبة الكمية' }]
  ) + `
<section class="section">
  <div class="container">
    ${calculator(s, false)}
  </div>
</section>

${adBlock(s, s.ad_slot_article, 'إعلان')}

<section class="section section-soft">
  <div class="container article-wrap">
    <article class="prose">

      <h2>كيف تحسب كمية الطوب الزجاجي يدوياً؟</h2>
      <p>الحاسبة أعلاه تقوم بالعمل نيابةً عنك، لكن فهم المعادلة يحميك من الغش ويجعلك قادراً على
      مراجعة أي عرض سعر. المبدأ بسيط، والخطأ الشائع الذي يقع فيه الجميع هو <strong>تجاهل فاصل المونة</strong>.</p>

      <h3>الخطوة الأولى: احسب مقاس «الخانة» وليس الطوبة</h3>
      <p>الطوبة مقاس 19×19 سم لا تشغل 19 سم في الحائط، بل تشغل 19 سم + سماكة فاصل المونة.
      وبفاصل شائع 10 مم تصبح الخانة الفعلية <strong>20 × 20 سم</strong>.</p>
      <blockquote>مقاس الخانة = مقاس الطوبة + سماكة الفاصل</blockquote>
      <p>هذا الفارق الصغير يغيّر النتيجة بشكل كبير: في حائط 4 أمتار، الحساب الخاطئ يعطيك 22 عموداً
      بينما الصحيح 20 عموداً — فرق قد يصل إلى عشرات الطوبات في المشروع الكامل.</p>

      <h3>الخطوة الثانية: عدد الأعمدة والصفوف</h3>
      <p>نقسم مقاس الحائط على مقاس الخانة، ونقرّب دائماً <strong>لأعلى</strong> لأن نصف الطوبة تحتاج
      طوبة كاملة تُقص:</p>
      <ul>
        <li>عدد الأعمدة = عرض الحائط ÷ عرض الخانة (تقريب لأعلى)</li>
        <li>عدد الصفوف = ارتفاع الحائط ÷ ارتفاع الخانة (تقريب لأعلى)</li>
        <li>الإجمالي المبدئي = الأعمدة × الصفوف</li>
      </ul>

      <h4>مثال عملي</h4>
      <p>حائط عرضه 3 أمتار وارتفاعه 2.4 متر، بطوب 19×19 وفاصل 10 مم:</p>
      <ul>
        <li>الخانة = 20 × 20 سم</li>
        <li>الأعمدة = 300 ÷ 20 = 15 عموداً</li>
        <li>الصفوف = 240 ÷ 20 = 12 صفاً</li>
        <li><strong>الإجمالي = 15 × 12 = 180 طوبة</strong></li>
      </ul>

      <h3>الخطوة الثالثة: اخصم الفتحات</h3>
      <p>إذا كان في الحائط باب أو شباك، نخصم الطوب المحصور داخل الفتحة بالكامل فقط.
      لاحظ أننا هنا نقرّب <strong>لأسفل</strong> — وهذا مقصود: الطوبة التي تقع نصفها داخل الفتحة
      ونصفها في الحائط تُحسب ضمن الحائط لأنها ستُقص وتُستخدم.</p>
      <p>الحاسبة أعلاه تسمح لك بإضافة أي عدد من الفتحات لكل حائط على حدة.</p>

      <h3>الخطوة الرابعة: أضف نسبة الفاقد</h3>
      <p>لا تشترِ العدد الصافي أبداً. الفاقد يغطي:</p>
      <ul>
        <li><strong>الكسر أثناء النقل:</strong> الزجاج حسّاس، ونسبة كسر بسيطة أمر طبيعي.</li>
        <li><strong>القص عند الأطراف:</strong> الطوبة المقصوصة نادراً ما يُستفاد من نصفها الآخر.</li>
        <li><strong>أخطاء التنفيذ:</strong> واردة حتى مع أمهر الفنيين.</li>
        <li><strong>الاحتياطي المستقبلي:</strong> إن انكسرت طوبة بعد سنوات قد لا تجد نفس اللون في السوق.</li>
      </ul>
      <p>النسب الموصى بها عملياً:</p>
      <ul>
        <li><strong>5% – 7%:</strong> حائط مستقيم بسيط بلا فتحات، وفني متمرس.</li>
        <li><strong>8% – 10%:</strong> الحالة الأكثر شيوعاً، وحائط به فتحات.</li>
        <li><strong>12% – 15%:</strong> حوائط منحنية، أو مقاسات نادرة، أو أطراف كثيرة تحتاج قصاً.</li>
      </ul>

      <h2>مقاسات الطوب الزجاجي في السوق المصري</h2>
      <p>الحاسبة تدعم المقاسات الثلاثة الأكثر توفراً، بالإضافة لخيار المقاس المخصص:</p>
      <ul>
        <li><strong>19 × 19 × 8 سم:</strong> المقاس القياسي والأكثر انتشاراً وتوفراً، وأفضلها سعراً.
        يعطي حوالي 25 طوبة في المتر المربع بفاصل 10 مم.</li>
        <li><strong>24 × 24 × 8 سم:</strong> يعطي مظهراً أوسع وأقل عدداً من الفواصل، ويعطي حوالي
        16 طوبة في المتر المربع. مناسب للمساحات الكبيرة.</li>
        <li><strong>19 × 9 × 8 سم:</strong> المقاس المستطيل، يُستخدم في التصاميم الأفقية المميزة
        وفي إنهاء الأطراف.</li>
        <li><strong>مقاس مخصص:</strong> إن كان لديك مقاس خاص أو مستورد، أدخل أبعاده بالسنتيمتر
        وستحسب الأداة على أساسه.</li>
      </ul>

      <h2>أسئلة شائعة حول الحساب</h2>

      <h3>هل النتيجة دقيقة 100%؟</h3>
      <p>الحساب الرياضي دقيق تماماً. الاختلاف البسيط الوارد يأتي من الواقع: استقامة الحائط،
      وطريقة الفني في القص، والتفاوت الطفيف في أبعاد الطوب نفسه بين دفعة وأخرى.
      لذلك النتيجة تقديرية دقيقة، والفاقد يغطي هذا الفارق.</p>

      <h3>ماذا لو كان الحائط غير مستطيل؟</h3>
      <p>قسّم المساحة ذهنياً إلى مستطيلات، وأضف كل مستطيل كـ«حائط» منفصل في الحاسبة.
      زر <em>«إضافة حائط آخر»</em> يسمح لك بعدد غير محدود.</p>

      <h3>هل أحسب الحوائط المتعددة معاً أم كلاً على حدة؟</h3>
      <p>أضفها كلها في الحاسبة معاً. الأداة ستعرض لك جدولاً بتفصيل كل حائط، ثم الإجمالي النهائي
      شاملاً الفاقد — وهذا أفضل لأن الفاقد يُحسب على الإجمالي فيكون أدق وأوفر.</p>

      <h3>ما سماكة الفاصل التي أختارها؟</h3>
      <p>10 مم هو الشائع والموصى به فنياً. الفاصل الأقل من 8 مم يصعّب ضبط الاستقامة،
      والأكثر من 12 مم يضعف الحائط ويبدو غير أنيق.</p>

      <div class="form-card" style="margin-top:34px;text-align:center">
        <h3>حصلت على الكمية؟ اطلب عرض سعر الآن</h3>
        <p style="color:var(--muted)">أرسل لنا النتيجة وسنعطيك سعراً دقيقاً لتركيب هذه الكمية.</p>
        <a href="/contact#quote" class="btn btn-primary btn-lg">اطلب عرض سعر</a>
      </div>

    </article>

    <aside class="sidebar">
      <div class="widget widget-cta">
        <h4>تحتاج مساعدة في القياس؟</h4>
        <p>فريقنا يقوم بالمعاينة والقياس مجاناً.</p>
        <a href="https://wa.me/${esc(s.whatsapp)}" target="_blank" rel="noopener" class="btn btn-gold" style="width:100%">راسلنا واتساب</a>
      </div>
      <div class="widget">
        <h4>مقالات ذات صلة</h4>
        <ul>${posts.map((l) => `<li><a href="/blog/${esc(l.slug)}">${esc(l.title)}</a></li>`).join('')}</ul>
      </div>
      <div class="widget">
        <h4>خدماتنا</h4>
        <ul>${services.map((v) => `<li><a href="/services/${esc(v.slug)}">${esc(v.title)}</a></li>`).join('')}</ul>
      </div>
      ${adBlock(s, s.ad_slot_article, 'إعلان')}
    </aside>
  </div>
</section>`;
}

/* ============================================================
 *  صفحة قائمة الخدمات
 * ============================================================ */
function servicesList({ s, services }) {
  return pageHero('خدماتنا', 'كل ما يتعلق بتركيب الطوب الزجاجي: حوائط، حمامات، واجهات، صيانة، وحلول إنارة طبيعية.', [{ t: 'الخدمات' }]) + `
<section class="section">
  <div class="container">
    <div class="grid g-3">
      ${services.map((sv) => `
      <article class="card reveal">
        <div class="ico-box">${icon(sv.icon, 28)}</div>
        <h3>${esc(sv.title)}</h3>
        <p>${esc(sv.excerpt)}</p>
        ${sv.price_from ? `<span class="price">${esc(sv.price_from)}</span>` : ''}
        <a class="more" href="/services/${esc(sv.slug)}">تفاصيل الخدمة ←</a>
      </article>`).join('')}
    </div>
  </div>
</section>` + ctaBand(s);
}

/* ============================================================
 *  صفحة خدمة مفردة
 * ============================================================ */
function serviceSingle({ s, sv, others }) {
  return pageHero(sv.title, sv.excerpt, [{ t: 'الخدمات', url: '/services' }, { t: sv.title }]) + `
<section class="section">
  <div class="container article-wrap">
    <div>
      <div class="prose">${sv.html || sv.body || ''}</div>
      ${adBlock(s, s.ad_slot_article, 'إعلان')}
      <div style="margin-top:30px">
        <a href="/contact#quote" class="btn btn-primary btn-lg">اطلب هذه الخدمة</a>
      </div>
    </div>
    <aside class="sidebar">
      <div class="widget widget-cta">
        <h4>سعر هذه الخدمة</h4>
        <p>${esc(sv.price_from || 'يُحدد بعد المعاينة')}</p>
        <a href="https://wa.me/${esc(s.whatsapp)}" class="btn btn-gold" style="width:100%" target="_blank" rel="noopener">استفسر عبر واتساب</a>
      </div>
      <div class="widget">
        <h4>خدمات أخرى</h4>
        <ul>${others.map((o) => `<li><a href="/services/${esc(o.slug)}">${esc(o.title)}</a></li>`).join('')}</ul>
      </div>
    </aside>
  </div>
</section>`;
}

/* ============================================================
 *  معرض المشاريع (مع فلترة بالتصنيف)
 * ============================================================ */
function projectsList({ s, projects, cats, active }) {
  return pageHero('معرض أعمالنا', 'مشاريع حقيقية منفذة بالكامل بواسطة فريقنا.', [{ t: 'المشاريع' }]) + `
<section class="section">
  <div class="container">
    <div class="filters">
      <a href="/projects" class="${!active ? 'on' : ''}">الكل</a>
      ${cats.map((c) => `<a href="/projects?cat=${encodeURIComponent(c)}" class="${active === c ? 'on' : ''}">${esc(c)}</a>`).join('')}
    </div>
    ${projects.length
      ? `<div class="grid g-3">${projects.map(projectCard).join('')}</div>`
      : '<div class="empty">لا توجد مشاريع في هذا التصنيف حالياً.</div>'}
  </div>
</section>` + ctaBand(s);
}

/* ============================================================
 *  صفحة مشروع مفرد
 * ============================================================ */
function projectSingle({ s, p, related }) {
  const gallery = (p.gallery || '').split(',').map((x) => x.trim()).filter(Boolean);
  return pageHero(p.title, '', [{ t: 'المشاريع', url: '/projects' }, { t: p.title }]) + `
<section class="section">
  <div class="container article-wrap">
    <div>
      <img class="cover-img" src="${esc(p.cover || '/uploads/hero-glass-wall.jpg')}" alt="${esc(p.title)}" width="1200" height="700">
      <div class="chips">
        <span>التصنيف: ${esc(p.category)}</span>
        ${p.location ? `<span>الموقع: ${esc(p.location)}</span>` : ''}
        ${p.year ? `<span>سنة التنفيذ: ${esc(p.year)}</span>` : ''}
      </div>
      <div class="prose">${p.html || p.body || ''}</div>
      ${gallery.length ? `<h3>صور إضافية من المشروع</h3>
        <div class="gallery-grid">${gallery.map((g) => `<img src="${esc(g)}" alt="${esc(p.title)}" loading="lazy">`).join('')}</div>` : ''}
      ${adBlock(s, s.ad_slot_article, 'إعلان')}
    </div>
    <aside class="sidebar">
      <div class="widget widget-cta">
        <h4>عايز مشروع مشابه؟</h4>
        <p>أرسل لنا مقاس المساحة وسنرد بعرض سعر تقريبي.</p>
        <a href="/contact#quote" class="btn btn-gold" style="width:100%">اطلب عرض سعر</a>
      </div>
      <div class="widget">
        <h4>مشاريع مشابهة</h4>
        <ul>${related.map((r) => `<li><a href="/projects/${esc(r.slug)}">${esc(r.title)}</a></li>`).join('') || '<li>—</li>'}</ul>
      </div>
    </aside>
  </div>
</section>`;
}

/* ============================================================
 *  قائمة المدونة (مع ترقيم صفحات)
 * ============================================================ */
function blogList({ s, posts, page, pages, q }) {
  return pageHero('المدونة', 'مقالات تقنية وإرشادية عن الطوب الزجاجي: الأسعار، التنفيذ، والأفكار.', [{ t: 'المدونة' }]) + `
<section class="section">
  <div class="container">
    <form class="filters" method="get" action="/blog" role="search" style="margin-bottom:30px">
      <input name="q" value="${esc(q || '')}" placeholder="ابحث في المقالات..."
        style="padding:11px 18px;border:1.5px solid var(--line);border-radius:99px;min-width:280px;font-family:inherit">
      <button class="btn btn-primary" type="submit">بحث</button>
    </form>
    ${posts.length
      ? `<div class="grid g-3">${posts.map(postCard).join('')}</div>`
      : '<div class="empty">لا توجد مقالات مطابقة.</div>'}
    ${pages > 1 ? `<nav class="pager">${Array.from({ length: pages }, (_, i) => i + 1)
      .map((n) => n === page
        ? `<span class="cur">${n}</span>`
        : `<a href="/blog?page=${n}${q ? '&q=' + encodeURIComponent(q) : ''}">${n}</a>`).join('')}</nav>` : ''}
  </div>
</section>`;
}

/* ============================================================
 *  صفحة مقال مفرد — تصميم احترافي
 * ============================================================
 *  المكوّنات:
 *   - شريط تقدّم القراءة أعلى الشاشة
 *   - ترويسة بمعلومات الكاتب وزمن القراءة والمشاهدات
 *   - صورة غلاف بارزة
 *   - أزرار مشاركة عمودية ثابتة (وأفقية على الموبايل)
 *   - شريط جانبي لاصق فيه جدول محتويات تلقائي
 *   - تنقّل السابق/التالي + مقالات ذات صلة
 * ============================================================ */
function postSingle({ s, p, latest, services, prev, next, related, url }) {
  const tags = (p.tags || '').split(',').map((t) => t.trim()).filter(Boolean);
  const shareUrl = encodeURIComponent(url || '');
  const shareTxt = encodeURIComponent(p.title);

  /* أزرار المشاركة */
  const shareBtns = (cls = '') => `
    <div class="art-share ${cls}">
      <span class="sh-t">مشاركة</span>
      <a class="sh sh-wa" target="_blank" rel="noopener" aria-label="مشاركة على واتساب"
         href="https://wa.me/?text=${shareTxt}%20${shareUrl}">
        <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1s-.5-.1-.7.1-.8 1-1 1.2-.4.2-.7.1a8 8 0 0 1-4-3.5c-.3-.5.3-.5.8-1.5.1-.2 0-.4 0-.5S9.3 7.5 9 6.9s-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-1.2 1.3-1 2.9 0 4.4a12 12 0 0 0 5.1 4.6c2.2.9 2.9.8 3.5.7.6-.1 1.8-.7 2-1.5.3-.7.3-1.3.2-1.4s-.2-.2-.5-.3z"/><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3.1.8.8-3-.2-.3A8.2 8.2 0 1 1 12 20.2z"/></svg>
      </a>
      <a class="sh sh-fb" target="_blank" rel="noopener nofollow" aria-label="مشاركة على فيسبوك"
         href="https://www.facebook.com/sharer/sharer.php?u=${shareUrl}">
        <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor"><path d="M14 9h3V6h-3c-2 0-3.4 1.5-3.4 3.5V12H8v3h2.6v7h3.1v-7H17l.5-3h-3.8V9.7c0-.4.3-.7.8-.7z"/></svg>
      </a>
      <a class="sh sh-tg" target="_blank" rel="noopener nofollow" aria-label="مشاركة على تليجرام"
         href="https://t.me/share/url?url=${shareUrl}&text=${shareTxt}">
        <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor"><path d="M21.7 4.3 2.9 11.5c-.9.4-.9 1.1-.2 1.3l4.8 1.5 1.8 5.6c.2.6.4.6.8.6l2.6-2.4 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.5c.3-1.2-.5-1.8-1.5-1.4zM7.7 13.9l10.1-6.4c.5-.3.9-.1.5.2l-8.6 7.8-.3 3.6-1.7-5.2z"/></svg>
      </a>
      <a class="sh sh-x" target="_blank" rel="noopener nofollow" aria-label="مشاركة على إكس"
         href="https://twitter.com/intent/tweet?url=${shareUrl}&text=${shareTxt}">
        <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor"><path d="M18.2 2h3.3l-7.2 8.3L23 22h-6.7l-5.2-6.8L5.1 22H1.8l7.7-8.8L1.4 2h6.8l4.7 6.3L18.2 2zm-1.2 18h1.8L7.1 3.9H5.2L17 20z"/></svg>
      </a>
      <button type="button" class="sh sh-cp" id="copyLink" data-url="${esc(url || '')}" aria-label="نسخ الرابط" title="نسخ الرابط">
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
      </button>
    </div>`;

  return `
<!-- شريط تقدّم القراءة -->
<div class="read-bar"><span id="readProg"></span></div>

<article class="art">

  <!-- ===== ترويسة المقال ===== -->
  <header class="art-head">
    <div class="container">
      <nav class="crumbs" aria-label="مسار التصفح">
        <a href="/">الرئيسية</a> › <a href="/blog">المدونة</a> › <span>${esc(p.title)}</span>
      </nav>

      ${tags.length ? `<div class="art-tags">${tags.slice(0, 3)
        .map((t) => `<span>#${esc(t)}</span>`).join('')}</div>` : ''}

      <h1 class="art-title">${esc(p.title)}</h1>
      ${p.excerpt ? `<p class="art-sub">${esc(p.excerpt)}</p>` : ''}

      <div class="art-meta">
        <span class="am-av" aria-hidden="true">${esc((p.author_name || s.site_name || 'ك')[0])}</span>
        <div class="am-who">
          <b>${esc(p.author_name || s.site_name)}</b>
          <span>
            <time datetime="${esc(p.created_at)}">${arDate(p.created_at)}</time>
            <i>•</i> ${arMinutes(p.readMin)} قراءة
            <i>•</i> ${arViews(p.views)}
          </span>
        </div>
        ${shareBtns('is-top')}
      </div>
    </div>
  </header>

  ${p.cover ? `<div class="container"><figure class="art-cover">
    <img src="${esc(p.cover)}" alt="${esc(p.title)}" width="1200" height="675" fetchpriority="high">
  </figure></div>` : ''}

  <!-- ===== جسم المقال ===== -->
  <div class="container art-wrap">

    <!-- شريط المشاركة العمودي (سطح المكتب) -->
    <aside class="art-rail">${shareBtns('is-rail')}</aside>

    <div class="art-body">
      ${adBlock(s, s.ad_slot_article, 'إعلان')}
      <div class="prose art-prose">${p.html || p.body || ''}</div>

      ${tags.length ? `<div class="art-tagrow">
        <span>الوسوم:</span>${tags.map((t) => `<a href="/blog?q=${encodeURIComponent(t)}">#${esc(t)}</a>`).join('')}
      </div>` : ''}

      ${shareBtns('is-bottom')}
      ${adBlock(s, s.ad_slot_article, 'إعلان')}

      <!-- صندوق الدعوة -->
      <div class="art-cta">
        <div>
          <h3>هل تحتاج تنفيذاً احترافياً؟</h3>
          <p>معاينة وعرض سعر مجاني — نصل إليك أينما كنت.</p>
        </div>
        <div class="art-cta-b">
          <a href="/contact#quote" class="btn btn-gold">اطلب عرض سعر</a>
          <a href="https://wa.me/${esc(s.whatsapp)}" target="_blank" rel="noopener" class="btn btn-outline">واتساب</a>
        </div>
      </div>

      <!-- التنقل بين المقالات -->
      ${(prev || next) ? `<nav class="art-nav" aria-label="تصفح المقالات">
        ${prev ? `<a class="an an-prev" href="/blog/${esc(prev.slug)}">
          <span>← المقال السابق</span><b>${esc(prev.title)}</b></a>` : '<span></span>'}
        ${next ? `<a class="an an-next" href="/blog/${esc(next.slug)}">
          <span>المقال التالي →</span><b>${esc(next.title)}</b></a>` : '<span></span>'}
      </nav>` : ''}
    </div>

    <!-- ===== الشريط الجانبي ===== -->
    <aside class="sidebar art-side">
      <div class="widget" id="tocWidget" hidden>
        <h4>محتويات المقال</h4>
        <nav class="toc-auto" id="tocAuto"></nav>
      </div>
      <div class="widget widget-cta">
        <h4>معاينة مجانية</h4>
        <p>تواصل معنا الآن لأي استفسار فني.</p>
        <a href="https://wa.me/${esc(s.whatsapp)}" target="_blank" rel="noopener" class="btn btn-gold" style="width:100%">راسلنا</a>
      </div>
      <div class="widget">
        <h4>أحدث المقالات</h4>
        <ul>${latest.map((l) => `<li><a href="/blog/${esc(l.slug)}">${esc(l.title)}</a></li>`).join('')}</ul>
      </div>
      <div class="widget">
        <h4>خدماتنا</h4>
        <ul>${services.map((v) => `<li><a href="/services/${esc(v.slug)}">${esc(v.title)}</a></li>`).join('')}</ul>
      </div>
      ${adBlock(s, s.ad_slot_article, 'إعلان')}
    </aside>
  </div>

  <!-- ===== مقالات ذات صلة ===== -->
  ${related && related.length ? `<section class="section section-soft art-rel">
    <div class="container">
      <div class="sec-head"><span class="kicker">اقرأ أيضاً</span><h2>مقالات قد تهمك</h2></div>
      <div class="grid g-3">${related.map(postCard).join('')}</div>
    </div>
  </section>` : ''}

</article>`;
}

/* ============================================================
 *  صفحة ثابتة
 * ============================================================ */
function staticPage({ s, p }) {
  return pageHero(p.title, '', [{ t: p.title }]) + `
<section class="section">
  <div class="container article-wrap">
    <div class="prose">${p.html || p.body || ''}
      <p style="color:var(--muted);font-size:.86rem;margin-top:40px">آخر تحديث: ${arDate(p.created_at)}</p>
    </div>
    <aside class="sidebar">
      <div class="widget widget-cta">
        <h4>تواصل معنا</h4>
        <p>لأي استفسار أو طلب معاينة.</p>
        <a href="/contact" class="btn btn-gold" style="width:100%">صفحة التواصل</a>
      </div>
    </aside>
  </div>
</section>`;
}

/* ============================================================
 *  صفحة التواصل + نموذج طلب عرض السعر
 * ============================================================ */
function contact({ s, services, sent, error, old = {}, fields = {} }) {
  const f = fields;
  // يبني حقلاً حسب حالته: on = اختياري، req = إجباري، off = مخفي
  const showCity    = f.city    !== 'off';
  const showService = f.service !== 'off';
  const showArea    = f.area    !== 'off';
  const showMessage = f.message !== 'off';
  const rq = (v) => (v === 'req' ? ' <span class="req">*</span>' : '');
  const rqAttr = (v) => (v === 'req' ? 'required' : '');

  return pageHero('تواصل معنا', 'أرسل تفاصيل مشروعك وسنعاود الاتصال بك في أقرب وقت.', [{ t: 'تواصل معنا' }]) + `
<section class="section">
  <div class="container quote-wrap" id="quote">

    <div class="form-card">
      <h2 style="font-size:1.4rem">${esc(f.title || 'اطلب عرض سعر مجاني')}</h2>
      <p style="color:var(--muted);font-size:.95rem">${esc(f.intro || '')}</p>

      ${sent ? `<div class="alert alert-ok">✓ ${esc(f.success || 'تم استلام طلبك بنجاح.')}</div>` : ''}
      ${error ? `<div class="alert alert-err">${esc(error)}</div>` : ''}

      <form method="post" action="/contact" novalidate>
        <!-- حقل فخّ للبوتات: يجب أن يبقى فارغاً (Honeypot) -->
        <input type="text" name="website" tabindex="-1" autocomplete="off"
               style="position:absolute;left:-9999px;opacity:0" aria-hidden="true">

        <div class="row-2">
          <div class="field">
            <label for="name">الاسم <span class="req">*</span></label>
            <input id="name" name="name" required maxlength="80" value="${esc(old.name || '')}">
          </div>
          <div class="field">
            <label for="phone">رقم الهاتف / واتساب <span class="req">*</span></label>
            <input id="phone" name="phone" required inputmode="tel" maxlength="20" dir="ltr" value="${esc(old.phone || '')}">
          </div>
        </div>

        ${showCity || showArea ? `<div class="row-2">
          ${showCity ? `<div class="field">
            <label for="city">المدينة${rq(f.city)}</label>
            <input id="city" name="city" maxlength="60" ${rqAttr(f.city)} value="${esc(old.city || '')}">
          </div>` : ''}
          ${showArea ? `<div class="field">
            <label for="area">المساحة التقريبية (م²)${rq(f.area)}</label>
            <input id="area" name="area" maxlength="20" ${rqAttr(f.area)} value="${esc(old.area || '')}">
          </div>` : ''}
        </div>` : ''}

        ${showService ? `<div class="field">
          <label for="service">الخدمة المطلوبة${rq(f.service)}</label>
          <select id="service" name="service" ${rqAttr(f.service)}>
            <option value="">— اختر الخدمة —</option>
            ${services.map((v) => `<option ${old.service === v.title ? 'selected' : ''}>${esc(v.title)}</option>`).join('')}
            <option ${old.service === 'أخرى' ? 'selected' : ''}>أخرى</option>
          </select>
        </div>` : ''}

        ${showMessage ? `<div class="field">
          <label for="message">تفاصيل إضافية${rq(f.message)}</label>
          <textarea id="message" name="message" maxlength="1500" ${rqAttr(f.message)}
            placeholder="مثال: حائط فاصل بين الصالة والمطبخ بارتفاع 2.6 متر...">${esc(old.message || '')}</textarea>
        </div>` : ''}

        <button type="submit" class="btn btn-primary btn-lg" style="width:100%">${esc(f.btn || 'إرسال الطلب')}</button>
        <p class="form-note">بإرسالك الطلب أنت توافق على <a href="/page/privacy-policy">سياسة الخصوصية</a>.</p>
      </form>
    </div>

    <div class="contact-side">
      <h2 style="font-size:1.4rem">بيانات التواصل المباشر</h2>
      <div class="ci"><div><b>الهاتف</b><span><a href="tel:${esc(s.phone)}" dir="ltr">${esc(s.phone)}</a></span></div></div>
      <div class="ci"><div><b>واتساب</b><span><a href="https://wa.me/${esc(s.whatsapp)}" target="_blank" rel="noopener" dir="ltr">+${esc(s.whatsapp)}</a></span></div></div>
      <div class="ci"><div><b>العنوان</b><span>${esc(s.address)}</span></div></div>
      <div class="ci"><div><b>مواعيد العمل</b><span>${esc(s.working_hours)}</span></div></div>

      <div class="widget widget-cta" style="margin-top:24px">
        <h4>تفضل المكالمة المباشرة؟</h4>
        <p>اتصل بنا خلال مواعيد العمل وسنجيب على استفساراتك الفنية فوراً.</p>
        <a href="tel:${esc(s.phone)}" class="btn btn-gold" style="width:100%" dir="ltr">${esc(s.phone)}</a>
      </div>
    </div>

  </div>
</section>`;
}

/* ============================================================
 *  صفحة 404
 * ============================================================ */
function notFound() {
  return `<section class="section" style="text-align:center;padding:110px 20px">
  <div class="container">
    <h1 style="font-size:5rem;color:var(--navy);margin:0">404</h1>
    <h2>الصفحة غير موجودة</h2>
    <p style="color:var(--muted)">ربما تم نقل الصفحة أو حذفها. يمكنك العودة للرئيسية أو تصفح أعمالنا.</p>
    <div class="cta-actions" style="margin-top:24px">
      <a href="/" class="btn btn-primary">العودة للرئيسية</a>
      <a href="/projects" class="btn btn-outline">معرض الأعمال</a>
    </div>
  </div>
</section>`;
}

module.exports = {
  arMinutes, arViews,
  home, calculatorPage, servicesList, serviceSingle, projectsList, projectSingle,
  blogList, postSingle, staticPage, contact, notFound, arDate,
};
