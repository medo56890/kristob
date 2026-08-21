/* =================================================================
   blocks.js — محرر البلوكات (واجهة لوحة التحكم)
   -----------------------------------------------------------------
   محرر بصري على نمط ووردبريس الكلاسيكي، بدون أي مكتبة خارجية.
   المحتوى يُخزَّن كـ JSON في حقل مخفي يُرسل مع النموذج.
   ================================================================= */
(function () {
  'use strict';

  var root = document.getElementById('blockEditor');
  if (!root) return;

  var store = document.getElementById('blocksData'); // الحقل المخفي
  var list  = root.querySelector('.be-list');
  var uid   = 0;

  /* ---------------------------------------------------------------
   *  تعريف أنواع البلوكات
   *  fields: وصف الحقول التي تظهر داخل البلوك في المحرر
   * --------------------------------------------------------------- */
  var TYPES = {
    heading: {
      name: 'عنوان', icon: 'H', color: '#0d5b7d',
      make: function () { return { type: 'heading', level: 'h2', text: '' }; },
      fields: [
        { k: 'level', t: 'select', label: 'المستوى',
          opts: [['h2', 'عنوان رئيسي H2'], ['h3', 'عنوان فرعي H3'], ['h4', 'عنوان صغير H4']] },
        { k: 'text', t: 'text', label: 'نص العنوان', ph: 'اكتب العنوان هنا…', big: true },
      ],
    },
    paragraph: {
      name: 'فقرة', icon: '¶', color: '#2f9fc9',
      make: function () { return { type: 'paragraph', text: '', lead: false }; },
      fields: [
        { k: 'text', t: 'rich', label: 'النص', ph: 'اكتب الفقرة… يمكنك تحديد النص وتنسيقه' },
        { k: 'lead', t: 'check', label: 'فقرة تمهيدية (خط أكبر)' },
      ],
    },
    list: {
      name: 'قائمة', icon: '☰', color: '#22b8a6',
      make: function () { return { type: 'list', ordered: false, items: [''] }; },
      fields: [
        { k: 'ordered', t: 'check', label: 'قائمة مرقّمة (1، 2، 3)' },
        { k: 'items', t: 'lines', label: 'العناصر', ph: 'عنصر في كل سطر' },
      ],
    },
    image: {
      name: 'صورة', icon: '🖼', color: '#f0a04b',
      make: function () { return { type: 'image', url: '', alt: '', caption: '' }; },
      fields: [
        { k: 'url', t: 'image', label: 'الصورة' },
        { k: 'alt', t: 'text', label: 'النص البديل (مهم للسيو)', ph: 'وصف مختصر لمحتوى الصورة' },
        { k: 'caption', t: 'text', label: 'تعليق أسفل الصورة (اختياري)' },
      ],
    },
    gallery: {
      name: 'معرض صور', icon: '▦', color: '#d9832c',
      make: function () { return { type: 'gallery', images: [] }; },
      fields: [{ k: 'images', t: 'images', label: 'الصور' }],
    },
    quote: {
      name: 'اقتباس', icon: '❝', color: '#7a5cb8',
      make: function () { return { type: 'quote', text: '', cite: '' }; },
      fields: [
        { k: 'text', t: 'rich', label: 'نص الاقتباس' },
        { k: 'cite', t: 'text', label: 'المصدر (اختياري)' },
      ],
    },
    notice: {
      name: 'تنبيه', icon: '!', color: '#e0574f',
      make: function () { return { type: 'notice', kind: 'tip', title: '', text: '' }; },
      fields: [
        { k: 'kind', t: 'select', label: 'النوع',
          opts: [['tip', '💡 نصيحة'], ['info', 'ℹ معلومة'], ['success', '✓ ملاحظة إيجابية'], ['warn', '⚠ تحذير']] },
        { k: 'title', t: 'text', label: 'العنوان (اختياري)' },
        { k: 'text', t: 'rich', label: 'النص' },
      ],
    },
    faq: {
      name: 'أسئلة شائعة', icon: '؟', color: '#17a294',
      make: function () { return { type: 'faq', title: 'أسئلة شائعة', items: [{ q: '', a: '' }] }; },
      fields: [
        { k: 'title', t: 'text', label: 'عنوان القسم' },
        { k: 'items', t: 'qa', label: 'الأسئلة والأجوبة' },
      ],
    },
    cta: {
      name: 'دعوة للتواصل', icon: '➤', color: '#c25252',
      make: function () {
        return { type: 'cta', title: 'هل تحتاج تنفيذاً احترافياً؟', text: 'فريقنا جاهز للمعاينة المجانية.',
                 btnText: 'اطلب عرض سعر', btnUrl: '/contact#quote' };
      },
      fields: [
        { k: 'title', t: 'text', label: 'العنوان' },
        { k: 'text', t: 'rich', label: 'النص' },
        { k: 'btnText', t: 'text', label: 'نص الزر' },
        { k: 'btnUrl', t: 'text', label: 'رابط الزر', dir: 'ltr' },
      ],
    },
    table: {
      name: 'جدول', icon: '⊞', color: '#5d7a8c',
      make: function () { return { type: 'table', header: true, rows: [['', ''], ['', '']] }; },
      fields: [
        { k: 'header', t: 'check', label: 'الصف الأول عناوين' },
        { k: 'rows', t: 'grid', label: 'بيانات الجدول' },
      ],
    },
    video: {
      name: 'فيديو يوتيوب', icon: '▶', color: '#dc3b3b',
      make: function () { return { type: 'video', url: '', caption: '' }; },
      fields: [
        { k: 'url', t: 'text', label: 'رابط الفيديو', ph: 'https://youtube.com/watch?v=…', dir: 'ltr' },
        { k: 'caption', t: 'text', label: 'تعليق (اختياري)' },
      ],
    },
    calculator: {
      name: 'حاسبة الكمية', icon: '🖩', color: '#0d5b7d',
      make: function () { return { type: 'calculator' }; },
      fields: [],
      note: 'ستظهر حاسبة كمية الطوب الكاملة في هذا الموضع من الصفحة.',
    },
    toc: {
      name: 'جدول المحتويات', icon: '☷', color: '#1f83ad',
      make: function () {
        return { type: 'toc', title: 'محتويات المقال', collapsible: true, numbered: true, deep: false };
      },
      fields: [
        { k: 'title', t: 'text', label: 'العنوان' },
        { k: 'numbered', t: 'check', label: 'ترقيم البنود (1، 2، 3)' },
        { k: 'collapsible', t: 'check', label: 'قابل للطي' },
        { k: 'deep', t: 'check', label: 'تضمين العناوين الصغيرة (H4)' },
      ],
      note: 'يُبنى تلقائياً من عناوين الصفحة (H2 و H3). ضعه عادةً بعد الفقرة التمهيدية الأولى.',
    },
    divider: {
      name: 'فاصل', icon: '—', color: '#9ab8c8',
      make: function () { return { type: 'divider' }; },
      fields: [], note: 'خط فاصل أفقي.',
    },
    html: {
      name: 'كود HTML', icon: '</>', color: '#444',
      make: function () { return { type: 'html', code: '' }; },
      fields: [{ k: 'code', t: 'code', label: 'الكود', ph: '<div>…</div>' }],
      note: 'للمتقدمين فقط — يُدرَج كما هو دون تعديل.',
    },
  };

  var ORDER = ['heading', 'paragraph', 'list', 'toc', 'image', 'gallery', 'quote',
               'notice', 'faq', 'table', 'cta', 'video', 'calculator', 'divider', 'html'];

  /* ---------------------------------------------------------------
   *  أدوات مساعدة
   * --------------------------------------------------------------- */
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function escAttr(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ---------------------------------------------------------------
   *  بناء حقل داخل البلوك
   * --------------------------------------------------------------- */
  function buildField(f, data, onChange) {
    var wrap = el('div', 'be-f' + (f.big ? ' be-f-big' : ''));
    if (f.t !== 'check') wrap.appendChild(el('label', 'be-lb', f.label));

    var input;

    switch (f.t) {
      /* --- نص عادي --- */
      case 'text':
        input = el('input', 'be-in' + (f.big ? ' be-in-big' : ''));
        input.value = data[f.k] || '';
        if (f.ph) input.placeholder = f.ph;
        if (f.dir) input.dir = f.dir;
        input.addEventListener('input', function () { data[f.k] = input.value; onChange(); });
        wrap.appendChild(input);
        break;

      /* --- نص منسّق (contenteditable مع شريط أدوات) --- */
      case 'rich':
        var bar = el('div', 'be-rt-bar');
        [['bold', 'ع', 'عريض'], ['italic', 'م', 'مائل'], ['underline', 'ت', 'تسطير'], ['link', '🔗', 'رابط']]
          .forEach(function (b) {
            var btn = el('button', 'be-rt-b', b[1]);
            btn.type = 'button'; btn.title = b[2];
            btn.addEventListener('mousedown', function (e) { e.preventDefault(); }); // حفظ التحديد
            btn.addEventListener('click', function () {
              if (b[0] === 'link') {
                var u = prompt('أدخل الرابط:', 'https://');
                if (u) document.execCommand('createLink', false, u);
              } else document.execCommand(b[0], false, null);
              ed.focus();
              data[f.k] = ed.innerHTML; onChange();
            });
            bar.appendChild(btn);
          });
        wrap.appendChild(bar);

        var ed = el('div', 'be-rt');
        ed.contentEditable = 'true';
        ed.innerHTML = data[f.k] || '';
        ed.dataset.ph = f.ph || '';
        ed.addEventListener('input', function () { data[f.k] = ed.innerHTML; onChange(); });
        // اللصق كنص عادي فقط — يمنع دخول HTML فوضوي من Word أو المواقع
        ed.addEventListener('paste', function (e) {
          e.preventDefault();
          var t = (e.clipboardData || window.clipboardData).getData('text/plain');
          document.execCommand('insertText', false, t);
        });
        wrap.appendChild(ed);
        break;

      /* --- كود --- */
      case 'code':
        input = el('textarea', 'be-in be-code');
        input.rows = 6; input.value = data[f.k] || ''; input.dir = 'ltr';
        if (f.ph) input.placeholder = f.ph;
        input.addEventListener('input', function () { data[f.k] = input.value; onChange(); });
        wrap.appendChild(input);
        break;

      /* --- قائمة اختيار --- */
      case 'select':
        input = el('select', 'be-in');
        f.opts.forEach(function (o) {
          var op = el('option', null, o[1]); op.value = o[0];
          if (String(data[f.k]) === o[0]) op.selected = true;
          input.appendChild(op);
        });
        input.addEventListener('change', function () { data[f.k] = input.value; onChange(); });
        wrap.appendChild(input);
        break;

      /* --- مربع اختيار --- */
      case 'check':
        var lb = el('label', 'be-chk');
        input = el('input'); input.type = 'checkbox'; input.checked = !!data[f.k];
        input.addEventListener('change', function () { data[f.k] = input.checked; onChange(); });
        lb.appendChild(input); lb.appendChild(el('span', null, f.label));
        wrap.appendChild(lb);
        break;

      /* --- أسطر متعددة (عناصر القائمة) --- */
      case 'lines':
        input = el('textarea', 'be-in');
        input.rows = Math.max(3, (data[f.k] || []).length + 1);
        input.value = (data[f.k] || []).join('\n');
        if (f.ph) input.placeholder = f.ph;
        input.addEventListener('input', function () {
          data[f.k] = input.value.split('\n');
          onChange();
        });
        wrap.appendChild(input);
        break;

      /* --- صورة واحدة --- */
      case 'image':
        var row = el('div', 'be-img-row');
        input = el('input', 'be-in'); input.value = data[f.k] || '';
        input.placeholder = '/uploads/example.jpg'; input.dir = 'ltr';
        var up = el('label', 'be-up', 'رفع صورة');
        var file = el('input'); file.type = 'file'; file.accept = 'image/*'; file.hidden = true;
        up.appendChild(file);
        row.appendChild(input); row.appendChild(up);
        wrap.appendChild(row);

        var prev = el('img', 'be-prev');
        if (data[f.k]) prev.src = data[f.k]; else prev.style.display = 'none';
        wrap.appendChild(prev);

        var sync = function (v) {
          data[f.k] = v; input.value = v;
          prev.src = v; prev.style.display = v ? 'block' : 'none';
          onChange();
        };
        input.addEventListener('input', function () { sync(input.value); });
        file.addEventListener('change', function () {
          uploadFile(file.files[0], up, function (url) { sync(url); });
        });
        break;

      /* --- صور متعددة --- */
      case 'images':
        var grid = el('div', 'be-imgs');
        var addBtn = el('label', 'be-up be-up-block', '＋ إضافة صور');
        var multi = el('input'); multi.type = 'file'; multi.accept = 'image/*'; multi.multiple = true; multi.hidden = true;
        addBtn.appendChild(multi);

        var drawImgs = function () {
          grid.innerHTML = '';
          (data[f.k] || []).forEach(function (u, i) {
            var c = el('div', 'be-imgc');
            c.innerHTML = '<img src="' + escAttr(u) + '" alt="">' +
              '<button type="button" class="be-imgx" title="حذف">✕</button>';
            c.querySelector('.be-imgx').addEventListener('click', function () {
              data[f.k].splice(i, 1); drawImgs(); onChange();
            });
            grid.appendChild(c);
          });
        };
        drawImgs();
        multi.addEventListener('change', function () {
          var files = Array.prototype.slice.call(multi.files);
          var done = 0;
          files.forEach(function (fl) {
            uploadFile(fl, addBtn, function (url) {
              data[f.k] = data[f.k] || []; data[f.k].push(url);
              if (++done === files.length) { drawImgs(); onChange(); }
            });
          });
        });
        wrap.appendChild(grid); wrap.appendChild(addBtn);
        break;

      /* --- أسئلة وأجوبة --- */
      case 'qa':
        var qaBox = el('div', 'be-qa');
        var drawQa = function () {
          qaBox.innerHTML = '';
          (data[f.k] || []).forEach(function (it, i) {
            var r = el('div', 'be-qa-row');
            var q = el('input', 'be-in'); q.value = it.q || ''; q.placeholder = 'السؤال…';
            var a = el('textarea', 'be-in'); a.rows = 2; a.value = it.a || ''; a.placeholder = 'الإجابة…';
            var x = el('button', 'be-mini be-mini-x', '✕'); x.type = 'button'; x.title = 'حذف السؤال';
            q.addEventListener('input', function () { it.q = q.value; onChange(); });
            a.addEventListener('input', function () { it.a = a.value; onChange(); });
            x.addEventListener('click', function () { data[f.k].splice(i, 1); drawQa(); onChange(); });
            r.appendChild(q); r.appendChild(a); r.appendChild(x);
            qaBox.appendChild(r);
          });
          var add = el('button', 'be-mini be-mini-add', '＋ سؤال جديد');
          add.type = 'button';
          add.addEventListener('click', function () {
            data[f.k] = data[f.k] || []; data[f.k].push({ q: '', a: '' }); drawQa(); onChange();
          });
          qaBox.appendChild(add);
        };
        drawQa();
        wrap.appendChild(qaBox);
        break;

      /* --- شبكة جدول --- */
      case 'grid':
        var gBox = el('div', 'be-grid');
        var drawGrid = function () {
          gBox.innerHTML = '';
          var tbl = el('table', 'be-gtable');
          (data[f.k] || []).forEach(function (row, ri) {
            var tr = el('tr');
            row.forEach(function (cell, ci) {
              var td = el('td');
              var inp = el('input', 'be-in');
              inp.value = cell || '';
              inp.addEventListener('input', function () { data[f.k][ri][ci] = inp.value; onChange(); });
              td.appendChild(inp); tr.appendChild(td);
            });
            var td2 = el('td', 'be-gx');
            var rx = el('button', 'be-mini be-mini-x', '✕'); rx.type = 'button'; rx.title = 'حذف الصف';
            rx.addEventListener('click', function () { data[f.k].splice(ri, 1); drawGrid(); onChange(); });
            td2.appendChild(rx); tr.appendChild(td2);
            tbl.appendChild(tr);
          });
          gBox.appendChild(tbl);

          var bar2 = el('div', 'be-gbar');
          var ar = el('button', 'be-mini be-mini-add', '＋ صف'); ar.type = 'button';
          ar.addEventListener('click', function () {
            var cols = (data[f.k][0] || ['']).length;
            data[f.k].push(new Array(cols).fill('')); drawGrid(); onChange();
          });
          var ac = el('button', 'be-mini be-mini-add', '＋ عمود'); ac.type = 'button';
          ac.addEventListener('click', function () {
            data[f.k].forEach(function (r) { r.push(''); }); drawGrid(); onChange();
          });
          var rc = el('button', 'be-mini', '− عمود'); rc.type = 'button';
          rc.addEventListener('click', function () {
            if ((data[f.k][0] || []).length > 1) {
              data[f.k].forEach(function (r) { r.pop(); }); drawGrid(); onChange();
            }
          });
          bar2.appendChild(ar); bar2.appendChild(ac); bar2.appendChild(rc);
          gBox.appendChild(bar2);
        };
        drawGrid();
        wrap.appendChild(gBox);
        break;
    }
    return wrap;
  }

  /* ---------------------------------------------------------------
   *  رفع ملف إلى الخادم
   * --------------------------------------------------------------- */
  function uploadFile(file, labelEl, cb) {
    if (!file) return;
    var original = labelEl.childNodes[0].nodeValue;
    labelEl.childNodes[0].nodeValue = 'جارٍ الرفع…';
    var fd = new FormData();
    fd.append('file', file);
    var csrf = document.querySelector('input[name="_csrf"]');
    if (csrf) fd.append('_csrf', csrf.value);
    fetch('/admin/upload', { method: 'POST', body: fd })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d.url) cb(d.url); else alert('فشل الرفع: ' + (d.error || 'خطأ'));
      })
      .catch(function () { alert('تعذر رفع الصورة.'); })
      .finally(function () { labelEl.childNodes[0].nodeValue = original; });
  }

  /* ---------------------------------------------------------------
   *  بناء بطاقة بلوك
   * --------------------------------------------------------------- */
  function buildBlock(data) {
    var def = TYPES[data.type];
    if (!def) return null;
    var id = 'bk' + (++uid);

    var card = el('div', 'be-block');
    card.dataset.id = id;
    card.draggable = false;

    /* الرأس */
    var head = el('div', 'be-head');
    head.innerHTML =
      '<span class="be-drag" title="اسحب لإعادة الترتيب">⠿</span>' +
      '<span class="be-badge" style="background:' + def.color + '">' + def.icon + '</span>' +
      '<b class="be-name">' + def.name + '</b>' +
      '<span class="be-peek"></span>' +
      '<span class="be-acts">' +
        '<button type="button" class="be-b" data-a="up"   title="تحريك لأعلى">▲</button>' +
        '<button type="button" class="be-b" data-a="down" title="تحريك لأسفل">▼</button>' +
        '<button type="button" class="be-b" data-a="dup"  title="تكرار">⧉</button>' +
        '<button type="button" class="be-b be-b-x" data-a="del" title="حذف">✕</button>' +
        '<button type="button" class="be-b be-b-t" data-a="fold" title="طي / فتح">▾</button>' +
      '</span>';
    card.appendChild(head);

    /* الجسم */
    var body = el('div', 'be-body');
    if (def.note) body.appendChild(el('p', 'be-note', def.note));

    var peek = head.querySelector('.be-peek');
    var updatePeek = function () {
      var t = data.text || data.title || data.url || data.code ||
              (data.items && data.items.length ? (data.items[0].q || data.items[0]) : '');
      t = String(t || '').replace(/<[^>]*>/g, '').trim();
      peek.textContent = t ? (t.length > 45 ? t.slice(0, 45) + '…' : t) : '';
    };

    var onChange = function () { updatePeek(); save(); };
    def.fields.forEach(function (f) { body.appendChild(buildField(f, data, onChange)); });
    card.appendChild(body);
    updatePeek();

    card._data = data;

    /* أزرار الرأس */
    head.addEventListener('click', function (e) {
      var b = e.target.closest('.be-b');
      if (!b) return;
      var a = b.dataset.a;
      if (a === 'up' && card.previousElementSibling)
        list.insertBefore(card, card.previousElementSibling);
      else if (a === 'down' && card.nextElementSibling)
        list.insertBefore(card.nextElementSibling, card);
      else if (a === 'dup') {
        var copy = JSON.parse(JSON.stringify(card._data));
        var n = buildBlock(copy);
        list.insertBefore(n, card.nextElementSibling);
      } else if (a === 'del') {
        if (confirm('حذف هذا البلوك؟')) card.remove();
      } else if (a === 'fold') {
        card.classList.toggle('folded');
      }
      save();
    });

    /* السحب لإعادة الترتيب */
    var handle = head.querySelector('.be-drag');
    handle.addEventListener('mousedown', function () { card.draggable = true; });
    card.addEventListener('dragstart', function (e) {
      card.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
      try { e.dataTransfer.setData('text/plain', id); } catch (err) {}
    });
    card.addEventListener('dragend', function () {
      card.classList.remove('dragging');
      card.draggable = false;
      save();
    });

    return card;
  }

  /* السحب فوق القائمة: نحدد موضع الإفلات */
  list.addEventListener('dragover', function (e) {
    e.preventDefault();
    var dragging = list.querySelector('.dragging');
    if (!dragging) return;
    var after = null;
    var cards = Array.prototype.slice.call(list.querySelectorAll('.be-block:not(.dragging)'));
    for (var i = 0; i < cards.length; i++) {
      var box = cards[i].getBoundingClientRect();
      if (e.clientY < box.top + box.height / 2) { after = cards[i]; break; }
    }
    if (after) list.insertBefore(dragging, after);
    else list.appendChild(dragging);
  });

  /* ---------------------------------------------------------------
   *  الحفظ إلى الحقل المخفي
   * --------------------------------------------------------------- */
  function save() {
    var out = [];
    list.querySelectorAll('.be-block').forEach(function (c) {
      if (c._data) out.push(c._data);
    });
    store.value = JSON.stringify(out);
    var counter = root.querySelector('.be-count');
    if (counter) counter.textContent = out.length + ' بلوك';
  }

  /* ---------------------------------------------------------------
   *  لوحة إضافة بلوك
   * --------------------------------------------------------------- */
  function buildPicker() {
    var pk = el('div', 'be-picker');
    ORDER.forEach(function (k) {
      var d = TYPES[k];
      var b = el('button', 'be-pick');
      b.type = 'button';
      b.innerHTML = '<span class="be-pi" style="background:' + d.color + '">' + d.icon + '</span>' +
                    '<span>' + d.name + '</span>';
      b.addEventListener('click', function () {
        var card = buildBlock(d.make());
        list.appendChild(card);
        pk.classList.remove('open');
        save();
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        var first = card.querySelector('.be-in, .be-rt');
        if (first) first.focus();
      });
      pk.appendChild(b);
    });
    return pk;
  }

  /* ---------------------------------------------------------------
   *  التهيئة
   * --------------------------------------------------------------- */
  var picker = buildPicker();
  root.querySelector('.be-add-wrap').appendChild(picker);
  root.querySelector('.be-add').addEventListener('click', function () {
    picker.classList.toggle('open');
  });

  // تحميل المحتوى الموجود
  var initial = [];
  try { initial = JSON.parse(store.value || '[]'); } catch (e) { initial = []; }
  if (Array.isArray(initial)) {
    initial.forEach(function (b) {
      var c = buildBlock(b);
      if (c) list.appendChild(c);
    });
  }
  save();

  /* زر تحويل المحتوى القديم إلى بلوكات */
  var conv = document.getElementById('beConvert');
  if (conv) {
    conv.addEventListener('click', function () {
      var legacy = document.getElementById('legacyBody');
      if (!legacy || !legacy.value.trim()) return alert('لا يوجد محتوى قديم لتحويله.');
      if (!confirm('سيتم تحويل المحتوى القديم إلى بلوكات. متابعة؟')) return;
      htmlToBlocks(legacy.value).forEach(function (b) {
        var c = buildBlock(b);
        if (c) list.appendChild(c);
      });
      save();
      alert('تم التحويل. راجع البلوكات ثم احفظ.');
    });
  }

  /** تحويل HTML قديم إلى بلوكات (تحليل مبسّط) */
  function htmlToBlocks(html) {
    var tmp = document.createElement('div');
    tmp.innerHTML = html;
    var out = [];
    Array.prototype.forEach.call(tmp.children, function (n) {
      var tag = n.tagName.toLowerCase();
      if (/^h[2-4]$/.test(tag)) out.push({ type: 'heading', level: tag, text: n.textContent.trim() });
      else if (tag === 'p') out.push({ type: 'paragraph', text: n.innerHTML.trim() });
      else if (tag === 'ul' || tag === 'ol')
        out.push({ type: 'list', ordered: tag === 'ol',
          items: Array.prototype.map.call(n.querySelectorAll('li'), function (li) { return li.innerHTML.trim(); }) });
      else if (tag === 'blockquote') out.push({ type: 'quote', text: n.innerHTML.trim() });
      else if (tag === 'hr') out.push({ type: 'divider' });
      else if (tag === 'img') out.push({ type: 'image', url: n.getAttribute('src'), alt: n.getAttribute('alt') || '' });
      else if (n.innerHTML.trim()) out.push({ type: 'html', code: n.outerHTML });
    });
    return out;
  }

  // ضمان الحفظ قبل إرسال النموذج
  var form = root.closest('form');
  if (form) form.addEventListener('submit', save);
})();
