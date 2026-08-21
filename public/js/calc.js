/* =================================================================
   calc.js — حاسبة كمية الطوب الزجاجي
   -----------------------------------------------------------------
   المنطق الهندسي:
     الوحدة المرجعية داخلياً هي الميلليمتر (لتفادي أخطاء الكسور).
     مقاس الخانة = مقاس الطوبة + سماكة فاصل المونة.
     عدد الأعمدة = ⌈عرض الحائط ÷ خانة⌉
     عدد الصفوف  = ⌈ارتفاع الحائط ÷ خانة⌉
     العدد الصافي = (أعمدة × صفوف) − طوب الفتحات (أبواب/شبابيك)
     العدد النهائي = ⌈العدد الصافي × (1 + نسبة الفاقد)⌉
   ================================================================= */
(function () {
  'use strict';

  var root = document.getElementById('brickCalc');
  if (!root) return;

  /* ---------- معاملات التحويل إلى ملليمتر ---------- */
  var TO_MM = { m: 1000, cm: 10, mm: 1 };

  /* ---------- مقاسات الطوب المتاحة في السوق المصري ---------- */
  var SIZES = {
    '19x19': { w: 190, h: 190, label: '19 × 19 × 8 سم (الأكثر انتشاراً)' },
    '24x24': { w: 240, h: 240, label: '24 × 24 × 8 سم' },
    '19x9':  { w: 190, h: 90,  label: '19 × 9 × 8 سم (مستطيل)' },
    custom:  { w: 0,   h: 0,   label: 'مقاس مخصص' },
  };

  var wallsBox = root.querySelector('#wallsBox');
  var outBox   = root.querySelector('#calcOut');
  var wallSeq  = 0;

  /* ---------- قوالب HTML ---------- */

  /** حقل قياس برقم + وحدة قياس مستقلة */
  function dimField(label, cls, val, unit) {
    return '<div class="cfield"><label>' + label + '</label><div class="unit-row">' +
      '<input type="number" class="' + cls + '" min="0" step="any" value="' + val + '" placeholder="0">' +
      '<select class="' + cls + '-u">' +
        '<option value="m"' + (unit === 'm' ? ' selected' : '') + '>متر</option>' +
        '<option value="cm"' + (unit === 'cm' ? ' selected' : '') + '>سم</option>' +
        '<option value="mm"' + (unit === 'mm' ? ' selected' : '') + '>مم</option>' +
      '</select></div></div>';
  }

  /** بطاقة حائط كاملة */
  function wallTemplate(n) {
    return '' +
    '<div class="wall-head">' +
      '<b>الحائط رقم ' + n + '</b>' +
      '<button type="button" class="btn-open add-open" title="خصم باب أو شباك من هذا الحائط">' +
        '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" ' +
        'stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>' +
        '<span>فتحة (باب / شباك)</span>' +
      '</button>' +
      '<button type="button" class="icon-btn del del-wall" title="حذف هذا الحائط" aria-label="حذف هذا الحائط">✕</button>' +
    '</div>' +
    '<div class="wall-body">' +
      '<div class="wall-dims">' +
        dimField('عرض الحائط', 'w', '', 'm') +
        dimField('ارتفاع الحائط', 'h', '', 'm') +
      '</div>' +
      '<div class="openings" hidden>' +
        '<span class="openings-t">الفتحات المستقطعة من الحائط:</span>' +
        '<div class="op-list"></div>' +
      '</div>' +
    '</div>';
  }

  /** صف فتحة (باب / شباك) */
  function openingTemplate() {
    return '' +
    '<div class="cfield"><label>النوع</label><select class="op-type">' +
      '<option value="باب">باب</option>' +
      '<option value="شباك">شباك</option>' +
      '<option value="فتحة">فتحة أخرى</option>' +
    '</select></div>' +
    dimField('العرض', 'ow', '', 'm') +
    dimField('الارتفاع', 'oh', '', 'm') +
    '<div class="op-del"><button type="button" class="icon-btn del del-open" ' +
      'title="حذف هذه الفتحة" aria-label="حذف هذه الفتحة">✕</button></div>';
  }

  /* ---------- بناء العناصر ---------- */

  function addWall() {
    var el = document.createElement('div');
    el.className = 'wall';
    el.innerHTML = wallTemplate(++wallSeq);
    wallsBox.appendChild(el);
    renumber();
  }

  function addOpening(wallEl) {
    var wrap = wallEl.querySelector('.openings');
    var row = document.createElement('div');
    row.className = 'opening';
    row.innerHTML = openingTemplate();
    wrap.querySelector('.op-list').appendChild(row);
    wrap.hidden = false;
  }

  /** إعادة ترقيم الحوائط بعد أي حذف */
  function renumber() {
    var walls = wallsBox.querySelectorAll('.wall');
    walls.forEach(function (w, i) {
      w.querySelector('.wall-head b').textContent = 'الحائط رقم ' + (i + 1);
      // زر حذف الحائط يختفي إذا بقي حائط واحد فقط
      w.querySelector('.del-wall').style.visibility = walls.length > 1 ? 'visible' : 'hidden';
    });
    wallSeq = walls.length;
  }

  /* ---------- قراءة القيم ---------- */

  /** يقرأ قيمة حقل قياس ويحوّلها إلى ملليمتر */
  function readMm(scope, cls) {
    var v = parseFloat(scope.querySelector('.' + cls).value);
    var u = scope.querySelector('.' + cls + '-u').value;
    if (!isFinite(v) || v <= 0) return 0;
    return v * TO_MM[u];
  }

  /** مقاس الطوبة المختار بالملليمتر */
  function blockSize() {
    var key = root.querySelector('#blockSize').value;
    if (key === 'custom') {
      return {
        w: parseFloat(root.querySelector('#cbw').value) * 10 || 0, // مدخل بالسنتيمتر
        h: parseFloat(root.querySelector('#cbh').value) * 10 || 0,
        label: 'مقاس مخصص',
      };
    }
    return SIZES[key];
  }

  /* ---------- الحساب ---------- */

  function calculate() {
    var blk = blockSize();
    var joint = parseFloat(root.querySelector('#joint').value) || 0; // سماكة الفاصل بالمم
    var waste = parseFloat(root.querySelector('#waste').value) || 0; // نسبة الفاقد %

    if (!blk.w || !blk.h) return showError('يرجى إدخال مقاس الطوبة المخصص بشكل صحيح.');

    // مقاس الخانة الواحدة شاملاً فاصل المونة
    var cellW = blk.w + joint;
    var cellH = blk.h + joint;

    var totals = { net: 0, area: 0, openArea: 0, openBricks: 0 };
    var rows = [];
    var valid = false;

    wallsBox.querySelectorAll('.wall').forEach(function (wEl, i) {
      var W = readMm(wEl, 'w');
      var H = readMm(wEl, 'h');
      if (!W || !H) return;
      valid = true;

      // المقاس الاسمي للطوبة (19 سم) مصمم أصلاً على وحدة 20 سم شاملة الفاصل،
      // لذا نقسم مباشرة على مقاس الخانة دون إضافة فاصل زائد.
      var cols = Math.ceil(W / cellW);
      var rws  = Math.ceil(H / cellH);
      var gross = cols * rws;

      // خصم الفتحات
      var openBricks = 0, openArea = 0, openList = [];
      wEl.querySelectorAll('.opening').forEach(function (op) {
        var ow = readMm(op, 'ow');
        var oh = readMm(op, 'oh');
        if (!ow || !oh) return;
        // نخصم الطوب المحصور بالكامل داخل الفتحة فقط (تقدير متحفظ وآمن)
        var oc = Math.floor(ow / cellW);
        var or_ = Math.floor(oh / cellH);
        openBricks += oc * or_;
        openArea += (ow / 1000) * (oh / 1000);
        openList.push(op.querySelector('.op-type').value);
      });

      var net = Math.max(0, gross - openBricks);
      var area = (W / 1000) * (H / 1000);

      totals.net += net;
      totals.area += area;
      totals.openArea += openArea;
      totals.openBricks += openBricks;

      rows.push({
        n: i + 1, cols: cols, rows: rws, gross: gross, net: net,
        area: area - openArea, openings: openList.length,
      });
    });

    if (!valid) return showError('أدخل عرض وارتفاع حائط واحد على الأقل.');

    var withWaste = Math.ceil(totals.net * (1 + waste / 100));
    render({
      total: withWaste, net: totals.net,
      waste: withWaste - totals.net, wastePct: waste,
      area: totals.area - totals.openArea,
      openBricks: totals.openBricks,
      rows: rows, blk: blk, joint: joint,
    });
  }

  function showError(msg) {
    outBox.innerHTML = '<div class="calc-err">⚠ ' + msg + '</div>';
    outBox.hidden = false;
    outBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  /* ---------- عرض النتيجة ---------- */

  function render(r) {
    var perM2 = r.area > 0 ? (r.net / r.area).toFixed(1) : '—';

    var table = r.rows.length > 1
      ? '<div class="out-walls"><table><thead><tr>' +
          '<th>الحائط</th><th>المساحة</th><th>الأعمدة</th><th>الصفوف</th><th>العدد</th>' +
        '</tr></thead><tbody>' +
        r.rows.map(function (x) {
          return '<tr><td>رقم ' + x.n + '</td><td>' + x.area.toFixed(2) + ' م²</td>' +
            '<td>' + x.cols + '</td><td>' + x.rows + '</td><td><b>' + x.net + '</b></td></tr>';
        }).join('') + '</tbody></table></div>'
      : '';

    outBox.innerHTML =
      '<div class="out-main">' +
        '<span class="num">' + r.total.toLocaleString('ar-EG') + '</span>' +
        '<span class="lbl">طوبة زجاجية مطلوبة</span>' +
        '<div class="sub">' + r.blk.label + ' • فاصل مونة ' + r.joint + ' مم</div>' +
      '</div>' +
      '<div class="out-grid">' +
        '<div class="out-cell"><b>' + r.area.toFixed(2) + '</b><span>م² مساحة صافية</span></div>' +
        '<div class="out-cell"><b>' + r.net.toLocaleString('ar-EG') + '</b><span>العدد قبل الفاقد</span></div>' +
        '<div class="out-cell"><b>+' + r.waste.toLocaleString('ar-EG') + '</b><span>فاقد ' + r.wastePct + '%</span></div>' +
        '<div class="out-cell"><b>' + perM2 + '</b><span>طوبة / م²</span></div>' +
      '</div>' +
      table +
      (r.openBricks > 0
        ? '<div class="out-note">✓ تم خصم ' + r.openBricks + ' طوبة مقابل الفتحات المدخلة.</div>'
        : '') +
      '<div class="out-note">هذه نتيجة تقديرية دقيقة حسابياً. العدد النهائي قد يختلف قليلاً حسب ' +
      'استقامة الحائط وطريقة القص عند الأطراف. ننصح دائماً بشراء الفاقد المذكور.</div>' +
      '<div class="out-actions">' +
        '<a class="btn btn-gold" id="waBtn" target="_blank" rel="noopener">أرسل النتيجة واتساب</a>' +
        '<button type="button" class="btn btn-primary" id="quoteBtn">اطلب عرض سعر بهذه الكمية</button>' +
        '<button type="button" class="btn btn-outline" id="printBtn">طباعة النتيجة</button>' +
      '</div>';

    outBox.hidden = false;

    /* نص ملخّص يُستخدم في واتساب وفي طلب عرض السعر */
    var summary =
      'حساب كمية الطوب الزجاجي:\n' +
      '• العدد المطلوب: ' + r.total + ' طوبة (شامل فاقد ' + r.wastePct + '%)\n' +
      '• المساحة الصافية: ' + r.area.toFixed(2) + ' م²\n' +
      '• مقاس الطوبة: ' + r.blk.label + '\n' +
      '• عدد الحوائط: ' + r.rows.length;

    var wa = root.dataset.wa || '';
    var waBtn = outBox.querySelector('#waBtn');
    waBtn.href = 'https://wa.me/' + wa + '?text=' + encodeURIComponent(summary);

    outBox.querySelector('#printBtn').addEventListener('click', function () { window.print(); });

    outBox.querySelector('#quoteBtn').addEventListener('click', function () {
      // نمرر الملخص إلى نموذج طلب عرض السعر عبر التخزين المحلي
      try { sessionStorage.setItem('calcSummary', summary); } catch (e) {}
      window.location.href = '/contact?from=calc#quote';
    });

    outBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  /* ---------- ربط الأحداث ---------- */

  root.addEventListener('click', function (e) {
    var t = e.target;
    if (t.closest('#addWall'))  { addWall(); return; }
    if (t.closest('.add-open')) { addOpening(t.closest('.wall')); return; }
    if (t.closest('.del-wall')) {
      var w = t.closest('.wall');
      if (wallsBox.querySelectorAll('.wall').length > 1) { w.remove(); renumber(); }
      return;
    }
    if (t.closest('.del-open')) {
      var row = t.closest('.opening');
      var wrap = row.closest('.openings');
      row.remove();
      if (!wrap.querySelectorAll('.opening').length) wrap.hidden = true;
      return;
    }
    if (t.closest('#calcBtn')) { calculate(); return; }
    if (t.closest('#resetBtn')) {
      wallsBox.innerHTML = ''; wallSeq = 0; addWall();
      outBox.hidden = true; outBox.innerHTML = '';
      return;
    }
  });

  /* إظهار حقول المقاس المخصص عند اختياره */
  var sizeSel = root.querySelector('#blockSize');
  var customBox = root.querySelector('#customSize');
  sizeSel.addEventListener('change', function () {
    customBox.hidden = sizeSel.value !== 'custom';
  });

  /* تحديث قيمة شريط الفاقد لحظياً */
  var waste = root.querySelector('#waste');
  var wasteVal = root.querySelector('#wasteVal');
  waste.addEventListener('input', function () { wasteVal.textContent = waste.value + '%'; });

  /* حساب سريع بالضغط على Enter داخل أي حقل */
  root.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); calculate(); }
  });

  /* حائط واحد جاهز عند فتح الصفحة */
  addWall();
})();
