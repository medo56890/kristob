/**
 * =============================================================
 *  calc.js (view) — قالب حاسبة كمية الطوب الزجاجي
 * =============================================================
 *  تُستخدم في مكانين:
 *   1) قسم في الصفحة الرئيسية
 *   2) صفحة مقال مخصص /calculator فيه الأداة + شرح مفصل
 * =============================================================
 */
const { esc } = require('./layout');

/**
 * @param {object} s - إعدادات الموقع (نحتاج رقم واتساب)
 * @param {boolean} compact - نسخة مختصرة للصفحة الرئيسية
 */
function calculator(s, compact = false) {
  return `
<div class="calc" id="brickCalc" data-wa="${esc(s.whatsapp || '')}">

  <div class="calc-head">
    <h2>احسب كمية الطوب الزجاجي التي تحتاجها</h2>
    <p>أدخل مقاسات الحائط وسنحسب لك العدد الدقيق فوراً — مجاناً وبدون تسجيل.</p>
  </div>

  <div class="calc-body">

    <!-- ===== الإعدادات العامة ===== -->
    <div class="calc-global">
      <div class="cfield">
        <label for="blockSize">مقاس الطوبة</label>
        <select id="blockSize">
          <option value="19x19">19 × 19 × 8 سم (الأكثر انتشاراً)</option>
          <option value="24x24">24 × 24 × 8 سم</option>
          <option value="19x9">19 × 9 × 8 سم (مستطيل)</option>
          <option value="custom">مقاس مخصص…</option>
        </select>
      </div>

      <div class="cfield">
        <label for="joint">سماكة فاصل المونة</label>
        <select id="joint">
          <option value="8">8 مم</option>
          <option value="10" selected>10 مم (الشائع)</option>
          <option value="12">12 مم</option>
          <option value="0">بدون فاصل</option>
        </select>
      </div>

      <div class="cfield">
        <label for="waste">نسبة الفاقد والكسر</label>
        <div class="waste-row">
          <input type="range" id="waste" min="5" max="15" step="1" value="7">
          <span class="waste-val" id="wasteVal">7%</span>
        </div>
      </div>

      <div class="cfield">
        <label>&nbsp;</label>
        <button type="button" class="btn btn-teal" id="addWall">＋ إضافة حائط آخر</button>
      </div>
    </div>

    <!-- حقول المقاس المخصص (تظهر عند الاختيار) -->
    <div class="calc-global" id="customSize" hidden style="grid-template-columns:1fr 1fr">
      <div class="cfield">
        <label for="cbw">عرض الطوبة (سم)</label>
        <input type="number" id="cbw" min="1" step="any" placeholder="مثال: 20">
      </div>
      <div class="cfield">
        <label for="cbh">ارتفاع الطوبة (سم)</label>
        <input type="number" id="cbh" min="1" step="any" placeholder="مثال: 20">
      </div>
    </div>

    <!-- ===== الحوائط (تُضاف ديناميكياً) ===== -->
    <div id="wallsBox"></div>

    <div class="calc-actions">
      <button type="button" class="btn btn-primary btn-lg" id="calcBtn" style="flex:1;min-width:200px">
        احسب الكمية الآن
      </button>
      <button type="button" class="btn btn-outline" id="resetBtn">مسح الكل</button>
    </div>

    <!-- ===== النتيجة ===== -->
    <div class="calc-out" id="calcOut" hidden></div>

    ${compact ? `<p style="text-align:center;margin:18px 0 0;font-size:.92rem">
      <a href="/calculator" style="font-weight:700">شرح مفصل لطريقة الحساب وكيف تقرأ النتيجة ←</a>
    </p>` : ''}

  </div>
</div>`;
}

module.exports = { calculator };
