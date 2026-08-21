/* =================================================================
   site.js — جافاسكريبت الواجهة (خفيف، بدون أي مكتبات خارجية)
   ================================================================= */
(function () {
  'use strict';

  /* ---------- 1) قائمة الموبايل ---------- */
  var burger = document.getElementById('burger');
  var nav = document.getElementById('nav');
  if (burger && nav) {
    // طبقة تعتيم تظهر خلف القائمة وتُغلقها عند النقر عليها
    var backdrop = document.createElement('div');
    backdrop.className = 'nav-backdrop';
    document.body.appendChild(backdrop);

    var setNav = function (open) {
      nav.classList.toggle('open', open);
      backdrop.classList.toggle('on', open);
      // كلاس على <body> يخفي زر تبديل الوضع أثناء فتح القائمة
      document.body.classList.toggle('nav-open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.style.overflow = open ? 'hidden' : '';
      // نقل مؤشر لوحة المفاتيح إلى زر الإغلاق عند الفتح (إمكانية الوصول)
      if (open) {
        var cl = document.getElementById('navClose');
        if (cl) setTimeout(function () { cl.focus(); }, 320);
      } else {
        burger.focus();
      }
    };

    burger.addEventListener('click', function () {
      setNav(!nav.classList.contains('open'));
    });

    // الإغلاق بالنقر على الخلفية الفارغة خارج القائمة
    backdrop.addEventListener('click', function () { setNav(false); });

    // الإغلاق بزر الإغلاق داخل القائمة
    var navClose = document.getElementById('navClose');
    if (navClose) navClose.addEventListener('click', function () { setNav(false); });

    // الإغلاق بالنقر في أي مكان فارغ خارج القائمة (احتياط إضافي)
    document.addEventListener('click', function (e) {
      if (!nav.classList.contains('open')) return;
      if (nav.contains(e.target) || burger.contains(e.target)) return;
      setNav(false);
    });

    // إغلاق تلقائي عند تكبير الشاشة لحجم سطح المكتب
    window.addEventListener('resize', function () {
      if (window.innerWidth > 900 && nav.classList.contains('open')) setNav(false);
    });
    // إغلاق القائمة عند الضغط على أي رابط
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') setNav(false);
    });
    // إغلاق بمفتاح Escape (إمكانية الوصول)
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) setNav(false);
    });
  }

  /* ---------- 2) ظل الهيدر عند التمرير ---------- */
  var header = document.getElementById('header');
  if (header) {
    var onScroll = function () {
      header.classList.toggle('scrolled', window.scrollY > 12);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- 3) ظهور تدريجي للعناصر عند التمرير ---------- */
  var items = document.querySelectorAll('.reveal');
  if (items.length && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en, i) {
        if (en.isIntersecting) {
          // تأخير بسيط متدرج يعطي إحساساً أنيقاً
          setTimeout(function () { en.target.classList.add('in'); }, i * 70);
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- 4) عارض الصور (Lightbox) بدون مكتبات ---------- */
  var gal = document.querySelectorAll('.gallery-grid img');
  if (gal.length) {
    var box = document.createElement('div');
    box.style.cssText = 'position:fixed;inset:0;background:rgba(8,18,28,.93);display:none;' +
      'align-items:center;justify-content:center;z-index:999;padding:24px;cursor:zoom-out';
    box.innerHTML = '<img style="max-width:96%;max-height:92%;border-radius:10px" alt="">';
    document.body.appendChild(box);

    gal.forEach(function (img) {
      img.addEventListener('click', function () {
        box.firstChild.src = img.src;
        box.firstChild.alt = img.alt;
        box.style.display = 'flex';
        document.body.style.overflow = 'hidden';
      });
    });
    var close = function () { box.style.display = 'none'; document.body.style.overflow = ''; };
    box.addEventListener('click', close);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  }

  /* ---------- 5) تمرير سلس مع تعويض ارتفاع الهيدر ---------- */
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (id.length < 2) return;
      var t = document.querySelector(id);
      if (!t) return;
      e.preventDefault();
      var top = t.getBoundingClientRect().top + window.scrollY - 90;
      window.scrollTo({ top: top, behavior: 'smooth' });
    });
  });

  /* ---------- 6) منع الإرسال المزدوج للنماذج ---------- */
  document.querySelectorAll('form[method="post"]').forEach(function (f) {
    f.addEventListener('submit', function () {
      var btn = f.querySelector('button[type="submit"]');
      if (btn) setTimeout(function () {
        btn.disabled = true;
        btn.textContent = 'جارٍ الإرسال...';
      }, 10);
    });
  });
})();

/* =================================================================
   ربط نتيجة الحاسبة بنموذج طلب عرض السعر
   عندما يضغط الزائر "اطلب عرض سعر بهذه الكمية" في الحاسبة،
   نملأ له حقل التفاصيل تلقائياً بملخص الحساب.
   ================================================================= */
(function () {
  'use strict';
  if (!/[?&]from=calc/.test(window.location.search)) return;
  var msg = document.getElementById('message');
  if (!msg) return;
  try {
    var summary = sessionStorage.getItem('calcSummary');
    if (!summary) return;
    msg.value = summary + (msg.value ? '\n\n' + msg.value : '');
    sessionStorage.removeItem('calcSummary');
    // تنبيه بصري لطيف يوضح أن البيانات نُقلت
    msg.style.borderColor = 'var(--teal)';
    msg.style.boxShadow = '0 0 0 3px rgba(34,184,166,.18)';
    var note = document.createElement('small');
    note.textContent = '✓ تم نقل نتيجة الحاسبة تلقائياً';
    note.style.cssText = 'color:var(--teal);font-weight:700;display:block;margin-top:6px';
    msg.parentNode.appendChild(note);
  } catch (e) {}
})();

/* =================================================================
   تبديل الوضع الفاتح / الداكن
   -----------------------------------------------------------------
   الوضع الأولي يُطبَّق في <head> قبل الرسم لمنع الوميض.
   هنا نتولى فقط زر التبديل والحفظ في localStorage.
   ================================================================= */
(function () {
  'use strict';
  var btn = document.getElementById('themeBtn');
  if (!btn) return;
  var html = document.documentElement;

  var apply = function (theme) {
    html.setAttribute('data-theme', theme);
    btn.setAttribute('aria-label', theme === 'dark' ? 'التبديل للوضع الفاتح' : 'التبديل للوضع الليلي');
    btn.setAttribute('title', theme === 'dark' ? 'الوضع الفاتح' : 'الوضع الليلي');
    // تحديث لون شريط المتصفح على الهواتف
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#081820' : '#0d5b7d');
  };

  apply(html.getAttribute('data-theme') || 'light');

  btn.addEventListener('click', function () {
    var next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    apply(next);
    try { localStorage.setItem('theme', next); } catch (e) {}
  });

  // متابعة تفضيل النظام طالما لم يختر المستخدم يدوياً
  try {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var onChange = function (e) {
      if (!localStorage.getItem('theme')) apply(e.matches ? 'dark' : 'light');
    };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);
  } catch (e) {}
})();

/* =================================================================
   زر العودة إلى أعلى الصفحة
   يظهر بعد تمرير 400 بكسل، ويصعد بحركة ناعمة
   ================================================================= */
(function () {
  'use strict';
  var btn = document.getElementById('toTop');
  if (!btn) return;

  var ticking = false;
  var update = function () {
    btn.classList.toggle('show', window.scrollY > 400);
    ticking = false;
  };

  // requestAnimationFrame يمنع تنفيذ الحساب مئات المرات أثناء التمرير
  window.addEventListener('scroll', function () {
    if (!ticking) { window.requestAnimationFrame(update); ticking = true; }
  }, { passive: true });
  update();

  btn.addEventListener('click', function () {
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  });
})();

/* =================================================================
   تشغيل فيديو يوتيوب عند الطلب (يوفّر ~700KB عند تحميل الصفحة)
   ================================================================= */
(function () {
  'use strict';
  document.querySelectorAll('.bk-video').forEach(function (box) {
    box.addEventListener('click', function () {
      var id = box.dataset.yt;
      if (!id || box.dataset.on) return;
      box.dataset.on = '1';
      box.innerHTML = '<iframe src="https://www.youtube.com/embed/' + id +
        '?autoplay=1&rel=0" title="فيديو" allow="accelerometer;autoplay;encrypted-media;picture-in-picture" ' +
        'allowfullscreen loading="lazy"></iframe>';
    });
  });
})();

/* =================================================================
   صفحة المقال: تقدّم القراءة + جدول محتويات تلقائي + نسخ الرابط
   ================================================================= */
(function () {
  'use strict';
  var article = document.querySelector('.art');
  if (!article) return;

  /* ---------- 1) شريط تقدّم القراءة ---------- */
  var prog = document.getElementById('readProg');
  var prose = document.querySelector('.art-prose');
  if (prog && prose) {
    var tick = false;
    var upd = function () {
      var box = prose.getBoundingClientRect();
      var total = box.height - window.innerHeight;
      var done = total > 0 ? (-box.top / total) : (box.top < 0 ? 1 : 0);
      prog.style.width = Math.min(100, Math.max(0, done * 100)) + '%';
      tick = false;
    };
    window.addEventListener('scroll', function () {
      if (!tick) { requestAnimationFrame(upd); tick = true; }
    }, { passive: true });
    upd();
  }

  /* ---------- 2) بناء جدول المحتويات الجانبي تلقائياً ---------- */
  var box = document.getElementById('tocAuto');
  var widget = document.getElementById('tocWidget');
  var heads = prose ? prose.querySelectorAll('h2[id], h3[id], h4[id]') : [];

  if (box && heads.length >= 2) {
    widget.hidden = false;
    Array.prototype.forEach.call(heads, function (h) {
      var a = document.createElement('a');
      a.href = '#' + h.id;
      // ننسخ النص فقط دون رمز المرساة
      a.textContent = h.textContent.replace(/#$/, '').trim();
      a.className = 'd' + h.tagName[1];
      box.appendChild(a);
    });

    /* تتبّع القسم الحالي أثناء التمرير (Scrollspy) */
    var links = box.querySelectorAll('a');
    var pageToc = document.getElementById('pageToc');
    var inlineLinks = pageToc ? pageToc.querySelectorAll('a') : [];

    var mark = function (id) {
      Array.prototype.forEach.call(links, function (a) {
        a.classList.toggle('on', a.getAttribute('href') === '#' + id);
      });
      Array.prototype.forEach.call(inlineLinks, function (a) {
        a.classList.toggle('on', a.getAttribute('href') === '#' + id);
      });
    };

    if ('IntersectionObserver' in window) {
      var seen = [];
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          var i = seen.indexOf(e.target);
          if (e.isIntersecting && i === -1) seen.push(e.target);
          else if (!e.isIntersecting && i > -1) seen.splice(i, 1);
        });
        if (seen.length) {
          // نختار أعلى عنوان ظاهر حالياً
          seen.sort(function (a, b) { return a.offsetTop - b.offsetTop; });
          mark(seen[0].id);
        }
      }, { rootMargin: '-90px 0px -70% 0px' });
      Array.prototype.forEach.call(heads, function (h) { io.observe(h); });
    }
  }

  /* ---------- 3) طي جدول المحتويات داخل المقال ---------- */
  var foldBtn = document.querySelector('.bk-toc-t');
  if (foldBtn) {
    foldBtn.addEventListener('click', function () {
      var toc = foldBtn.closest('.bk-toc');
      var closed = toc.classList.toggle('closed');
      foldBtn.setAttribute('aria-expanded', closed ? 'false' : 'true');
    });
  }

  /* ---------- 4) نسخ رابط المقال ---------- */
  document.querySelectorAll('#copyLink, .sh-cp').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var url = btn.dataset.url || window.location.href;
      var done = function () {
        btn.classList.add('done');
        var old = btn.getAttribute('title');
        btn.setAttribute('title', 'تم النسخ ✓');
        setTimeout(function () {
          btn.classList.remove('done');
          btn.setAttribute('title', old || 'نسخ الرابط');
        }, 1800);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(url).then(done).catch(function () {});
      } else {
        // بديل للمتصفحات القديمة أو الاتصال غير الآمن
        var ta = document.createElement('textarea');
        ta.value = url; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); done(); } catch (e) {}
        document.body.removeChild(ta);
      }
    });
  });
})();
