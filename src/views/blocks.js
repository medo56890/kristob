/**
 * =============================================================
 *  blocks.js — محرك عرض البلوكات (Server-Side Renderer)
 * =============================================================
 *  المحتوى يُخزَّن كمصفوفة JSON من البلوكات، وهذا الملف
 *  يحولها إلى HTML نظيف وآمن ومتوافق مع السيو.
 *
 *  لماذا JSON وليس HTML خام؟
 *   - محتوى مُهيكل: يمكن إعادة استخدامه أو تغيير تصميمه لاحقاً
 *     دون لمس المحتوى نفسه.
 *   - أمان: لا نثق بأي HTML قادم من المتصفح، بل نبنيه نحن.
 *   - بيانات منظمة تلقائية (مثل الأسئلة الشائعة).
 * =============================================================
 */

/** تهريب كامل لأي نص يُطبع داخل HTML */
const esc = (s = '') =>
  String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/* -------------------------------------------------------------
 *  منقّي النص المنسّق (Rich Text Sanitizer)
 * -------------------------------------------------------------
 *  حقول النص المنسّق تسمح بتنسيق بسيط فقط.
 *  أي وسم أو خاصية خارج القائمة البيضاء تُحذف تماماً،
 *  وهذا يمنع هجمات XSS حتى لو تلاعب أحد بالطلب مباشرة.
 * ------------------------------------------------------------- */
const ALLOWED = { strong: [], b: [], em: [], i: [], u: [], br: [], a: ['href'], code: [] };

function sanitizeRich(html = '') {
  let out = String(html);

  // 1) حذف أي كتل خطرة بمحتواها
  out = out.replace(/<(script|style|iframe|object|embed|form)[\s\S]*?<\/\1>/gi, '');

  // 2) المرور على كل وسم والتحقق منه
  out = out.replace(/<\/?([a-zA-Z0-9-]+)((?:\s+[^>]*)?)\/?>/g, (full, tag, attrs) => {
    const t = tag.toLowerCase();
    if (!Object.prototype.hasOwnProperty.call(ALLOWED, t)) return ''; // وسم غير مسموح

    if (full.startsWith('</')) return `</${t}>`;                      // وسم إغلاق
    if (t === 'br') return '<br>';

    // إعادة بناء الخصائص المسموحة فقط
    let safe = '';
    if (t === 'a') {
      const m = attrs.match(/href\s*=\s*["']([^"']*)["']/i);
      let href = m ? m[1].trim() : '';
      // نمنع javascript: و data: وغيرها
      if (!/^(https?:\/\/|\/|#|tel:|mailto:|https:\/\/wa\.me)/i.test(href)) href = '';
      if (href) {
        const ext = /^https?:\/\//i.test(href);
        safe = ` href="${esc(href)}"${ext ? ' target="_blank" rel="noopener"' : ''}`;
      }
    }
    return `<${t}${safe}>`;
  });

  // 3) إزالة أي معالجات أحداث تسربت
  out = out.replace(/\son\w+\s*=\s*(["'][^"']*["']|[^\s>]+)/gi, '');
  return out;
}

/**
 * يولّد معرّفاً (id) صالحاً للرابط من نص عربي أو إنجليزي.
 * يُستخدم في العناوين وفي جدول المحتويات — لذا يجب أن يكون متطابقاً تماماً.
 */
function slugId(text = '', idx = 0) {
  const base = String(text).trim()
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, '-')
    .replace(/[^\p{L}\p{N}-]/gu, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
  return base || 'section-' + (idx + 1);
}

/** يستخرج معرّف فيديو يوتيوب من أي صيغة رابط */
function ytId(url = '') {
  const m = String(url).match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/
  );
  return m ? m[1] : '';
}

/* =============================================================
 *  عارضات البلوكات — كل نوع ودالته
 * ============================================================= */
const renderers = {

  /* ----- عنوان ----- */
  heading(b, ctx) {
    const lvl = ['h2', 'h3', 'h4'].includes(b.level) ? b.level : 'h2';
    if (!b.text) return '';
    // id تلقائي يسمح بالربط المباشر للقسم (مفيد للسيو وجدول المحتويات)
    const id = (ctx && ctx.ids && ctx.ids.get(b)) || slugId(b.text);
    return `<${lvl} id="${esc(id)}" class="bk-h">${esc(b.text)}` +
      `<a class="bk-anchor" href="#${esc(id)}" aria-label="رابط مباشر لهذا القسم">#</a></${lvl}>`;
  },

  /* ----- جدول المحتويات (يُبنى تلقائياً من عناوين الصفحة) ----- */
  toc(b, ctx) {
    const heads = (ctx && ctx.headings) || [];
    // نعرض المستويات المطلوبة فقط
    const maxLvl = b.deep ? 4 : 3;
    const items = heads.filter((h) => Number(h.level[1]) <= maxLvl);
    if (items.length < 2) return ''; // لا معنى لجدول محتويات بعنصر واحد

    const numbered = b.numbered !== false;
    return `<nav class="bk-toc${b.collapsible ? ' bk-toc-fold' : ''}${numbered ? ' bk-toc-num' : ''}"
      aria-label="جدول المحتويات" id="pageToc">
      <div class="bk-toc-h">
        <span class="bk-toc-i" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor"
               stroke-width="2" stroke-linecap="round">
            <path d="M4 6h16M4 12h16M4 18h10"/></svg>
        </span>
        <b>${esc(b.title || 'محتويات المقال')}</b>
        ${b.collapsible ? '<button type="button" class="bk-toc-t" aria-expanded="true" aria-label="طي أو فتح">▾</button>' : ''}
      </div>
      <ol class="bk-toc-l">
        ${items.map((h) =>
          `<li class="lv-${h.level}"><a href="#${esc(h.id)}">${esc(h.text)}</a></li>`).join('')}
      </ol>
    </nav>`;
  },

  /* ----- فقرة نصية ----- */
  paragraph(b) {
    const t = sanitizeRich(b.text || '');
    if (!t.trim()) return '';
    const cls = b.lead ? ' class="bk-lead"' : '';
    return `<p${cls}>${t}</p>`;
  },

  /* ----- قائمة نقطية أو مرقمة ----- */
  list(b) {
    const items = (b.items || []).filter((x) => String(x).trim());
    if (!items.length) return '';
    const tag = b.ordered ? 'ol' : 'ul';
    return `<${tag}>${items.map((x) => `<li>${sanitizeRich(x)}</li>`).join('')}</${tag}>`;
  },

  /* ----- صورة ----- */
  image(b) {
    if (!b.url) return '';
    const img = `<img src="${esc(b.url)}" alt="${esc(b.alt || '')}" loading="lazy" class="bk-img">`;
    return b.caption
      ? `<figure class="bk-figure">${img}<figcaption>${esc(b.caption)}</figcaption></figure>`
      : `<figure class="bk-figure">${img}</figure>`;
  },

  /* ----- معرض صور ----- */
  gallery(b) {
    const imgs = (b.images || []).filter(Boolean);
    if (!imgs.length) return '';
    return `<div class="bk-gallery gallery-grid">${imgs
      .map((u) => `<img src="${esc(u)}" alt="${esc(b.alt || '')}" loading="lazy">`)
      .join('')}</div>`;
  },

  /* ----- اقتباس ----- */
  quote(b) {
    if (!b.text) return '';
    return `<blockquote class="bk-quote">${sanitizeRich(b.text)}${
      b.cite ? `<cite>— ${esc(b.cite)}</cite>` : ''
    }</blockquote>`;
  },

  /* ----- دعوة لاتخاذ إجراء ----- */
  cta(b) {
    return `<div class="bk-cta">
      ${b.title ? `<h3>${esc(b.title)}</h3>` : ''}
      ${b.text ? `<p>${sanitizeRich(b.text)}</p>` : ''}
      ${b.btnText ? `<a class="btn btn-gold btn-lg" href="${esc(b.btnUrl || '/contact#quote')}">${esc(b.btnText)}</a>` : ''}
    </div>`;
  },

  /* ----- تنبيه ملوّن ----- */
  notice(b) {
    const kind = ['info', 'success', 'warn', 'tip'].includes(b.kind) ? b.kind : 'info';
    const marks = { info: 'ℹ', success: '✓', warn: '⚠', tip: '💡' };
    if (!b.text) return '';
    return `<div class="bk-notice bk-${kind}">
      <span class="bk-notice-i" aria-hidden="true">${marks[kind]}</span>
      <div>${b.title ? `<strong>${esc(b.title)}</strong>` : ''}${sanitizeRich(b.text)}</div>
    </div>`;
  },

  /* ----- أسئلة شائعة (أكورديون) ----- */
  faq(b) {
    const items = (b.items || []).filter((x) => x && x.q);
    if (!items.length) return '';
    return `<div class="bk-faq">
      ${b.title ? `<h2>${esc(b.title)}</h2>` : ''}
      ${items.map((x) => `<details class="bk-faq-item">
        <summary>${esc(x.q)}</summary>
        <div class="bk-faq-a">${sanitizeRich(x.a || '')}</div>
      </details>`).join('')}
    </div>`;
  },

  /* ----- جدول بسيط ----- */
  table(b) {
    const rows = (b.rows || []).filter((r) => r && r.length);
    if (!rows.length) return '';
    const head = b.header ? rows[0] : null;
    const body = b.header ? rows.slice(1) : rows;
    return `<div class="bk-table-wrap"><table class="bk-table">
      ${head ? `<thead><tr>${head.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead>` : ''}
      <tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>`;
  },

  /* ----- فيديو يوتيوب (تحميل كسول بصورة مصغّرة = أداء أفضل) ----- */
  video(b) {
    const id = ytId(b.url || '');
    if (!id) return '';
    return `<div class="bk-video" data-yt="${esc(id)}">
      <img src="https://i.ytimg.com/vi/${esc(id)}/hqdefault.jpg" alt="${esc(b.caption || 'فيديو')}" loading="lazy">
      <button type="button" class="bk-play" aria-label="تشغيل الفيديو">▶</button>
    </div>${b.caption ? `<p class="bk-vcap">${esc(b.caption)}</p>` : ''}`;
  },

  /* ----- فاصل ----- */
  divider() { return '<hr class="bk-hr">'; },

  /* ----- حاسبة الكمية (تُحقن من الخارج) ----- */
  calculator() { return '<!--CALC-->'; },

  /* ----- كود HTML خام (للمتقدمين) ----- */
  html(b) { return b.code || ''; },
};

/* =============================================================
 *  الدالة الرئيسية
 * ============================================================= */

/**
 * يحوّل مصفوفة البلوكات إلى HTML.
 * @param {string|Array} blocks - JSON نصي أو مصفوفة
 * @param {string} fallbackHtml - محتوى body القديم إن لم توجد بلوكات
 */
function renderBlocks(blocks, fallbackHtml = '') {
  let arr = blocks;
  if (typeof arr === 'string') {
    if (!arr.trim()) return fallbackHtml;
    try { arr = JSON.parse(arr); } catch { return fallbackHtml; }
  }
  if (!Array.isArray(arr) || !arr.length) return fallbackHtml;

  /* تمريرة أولى: نجمع كل العناوين ونولّد معرّفاتها الفريدة.
     نفعل هذا قبل العرض حتى يعرف جدول المحتويات العناوين التي بعده أيضاً. */
  const headings = [];
  const ids = new Map();
  const used = new Set();
  arr.forEach((b, i) => {
    if (b && b.type === 'heading' && b.text) {
      let id = slugId(b.text, i);
      // ضمان عدم تكرار المعرّف إن تشابه عنوانان
      let n = 2, base = id;
      while (used.has(id)) id = `${base}-${n++}`;
      used.add(id);
      ids.set(b, id);
      headings.push({ id, text: String(b.text), level: ['h2','h3','h4'].includes(b.level) ? b.level : 'h2' });
    }
  });
  const ctx = { headings, ids };

  /* تمريرة ثانية: العرض الفعلي */
  return arr
    .map((b) => {
      const fn = renderers[b && b.type];
      try { return fn ? fn(b, ctx) : ''; } catch { return ''; }
    })
    .filter(Boolean)
    .join('\n');
}

/** هل يحتوي المحتوى على بلوك الحاسبة؟ (لتحميل ملف الحاسبة عند الحاجة فقط) */
function hasCalc(blocks) {
  if (typeof blocks === 'string') {
    if (!blocks.trim()) return false;
    try { blocks = JSON.parse(blocks); } catch { return false; }
  }
  return Array.isArray(blocks) && blocks.some((b) => b && b.type === 'calculator');
}

/** يستخرج بيانات الأسئلة الشائعة لبناء Schema.org (يحسّن الظهور في جوجل) */
function faqSchema(blocks) {
  let arr = blocks;
  if (typeof arr === 'string') {
    try { arr = JSON.parse(arr || '[]'); } catch { return null; }
  }
  if (!Array.isArray(arr)) return null;
  const items = [];
  arr.forEach((b) => {
    if (b && b.type === 'faq') {
      (b.items || []).forEach((x) => {
        if (x && x.q && x.a) {
          items.push({
            '@type': 'Question',
            name: String(x.q),
            acceptedAnswer: { '@type': 'Answer', text: String(x.a).replace(/<[^>]*>/g, '') },
          });
        }
      });
    }
  });
  return items.length ? { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items } : null;
}

module.exports = { renderBlocks, hasCalc, faqSchema, sanitizeRich, esc, slugId };
