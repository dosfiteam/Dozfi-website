/* Dozfi help for website visitors and people who can't sign in. A "Questions?" button opens a panel: questions are
   answered from Dozfi's help articles (no account information), follow-ups keep their context, and "Email the
   Dozfi team" sends the question with the visitor's email address; a person replies by email (not a live chat).
   On the dashboard it only appears on the sign-in screen (signed-in owners have "Need help?"). */
(function () {
  var script = document.currentScript || document.querySelector('script[src*="support-widget.js"]');
  var signedOutOnly = script && script.getAttribute('data-signed-out-only') === '1';
  var API = (window.DOZFI_ENV && window.DOZFI_ENV.api) || null;
  var log = [], sent = null;
  function el(tag, attrs, html) { var e = document.createElement(tag); for (var k in attrs || {}) e.setAttribute(k, attrs[k]); if (html != null) e.innerHTML = html; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var css = el('style', {}, '.dzs-fab{position:fixed;right:20px;bottom:20px;z-index:90;background:#12111C;color:#fff;border:none;border-radius:99px;padding:12px 18px;font:700 .88rem Inter,system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 16px rgba(18,17,28,.25);min-height:44px}' +
    '.dzs-panel{position:fixed;right:20px;bottom:76px;z-index:91;width:min(380px,calc(100vw - 24px));max-height:min(620px,calc(100vh - 100px));background:#fff;border:1px solid #E6E5EE;border-radius:16px;box-shadow:0 18px 50px rgba(18,17,28,.22);display:none;flex-direction:column;font:400 .88rem/1.5 Inter,system-ui,sans-serif;color:#12111C}' +
    '.dzs-panel.on{display:flex}.dzs-h{display:flex;justify-content:space-between;align-items:center;padding:14px 16px;border-bottom:1px solid #E6E5EE;font-weight:800}.dzs-x{background:none;border:none;font:inherit;color:#5B4EF5;cursor:pointer;min-height:44px;min-width:44px}' +
    '.dzs-body{padding:12px 16px;overflow-y:auto;flex:1}.dzs-m{padding:9px 12px;border-radius:12px;margin:0 0 8px;max-width:92%;white-space:pre-wrap}.dzs-me{background:#5B4EF5;color:#fff;margin-left:auto}.dzs-bot{background:#F4F4F7}' +
    '.dzs-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.dzs-chip{border:1px solid #E6E5EE;background:#fff;border-radius:99px;padding:6px 10px;font:600 .78rem Inter,system-ui,sans-serif;cursor:pointer;min-height:36px}' +
    '.dzs-f{display:flex;gap:8px;padding:10px 16px;border-top:1px solid #E6E5EE}.dzs-f input{flex:1;min-width:0;border:1.5px solid #E6E5EE;border-radius:9px;padding:10px;font:inherit}.dzs-btn{background:#5B4EF5;color:#fff;border:none;border-radius:9px;padding:10px 14px;font:700 .85rem Inter,system-ui,sans-serif;cursor:pointer;min-height:44px}' +
    '.dzs-esc{padding:0 16px 14px}.dzs-esc input,.dzs-esc textarea{width:100%;box-sizing:border-box;border:1.5px solid #E6E5EE;border-radius:9px;padding:9px;font:inherit;margin-bottom:8px}.dzs-link{background:none;border:none;color:#5B4EF5;font:700 .84rem Inter,system-ui,sans-serif;cursor:pointer;padding:8px 0;min-height:44px}' +
    '.dzs-note{font-size:.78rem;color:#6B6A7B}.dzs-ok{background:#F2F0FE;color:#4A3EE0;border-radius:9px;padding:10px;margin-bottom:8px}.dzs-err{background:#FDF1F0;color:#C7342B;border-radius:9px;padding:10px;margin-bottom:8px}.dzs-ai{padding:6px 12px 0}.dzs-hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}');
  document.head.appendChild(css);
  var fab = el('button', { 'class': 'dzs-fab', type: 'button', 'aria-haspopup': 'dialog', id: 'dzsFab' }, 'Questions?');
  var panel = el('div', { 'class': 'dzs-panel', role: 'dialog', 'aria-label': 'Dozfi help', id: 'dzsPanel' },
    '<div class="dzs-h"><span>Dozfi help</span><button class="dzs-x" type="button" aria-label="Close">Close</button></div>' +
    '<div class="dzs-note dzs-ai">An AI assistant (Claude, made by Anthropic) picks answers from Dozfi\u2019s help articles. To reach a person, use \u201cEmail the Dozfi team\u201d.</div>' +
    '<div class="dzs-body" id="dzsBody" aria-live="polite"></div>' +
    '<form class="dzs-f" id="dzsForm"><input id="dzsQ" maxlength="500" autocomplete="off" placeholder="Ask about pricing, features, switching…" aria-label="Your question"><button class="dzs-btn" type="submit">Ask</button></form>' +
    '<div class="dzs-esc" id="dzsEsc"></div>');
  function render() {
    var b = document.getElementById('dzsBody');
    b.innerHTML = log.map(function (m) {
      return '<div class="dzs-m ' + (m.from === 'owner' ? 'dzs-me' : 'dzs-bot') + '">' + esc(m.text) + (m.chips && m.chips.length ? '<div class="dzs-chips">' + m.chips.map(function (c) { return '<button type="button" class="dzs-chip" data-q="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') + '</div>' : '') + '</div>';
    }).join('');
    b.scrollTop = b.scrollHeight;
    Array.prototype.forEach.call(b.querySelectorAll('.dzs-chip'), function (c) { c.onclick = function () { ask(c.getAttribute('data-q')); }; });
  }
  function renderEsc(open) {
    var box = document.getElementById('dzsEsc');
    if (sent) { box.innerHTML = '<div class="' + (sent.teamEmailed ? 'dzs-ok' : 'dzs-err') + '">' + (sent.teamEmailed ? 'Sent to the Dozfi team (reference ' + esc(sent.ref) + '). A person will reply by email' + (sent.contactEmailed ? '; a copy of your message is in your inbox.' : '.') : 'Your message is saved (reference ' + esc(sent.ref) + ') but the email to the team didn\u2019t go out. Please also email team@dozfi.com.') + '</div>'; return; }
    if (!open) { box.innerHTML = '<button type="button" class="dzs-link" id="dzsOpenEsc">Email the Dozfi team</button>'; document.getElementById('dzsOpenEsc').onclick = function () { renderEsc(true); }; return; }
    var last = log.filter(function (m) { return m.from === 'owner'; }).pop();
    box.innerHTML = '<div class="dzs-note" style="margin-bottom:6px">A person on the team reads this and replies by email. This is not a live chat.</div>' +
      '<input id="dzsEmail" type="email" autocomplete="email" placeholder="Your email address" aria-label="Your email address">' +
      '<input id="dzsName" autocomplete="name" placeholder="Your name (optional)" aria-label="Your name">' +
      '<div class="dzs-hp" aria-hidden="true"><label>Website <input id="dzsWeb" tabindex="-1" autocomplete="off"></label></div>' +
      '<textarea id="dzsMsg" rows="3" maxlength="4000" placeholder="What do you need?" aria-label="Your message">' + esc(last ? last.text : '') + '</textarea>' +
      '<div id="dzsEscMsg"></div><button type="button" class="dzs-btn" id="dzsSend">Send to the Dozfi team</button>';
    document.getElementById('dzsSend').onclick = send;
    setTimeout(function () { try { document.getElementById('dzsEmail').focus(); } catch (e) {} }, 30);
  }
  function post(path, body) {
    if (!API) return Promise.reject(new Error('Help isn\u2019t connected on this copy of the page. Email team@dozfi.com.'));
    return fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.success === false) throw new Error(j.error || 'Something went wrong. Email team@dozfi.com.'); return j; }); },
        function () { throw new Error('We couldn\u2019t reach Dozfi. Check your connection, or email team@dozfi.com.'); });
  }
  function ask(text) {
    var input = document.getElementById('dzsQ'); var q = String(text != null ? text : input.value).trim(); if (!q) { input.focus(); return; }
    input.value = '';
    var history = log.map(function (m) { return { from: m.from, text: m.text, topic: m.topic || null }; });
    log.push({ from: 'owner', text: q }); render();
    post('/public/support/ask', { question: q, history: history }).then(function (d) {
      var a = d.answer || {};
      if (a.parts && a.parts.length > 1) a.parts.forEach(function (p) { log.push({ from: 'help', text: p.title + ': ' + p.text, topic: p.topic }); });
      else log.push({ from: 'help', text: a.text || 'I couldn\u2019t find an answer.', topic: a.topic, chips: a.suggestions || [] });
      render(); if (!a.topic) renderEsc(true);
    }, function (e) { log.push({ from: 'help', text: e.message }); render(); });
  }
  function send() {
    var btn = document.getElementById('dzsSend'), msg = document.getElementById('dzsEscMsg');
    btn.disabled = true; btn.textContent = 'Sending\u2026';
    post('/public/support/request', { email: document.getElementById('dzsEmail').value, name: document.getElementById('dzsName').value, website: document.getElementById('dzsWeb').value,
      message: document.getElementById('dzsMsg').value, transcript: log.map(function (m) { return { from: m.from, text: m.text }; }) })
      .then(function (d) { sent = d.request; renderEsc(); }, function (e) { msg.innerHTML = '<div class="dzs-err">' + esc(e.message) + '</div>'; btn.disabled = false; btn.textContent = 'Send to the Dozfi team'; });
  }
  function open() {
    panel.classList.add('on'); fab.setAttribute('aria-expanded', 'true');
    if (!log.length) { log.push({ from: 'help', text: 'Hi! Ask anything about Dozfi: what it does, the $75 plan and 14-day trial, switching from another app, or signing in.', chips: ['What Dozfi does', 'Your free trial and billing date', 'Bring customers or appointments from another system', 'Password and signing in'] }); render(); renderEsc(false); }
    setTimeout(function () { try { document.getElementById('dzsQ').focus(); } catch (e) {} }, 30);
  }
  function close() { panel.classList.remove('on'); fab.setAttribute('aria-expanded', 'false'); fab.focus(); }
  function mount() {
    document.body.appendChild(fab); document.body.appendChild(panel);
    fab.onclick = function () { panel.classList.contains('on') ? close() : open(); };
    panel.querySelector('.dzs-x').onclick = close;
    document.getElementById('dzsForm').onsubmit = function (e) { e.preventDefault(); ask(); };
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('on')) close(); });
    window.openDozfiHelp = open;
    if (signedOutOnly) {
      var sync = function () { var auth = document.getElementById('authView'); var show = !!auth && auth.style.display !== 'none' && auth.offsetParent !== null; fab.style.display = show ? '' : 'none'; if (!show) panel.classList.remove('on'); };
      sync(); setInterval(sync, 800);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
