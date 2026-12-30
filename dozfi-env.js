/* Which Dozfi server this page talks to. Decided by the address the page was opened from, from an explicit
   list. There is no fallback: a page opened anywhere not on the list (a Vercel preview link, a copy saved to a
   computer) is connected to nothing and says so, so a test copy can never reach the real server by accident.

   production  dozfi.com                      -> https://dozfi-backend.vercel.app
   staging     dozfi-staging.vercel.app       -> https://dozfi-backend-staging.vercel.app
   test        127.0.0.1 / localhost (Claude's private test copy) -> http://127.0.0.1:3000, or ?api= on that machine only

   If the staging projects are given different names, change only the two staging lines below. */
(function () {
  var PROD_API = 'https://dozfi-backend.vercel.app';
  var STAGING_API = 'https://dozfi-backend-staging.vercel.app';
  var host = String(location.hostname || '').toLowerCase();
  var envs = {
    'dozfi.com': { name: 'production', api: PROD_API },
    'www.dozfi.com': { name: 'production', api: PROD_API },
    'dozfi-staging.vercel.app': { name: 'staging', api: STAGING_API }
  };
  var env = envs[host] || null;
  if (!env && (host === '127.0.0.1' || host === 'localhost')) {
    var asked = null;
    try { asked = new URLSearchParams(location.search).get('api'); } catch (e) {}
    // The test copy may only point at a server on the same machine.
    var local = asked && /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(asked) ? asked : 'http://127.0.0.1:3000';
    env = { name: 'test', api: local };
  }
  if (!env) env = { name: 'unknown', api: null };
  // A staging or test page must never be pointed at the production server, whatever the list says.
  if (env.name !== 'production' && env.api === PROD_API) env = { name: 'unknown', api: null };
  window.DOZFI_ENV = env;
  window.DOZFI_SITE = env.name === 'production' ? 'https://dozfi.com' : location.origin;

  document.addEventListener('DOMContentLoaded', function () {
    if (env.name === 'production' || env.name === 'test') return;
    var bar = document.createElement('div');
    bar.setAttribute('role', 'status');
    bar.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:2147483647;padding:4px 10px;font:700 12px/1.4 system-ui,sans-serif;text-align:center;color:#fff;background:' + (env.api ? '#B45309' : '#B42318');
    bar.textContent = env.api
      ? 'STAGING COPY: test data only. Not the real Dozfi.'
      : 'This copy of Dozfi is not connected to any server.';
    document.body.appendChild(bar);
    document.body.style.paddingTop = (bar.offsetHeight || 22) + 'px';
  });
})();
