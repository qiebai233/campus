'use strict';
async function check(port) {
  const base = 'http://127.0.0.1:' + port;
  const get = path => fetch(base + path, {signal: AbortSignal.timeout(4500), redirect:'error',cache:'no-store'});
  try {
    const page = await get('/');
    const html = await page.text();
    const src = html.match(/src="(\/assets\/[\w.-]+\.js)"/)?.[1];
    if (!page.ok || !html.includes('林间集') || !src) return false;
    const code = await (await get(src)).text();
    if (!code.includes('user/reset-password') || !code.includes('campus-fair.webp')) return false;
    const art = await get('/campus-fair.webp');
    await art.body?.cancel();
    if (!art.ok || !art.headers.get('content-type')?.startsWith('image/webp')) return false;
    const me = await get('/api/user/me');
    await me.body?.cancel();
    return me.status === 401;
  } catch { return false; }
}
async function ready() {
  return (await Promise.all([5174,5173].map(check))).every(Boolean);
}
module.exports = ready;
if (require.main === module) {
  (async () => {
    const end = Date.now() + Number(process.argv[2] || 0) * 1000;
    do {
      if (await ready()) return;
      if (Date.now() >= end) break;
      await new Promise(resolve => setTimeout(resolve, 2000));
    } while (true);
    process.exitCode = 1;
  })();
}
