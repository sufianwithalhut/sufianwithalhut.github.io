/* 🪪 [V35.183] قراءة ظهر البطاقة على هاتف الكابتن نفسه (tesseract.js من هذا المجلّد): لا صورة تخرج إلى أيّ خدمة قراءة.
   يُحمَّل المحرّك مرّةً (~٦ م.ب يحفظها المتصفّح) ويُغلق بعد القراءة ليعيد الذاكرة. */
(function (root) {
  "use strict";
  var BASE = new URL(".", document.currentScript.src).href, worker = null, booting = null;
  /* هل يدعم المتصفّح SIMD؟ (وحدة wasm صغيرة فيها i8x16.splat) */
  function simd() { try { return WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11])); } catch (e) { return false; } }
  function boot() {
    if (worker) return Promise.resolve(worker);
    if (!booting) booting = root.Tesseract.createWorker("eng", 1, {
      workerPath: BASE + "worker.min.js", workerBlobURL: false, langPath: BASE.replace(/\/$/, ""), gzip: true, cacheMethod: "none",
      corePath: BASE + (simd() ? "tesseract-core-simd-lstm.wasm.js" : "tesseract-core-lstm.wasm.js"), logger: function () {}, errorHandler: function () {}
    }).then(function (w) {
      return w.setParameters({ tessedit_char_whitelist: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<", tessedit_pageseg_mode: "6", load_system_dawg: "0", load_freq_dawg: "0", preserve_interword_spaces: "0" }).then(function () { worker = w; return w; });
    }).catch(function (e) { booting = null; throw e; });
    return booting;
  }
  function stop() { var w = worker; worker = null; booting = null; if (w) try { w.terminate(); } catch (e) {} }
  /* ميل البطاقة: أسطر النصّ المستوية تعطي صفوفاً حادّة التباين ⇒ الزاوية التي يبلغ فيها تباين مجاميع الصفوف أقصاه (صورةٌ مصغّرة، بضع أجزاءٍ من الثانية) */
  function skew(img, W, H) {
    var w = 420, h = Math.max(1, Math.round(w * H / W)), c = document.createElement("canvas"), g, p, e = new Float32Array(w * h), x, y, best = 0, top = -1;
    c.width = w; c.height = h; g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0, W, H, 0, 0, w, h); p = g.getImageData(0, 0, w, h).data;
    for (y = 0; y < h; y++) for (x = 1; x < w; x++) { var i = (y * w + x) * 4; e[y * w + x] = Math.min(60, Math.abs(p[i + 1] - p[i - 3])); }
    function score(a) {
      var t = Math.tan(a * Math.PI / 180), r = new Float32Array(h + 1), n = 0, d, m = 0;
      for (y = 0; y < h; y++) for (x = 1; x < w; x += 2) { d = Math.round(y - (x - w / 2) * t); if (d >= 0 && d < h) r[d] += e[y * w + x]; }
      for (d = 1; d < h; d++) { m = r[d] - r[d - 1]; n += m * m; }
      return n;
    }
    for (var a = -10; a <= 10; a += 1) { var q = score(a); if (q > top) { top = q; best = a; } }
    for (var b = best - .75; b <= best + .75; b += .25) { var z = score(b); if (z > top) { top = z; best = b; } }
    c.width = c.height = 1; return best;
  }
  /* الصورة مستويةً: تُدار بقدر الميل مرّةً واحدة ثمّ تُقصّ منها كلّ المحاولات */
  function level(img, W, H, a) {
    if (Math.abs(a) < .4) return img;
    var c = document.createElement("canvas"), g; c.width = W; c.height = H; g = c.getContext("2d"); g.fillStyle = "#888"; g.fillRect(0, 0, W, H);
    g.translate(W / 2, H / 2); g.rotate(-a * Math.PI / 180); g.drawImage(img, 0, 0, W, H, -W / 2, -H / 2, W, H); return c;
  }
  /* جزءٌ من الصورة ⇒ رماديٌّ مشدود التباين بعرض ثابت (حرف MRZ ≈ ٣٠ بكسلاً) */
  function slice(img, W, H, y0, y1, rot, outW) {
    var c = document.createElement("canvas"), g, sw = W, sh = Math.round(H * (y1 - y0)), sy = Math.round(H * y0);
    c.width = outW; c.height = Math.round(outW * sh / sw); g = c.getContext("2d", { willReadFrequently: true });
    if (rot) { g.translate(c.width, c.height); g.rotate(Math.PI); sy = Math.round(H * (1 - y1)); }
    g.imageSmoothingQuality = "high"; g.drawImage(img, 0, sy, sw, sh, 0, 0, c.width, c.height);
    var d = g.getImageData(0, 0, c.width, c.height), p = d.data, h = new Uint32Array(256), i, v, n = p.length / 4, a = 0, lo = 0, hi = 255;
    for (i = 0; i < p.length; i += 4) { v = (p[i] * 77 + p[i + 1] * 150 + p[i + 2] * 29) >> 8; p[i] = v; h[v]++; }
    for (a = 0; lo < 255 && (a += h[lo]) < n * .01;) lo++;
    for (a = 0; hi > 0 && (a += h[hi]) < n * .25;) hi--;
    if (hi - lo < 40) { lo = 0; hi = 255; }
    for (i = 0; i < p.length; i += 4) { v = (p[i] - lo) * 255 / (hi - lo); p[i] = p[i + 1] = p[i + 2] = v < 0 ? 0 : v > 255 ? 255 : v; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.putImageData(d, 0, 0); return c;
  }
  /* يحاول الثلث الأسفل، ثمّ النصف بحجمٍ آخر، ثمّ مقلوبةً. يتوقّف عند أوّل قراءةٍ صحّت أرقام تحقّقها */
  var TRY = [[.6, 1, 0, 1300], [.45, 1, 0, 1000], [.6, 1, 1, 1300], [.5, 1, 0, 1700], [0, 1, 0, 1500]];
  function read(img, W, H, opt) {
    opt = opt || {}; var t0 = Date.now(), guess = null, all = "", n = 0, limit = opt.ms || 30000, log = [];
    return boot().then(function (w) {
      var a = skew(img, W, H); img = level(img, W, H, a); log.push("skew " + a);
      function next() {
        if (n >= TRY.length || Date.now() - t0 > limit) return { r: guess, n: n, ms: Date.now() - t0, log: log };
        var t = TRY[n++], c = slice(img, W, H, t[0], t[1], t[2], t[3]);
        return w.recognize(c).then(function (o) {
          all += "\n" + o.data.text; var r = root.MRZ.parse(all); if (opt.debug) log.push(o.data.text);   /* سطرٌ صحّ في محاولة وسطرٌ في أخرى ⇒ يُجمعان، والتحقّق حَكَم */
          c.width = c.height = 1;
          if (r && r.ok) return { r: r, n: n, ms: Date.now() - t0, log: log };
          if (r && !guess) guess = r;
          return next();
        });
      }
      return next();
    });
  }
  root.IDOCR = { boot: boot, read: read, stop: stop, simd: simd };
})(window);
