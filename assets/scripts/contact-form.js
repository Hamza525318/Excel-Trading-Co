// Contact Us form: sends to the same Google Apps Script mailer as the quote form (logged to the
// Website Enquiries sheet, emailed to info@, acknowledged to the visitor). If the mailer cannot be
// reached, the visitor is shown our phone number and a ready-made email they can send instead.
(function () {
  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbyUcYOQ19D-8qSJM_knXg0vQFBlaXRJ1JBJrDECC-cOCs4vckg5ToXzYj3nu3XC5Oo0/exec'; // same as quote.js
  var form = document.getElementById('contact-form');
  if (!form) return;
  var loadedAt = Date.now();
  var btn = form.querySelector('button[type="submit"]');
  var label = btn.textContent;
  var status = document.createElement('p');
  status.setAttribute('role', 'alert');
  status.className = 'text-sm text-red-600 font-roboto mb-4';
  status.style.display = 'none';
  btn.parentNode.insertBefore(status, btn);
  var sending = false;

  function track(name, params) { if (typeof gtag === 'function') gtag('event', name, params || {}); }
  function show(msg) { status.textContent = msg; status.style.display = 'block'; }
  function reset() { sending = false; btn.disabled = false; btn.textContent = label; btn.style.opacity = ''; }

  // The message could not be sent: keep what the visitor typed and offer other ways to reach us.
  function failed(v) {
    reset();
    track('contact_send_error', { page_path: location.pathname });
    var mailto = 'mailto:info@exceltrading.in?subject=' + encodeURIComponent('Website enquiry') +
      '&body=' + encodeURIComponent(v.message + '\n\nName: ' + v.name + '\nPhone: ' + v.phone + '\nEmail: ' + v.email);
    status.textContent = 'Sorry, your message could not be sent. Please try again, call us on +91 7204435253, or ';
    var a = document.createElement('a');
    a.href = mailto;
    a.className = 'underline font-medium';
    a.textContent = 'send it from your email app';
    status.appendChild(a);
    status.appendChild(document.createTextNode('.'));
    status.style.display = 'block';
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sending) return;
    status.style.display = 'none';
    var v = {
      name: form.elements.name.value.trim(),
      email: form.elements.email.value.trim(),
      phone: form.elements.phone.value.trim(),
      message: form.elements.message.value.trim()
    };
    if (!/^[0-9+()\-\s]{7,20}$/.test(v.phone)) { show('Please enter a valid phone number.'); return; }
    sending = true; btn.disabled = true; btn.textContent = 'Sending...'; btn.style.opacity = '0.7';
    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        form: 'contact', name: v.name, email: v.email, phone: v.phone, message: v.message,
        website: form.elements._gotcha.value, openedMs: Date.now() - loadedAt, page: location.pathname
      })
    }).then(function (res) { return res.json(); }).then(function (body) {
      if (body && body.ok) {
        track('contact_submit', { method: 'mailer' });
        location.href = '/success' + (body.ref ? '?ref=' + encodeURIComponent(body.ref) : '');
        return;
      }
      // Replies starting "Please ..." are things the visitor can fix (email, phone, sending too often)
      if (body && /^Please /.test(body.error || '')) { reset(); show(body.error); return; }
      failed(v);
    }).catch(function () { failed(v); });
  });
})();
