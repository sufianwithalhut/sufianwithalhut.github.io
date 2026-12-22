/* 🪪 [V35.183] سطور البطاقة الوطنيّة المرمّزة (MRZ — ICAO 9303 / TD1) — نقيّة: بلا شبكة ولا DOM.
   السطر ١: ID IRQ + رقم البطاقة (٩) + رقم تحقّق + الرقم الوطني (١٢) + <<<
   السطر ٢: الميلاد (٦) + تحقّق + الجنس + الانتهاء (٦) + تحقّق + IRQ + <×١١ + التحقّق الجامع
   لا نقول «قُرئ» (ok) إلّا إن صحّت أرقام التحقّق الأربعة معاً والبطاقة عراقيّة: رقمٌ واحدٌ خطأ ⇒ لا يصحّ المجموع.
   ⚠️ القارئ يرى «<» أحياناً K أو L، وO بدل 0 ⇒ الحشو نعرفه من المعيار فلا نقرؤه، والأرقام تُصحَّح ثمّ تُمتحن بالتحقّق.
   الملفّ نفسه في الخادم (server/driverId.js يحمّل نسخةً مطابقة، يحرسها اختبار): الهاتف لا يستطيع ادّعاء قراءةٍ لم تصحّ. */
(function (root) {
  "use strict";
  var W = [7, 3, 1], D = { O: "0", Q: "0", D: "0", U: "0", I: "1", L: "1", J: "1", Z: "2", A: "4", S: "5", G: "6", T: "7", B: "8" };
  function val(c) { var n = c.charCodeAt(0); return n >= 48 && n <= 57 ? n - 48 : n >= 65 && n <= 90 ? n - 55 : 0; }
  function chk(s) { for (var i = 0, t = 0; i < s.length; i++) t += val(s[i]) * W[i % 3]; return String(t % 10); }
  function dig(s) { return s.replace(/[A-Z]/g, function (c) { return D[c] || c; }); }
  function date(s) { return /^\d\d(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])$/.test(s); }
  function iso(s, now, birth) {
    var y = 2000 + Number(s.slice(0, 2)), cur = new Date(now).getUTCFullYear();
    if (birth ? y > cur : y > cur + 30) y -= 100;
    return y + "-" + s.slice(2, 4) + "-" + s.slice(4, 6);
  }
  /* رقم البطاقة: حرفٌ أو حرفان ثمّ أرقام، وقد يقصر فيُحشى «<» آخره ⇒ القراءات الممكنة وحدها، والتحقّق يختار */
  function cards(s) {
    var o = [], add = function (x) { if (o.indexOf(x) < 0) o.push(x); };
    [s, s.replace(/[KLCEX<]$/, "<"), s.replace(/[KLCEX<]{2}$/, "<<")].forEach(function (x) { add(x[0] + dig(x.slice(1))); add(x.slice(0, 2) + dig(x.slice(2))); add(dig(x)); });
    return o.filter(function (x) { return /^[A-Z0-9]{1,2}\d{5,8}<{0,2}$/.test(x) && x.length === 9; });
  }
  var PRE = /[I1LT][D0OQ][I1LT][RPKA][QO0GD]([A-Z0-9<]{9})([A-Z0-9])([A-Z0-9]{12})/;
  var MID = /([A-Z0-9]{6})([A-Z0-9])([MFNHWP<KXE])([A-Z0-9]{6})([A-Z0-9])[I1LT][RPKA][QO0GD](.*)$/;
  /* النصّ كما خرج ⇒ { ok:true, nid, card, dob, exp, sex, l1, l2 } أو { ok:false, nid } تخمينٌ يراجعه الكابتن أو null */
  function parse(text, now) {
    now = now || Date.now();
    var L = String(text || "").toUpperCase().split(/\n+/).map(function (s) { return s.replace(/[«‹⟨(\[{]/g, "<").replace(/[^A-Z0-9<]/g, ""); }), A = [], B = [], g = null;
    L.forEach(function (s) {
      var m = PRE.exec(s); if (m) { var n = dig(m[3]); if (/^\d{12}$/.test(n) && !/^(\d)\1+$/.test(n)) A.push({ no: m[1], c: dig(m[2]), nid: n }); }
      m = MID.exec(s); if (m) { var e = /([A-Z0-9])[^0-9]*$/.exec(m[6].replace(/[A-Z<]+$/, "")); B.push({ dob: dig(m[1]), cD: dig(m[2]), sex: m[3], exp: dig(m[4]), cE: dig(m[5]), all: e ? dig(e[1]) : "" }); }
    });
    for (var i = 0; i < A.length; i++) {
      var a = A[i], C = cards(a.no).filter(function (x) { return chk(x) === a.c; });
      for (var j = 0; j < B.length; j++) {
        var b = B[j]; if (!date(b.dob) || !date(b.exp) || chk(b.dob) !== b.cD || chk(b.exp) !== b.cE || !/^\d$/.test(b.all)) continue;
        for (var k = 0; k < C.length; k++) {
          var up = C[k] + a.c + a.nid + "<<<", lo = b.dob + b.cD, ex = b.exp + b.cE;
          if (chk(up + lo + ex + "<<<<<<<<<<<") !== b.all) continue;
          var sex = b.sex === "M" || b.sex === "F" ? b.sex : "";
          return { ok: true, nid: a.nid, card: C[k].replace(/</g, ""), dob: iso(b.dob, now, true), exp: iso(b.exp, now, false), sex: sex, l1: "IDIRQ" + up, l2: lo + (sex || "<") + ex + "IRQ<<<<<<<<<<<" + b.all };
        }
      }
      if (!g) g = { ok: false, nid: a.nid };
    }
    return g;
  }
  /* الرقم المكتوب باليد: ١٢ رقماً (عربيّة أو هنديّة) وليس رقماً مكرّراً */
  function nid(s) { s = String(s == null ? "" : s).replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); }).replace(/[۰-۹]/g, function (d) { return "۰۱۲۳۴۵۶۷۸۹".indexOf(d); }).replace(/[\s\-.‎‏]/g, ""); return /^\d{12}$/.test(s) && !/^(\d)\1+$/.test(s) ? s : ""; }
  var api = { chk: chk, parse: parse, nid: nid };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.MRZ = api;
})(this);
