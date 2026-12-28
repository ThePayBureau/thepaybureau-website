/* One enquiry form, three routes: /contact, /contact?type=early-access and /contact?type=demo */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var form = $('fm'), status = $('fs'), button = $('go'), busy = false;
  var radios = [].slice.call(form.elements.enquiry);
  var SUBJECT = { 'early-access': 'Early access request', demo: 'Demo request', question: 'General enquiry' };
  var ERROR = {
    name: 'Enter your full name.',
    email: 'Enter a valid email address, for example alex@example.com.',
    company: 'Enter your bureau or business name.',
    message: 'Tell us what you’d like help with.'
  };
  /* Only a page label is sent, never the referring address itself. */
  var PAGE = { '': 'Homepage', pricing: 'Pricing', about: 'About us', roadmap: 'Roadmap', updates: 'What’s new', security: 'Security', 'service-overview': 'Service overview', privacy: 'Privacy', terms: 'Terms', dpa: 'DPA', 'anti-bribery': 'Anti-bribery', cookies: 'Cookies' };
  var source = 'Website';
  try {
    var from = new URL(document.referrer);
    if (from.origin === location.origin) source = PAGE[from.pathname.replace(/^\/|\/$|\.html$/g, '').replace(/^index$/, '')] || 'Website';
  } catch (e) { /* no referrer */ }

  form.noValidate = true;
  function picked() { return radios.filter(function (r) { return r.checked; })[0]; }
  function show() {
    var r = picked(), d = r.dataset, general = r.value === 'question';
    $('ih').textContent = d.h; $('ip').textContent = d.p; button.textContent = d.b;
    $('ml').textContent = d.m + (general ? '' : ' (optional)');
    $('message').required = general; $('ex').hidden = general;
    if (!general) error('message', '');
  }
  function error(name, text) {
    var el = $(name + '-e'), field = $(name);
    el.textContent = text; el.hidden = !text;
    if (text) field.setAttribute('aria-invalid', 'true'); else field.removeAttribute('aria-invalid');
  }
  function check(name) {
    var field = $(name), empty = field.required && !field.value.trim();
    var bad = empty || (name === 'email' && !/^\S+@[^\s@]+\.[^\s@]+$/.test(field.value.trim()));
    error(name, bad ? ERROR[name] : ''); return !bad;
  }

  var want = new URLSearchParams(location.search).get('type');
  radios.forEach(function (r) {
    if (r.value === want) r.checked = true;
    r.addEventListener('change', function () {
      show(); history.replaceState(null, '', location.pathname + (r.value === 'question' ? '' : '?type=' + r.value));
    });
  });
  show();
  Object.keys(ERROR).forEach(function (name) {
    $(name).addEventListener('input', function () { if ($(name).hasAttribute('aria-invalid')) check(name); });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault(); if (busy) return;
    var bad = Object.keys(ERROR).filter(function (n) { return !check(n); });
    status.textContent = ''; status.className = 'st0';
    if (bad.length) { $(bad[0]).focus(); return; }
    var r = picked(), v = function (n) { return $(n).value.trim(); };
    var body = {
      access_key: form.elements.access_key.value, subject: SUBJECT[r.value], from_name: 'BureauFlow website', replyto: v('email'),
      enquiry_type: r.dataset.h, name: v('name'), email: v('email'), company: v('company'), source: source, message: v('message') || 'No message given'
    };
    if (form.elements.botcheck.checked) body.botcheck = true;
    if (r.value !== 'question') { body.payrolls_managed = v('payrolls') || 'Not given'; body.current_payroll_software = v('software') || 'Not given'; }
    busy = true; button.disabled = true; status.textContent = 'Sending your message...';
    var stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, 20000);
    fetch(form.action, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body), signal: stop.signal })
      .then(function (res) { return res.json().then(function (data) { if (!res.ok || !data.success) throw new Error('not accepted'); }); })
      .then(function () {
        var ok = $('ok'); ok.querySelector('p').textContent = r.dataset.ok; form.hidden = true; form.reset(); ok.hidden = false; ok.focus();
      })
      .catch(function () {
        status.className = 'st0 bad'; status.innerHTML = 'We couldn’t confirm that your message was sent. Please try again or email <a href="mailto:support@bureauflow.co.uk">support@bureauflow.co.uk</a>.';
      })
      .then(function () { clearTimeout(timer); busy = false; button.disabled = false; });
  });
})();
