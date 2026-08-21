/* =================================================================
   admin.js — جافاسكريبت لوحة التحكم
   يضيف: رفع الصور، شريط أدوات المحرر، توليد الروابط تلقائياً
   ================================================================= */
(function () {
  'use strict';

  /* ---------- 1) رفع الصور من داخل النموذج ---------- */
  document.querySelectorAll('.uploader').forEach(function (input) {
    input.addEventListener('change', function () {
      var file = input.files[0];
      if (!file) return;
      var target = document.getElementById(input.dataset.target);
      var label = input.closest('.up-btn');
      var original = label.textContent;
      label.textContent = 'جارٍ الرفع...';

      var fd = new FormData();
      fd.append('file', file);
      // نرسل توكن CSRF المأخوذ من النموذج الحالي
      var csrf = document.querySelector('input[name="_csrf"]');
      if (csrf) fd.append('_csrf', csrf.value);

      fetch('/admin/upload', { method: 'POST', body: fd })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (d.url) {
            target.value = d.url;
            var prev = target.closest('.fld').querySelector('.img-prev');
            if (prev) { prev.src = d.url; prev.style.display = 'block'; }
          } else {
            alert('فشل الرفع: ' + (d.error || 'خطأ غير معروف'));
          }
        })
        .catch(function () { alert('تعذر رفع الصورة.'); })
        .finally(function () { label.textContent = original; });
    });
  });

  /* تحديث المعاينة عند لصق مسار يدوياً */
  document.querySelectorAll('.img-row input').forEach(function (inp) {
    inp.addEventListener('input', function () {
      var prev = inp.closest('.fld').querySelector('.img-prev');
      if (!prev) return;
      prev.src = inp.value;
      prev.style.display = inp.value ? 'block' : 'none';
    });
  });

  /* ---------- 2) شريط أدوات بسيط للمحرر ---------- */
  document.querySelectorAll('textarea.editor').forEach(function (ta) {
    var tools = [
      { t: 'عنوان H2', a: '<h2>', b: '</h2>' },
      { t: 'عنوان H3', a: '<h3>', b: '</h3>' },
      { t: 'فقرة',     a: '<p>',  b: '</p>' },
      { t: 'عريض',     a: '<strong>', b: '</strong>' },
      { t: 'قائمة',    a: '<ul>\n  <li>', b: '</li>\n</ul>' },
      { t: 'رابط',     a: '<a href="/">', b: '</a>' },
      { t: 'اقتباس',   a: '<blockquote>', b: '</blockquote>' },
      { t: 'صورة',     a: '<img src="/uploads/', b: '" alt="وصف الصورة">' },
    ];

    var bar = document.createElement('div');
    bar.className = 'ed-tools';
    tools.forEach(function (tool) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = tool.t;
      btn.addEventListener('click', function () {
        var s = ta.selectionStart, e = ta.selectionEnd;
        var sel = ta.value.slice(s, e);
        ta.setRangeText(tool.a + sel + tool.b, s, e, 'end');
        ta.focus();
      });
      bar.appendChild(btn);
    });
    ta.parentNode.insertBefore(bar, ta);
  });

  /* ---------- 3) توليد الرابط (slug) تلقائياً من العنوان ---------- */
  var title = document.getElementById('f_title');
  var slug = document.getElementById('f_slug');
  if (title && slug && !slug.value) {
    var touched = false;
    slug.addEventListener('input', function () { touched = true; });
    title.addEventListener('input', function () {
      if (touched) return;
      slug.value = title.value.trim().toLowerCase()
        .replace(/[\s_]+/g, '-')
        .replace(/[^\p{L}\p{N}-]/gu, '')
        .replace(/-+/g, '-');
    });
  }

  /* ---------- 4) عدّاد أحرف وصف السيو ---------- */
  var meta = document.getElementById('f_meta_desc');
  if (meta) {
    var c = document.createElement('small');
    c.className = 'hint';
    meta.parentNode.appendChild(c);
    var upd = function () {
      var n = meta.value.length;
      c.textContent = n + ' حرفاً — ' +
        (n === 0 ? 'مطلوب لتحسين الظهور' : n < 120 ? 'قصير قليلاً' : n <= 160 ? 'ممتاز ✓' : 'طويل، سيُقتطع في نتائج البحث');
      c.style.color = n >= 120 && n <= 160 ? '#1f9d63' : '#6b7a8a';
    };
    meta.addEventListener('input', upd); upd();
  }

  /* ---------- 5) تحذير عند مغادرة نموذج غير محفوظ ---------- */
  var form = document.querySelector('.edit-form');
  if (form) {
    var dirty = false;
    form.addEventListener('input', function () { dirty = true; });
    form.addEventListener('submit', function () { dirty = false; });
    window.addEventListener('beforeunload', function (e) {
      if (dirty) { e.preventDefault(); e.returnValue = ''; }
    });
  }
})();
