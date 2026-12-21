/* sw-office.js — [V35.182] عامل خدمة «تسديد كباتن الاتحاد» القابلة للتثبيت (نسخة sw-master.js)
   نطاقه ./office.html وحدها، فلا يمسّ تطبيق الكابتن ولا لوحتَي الإدارة والليدرز.
   لا يخزّن شيئاً عمداً: صفحة مالٍ قديمة أخطر من صفحة «لا اتّصال». */
const OFFLINE_HTML =
  '<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width,initial-scale=1"><title>تسديد كباتن الاتحاد</title>' +
  '<style>body{font-family:system-ui,Tahoma,sans-serif;text-align:center;padding:72px 22px;background:#f3f5f5;color:#16211f;line-height:1.7}' +
  'h2{font-size:1.3rem;margin:0 0 8px}p{color:#4c5a57;font-size:1rem;margin:0}' +
  'button{background:#0b6b57;color:#fff;border:none;border-radius:12px;padding:14px 32px;font-size:1rem;font-weight:700;margin-top:22px}</style></head>' +
  '<body><h2>لا يوجد اتّصال بالإنترنت</h2>' +
  '<p>لا تستلم مالاً حتى يعود الاتّصال ويظهر الوصل.</p>' +
  '<button onclick="location.reload()">أعد المحاولة</button></body></html>';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  if (e.request.mode !== 'navigate') return;   /* البيانات والملفّات تمرّ كما هي */
  e.respondWith(fetch(e.request).catch(() => new Response(OFFLINE_HTML, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } })));
});
