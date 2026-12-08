(function () {
  var STORAGE_KEY = 'excel_cookie_consent';

  function applyConsent(choice) {
    if (typeof gtag !== 'function') return;
    if (choice === 'granted') {
      gtag('consent', 'update', { analytics_storage: 'granted' });
    } else {
      gtag('consent', 'update', { analytics_storage: 'denied' });
    }
  }

  // When someone rejects or withdraws consent, remove any Google Analytics cookies already set.
  function clearAnalyticsCookies() {
    var host = location.hostname.replace(/^www\./, '');
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (name === '_ga' || name.indexOf('_ga_') === 0 || name === '_gid' || name === '_gat') {
        ['', '; domain=' + host, '; domain=.' + host].forEach(function (d) {
          document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
        });
      }
    });
  }

  // The WhatsApp/email/phone floating buttons (navbar.html) sit bottom-fixed at a lower
  // z-index than the cookie bar, so the bar would otherwise cover them while visible.
  // Push them up out of the way for as long as the bar is shown, then restore them.
  function findFabStack() {
    // Several wa.me links exist (footer social icons too), so pick the one inside a fixed container.
    var waLinks = document.querySelectorAll('a[href^="https://wa.me/"]');
    for (var i = 0; i < waLinks.length; i++) {
      var el = waLinks[i].parentElement;
      while (el && el !== document.body) {
        if (getComputedStyle(el).position === 'fixed') return el;
        el = el.parentElement;
      }
    }
    return null;
  }

  function showBanner() {
    if (document.getElementById('cookie-consent-bar')) return;
    var bar = document.createElement('div');
    bar.id = 'cookie-consent-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Cookie choice');
    bar.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:9999;background-color:#00396F;box-shadow:0 -4px 12px rgba(0,0,0,0.15);';
    bar.innerHTML =
      '<div class="container mx-auto px-4 md:px-16 py-3 md:py-4 flex flex-col md:flex-row items-center justify-between gap-3 md:gap-4">' +
        '<p class="text-white text-xs md:text-sm font-roboto leading-relaxed max-w-2xl text-center md:text-left">' +
          'May we use Google Analytics cookies to count visits and see which pages help our customers? ' +
          'They stay off unless you choose Accept. We use no advertising cookies. ' +
          '<a href="/our-policy#cookie-policy" class="underline hover:text-orange-300">Learn more</a>' +
        '</p>' +
        '<div class="flex gap-3 flex-shrink-0">' +
          '<button type="button" id="cookie-reject-btn" class="bg-white text-[#00396F] text-sm font-roboto font-semibold py-2 px-6 rounded-full hover:bg-gray-100 transition duration-200 min-w-[7rem]">Reject</button>' +
          '<button type="button" id="cookie-accept-btn" class="bg-orange-500 text-white text-sm font-roboto font-semibold py-2 px-6 rounded-full hover:bg-orange-600 transition duration-200 min-w-[7rem]">Accept</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(bar);

    var fabStack = null;
    var fabOriginalBottom = null;
    var fabObserver = null;
    var dismissed = false;

    function shiftFabStack(el) {
      fabStack = el;
      fabOriginalBottom = el.style.bottom;
      var shift = bar.getBoundingClientRect().height + 12;
      el.style.bottom = 'calc(5rem + ' + shift + 'px)';
    }

    // navbar.html (which contains the WhatsApp/email/phone buttons) is fetched
    // asynchronously and may not have loaded yet when this banner first shows.
    // Try immediately, and if not found, watch the DOM until it appears.
    var immediateFab = findFabStack();
    if (immediateFab) {
      shiftFabStack(immediateFab);
    } else {
      fabObserver = new MutationObserver(function () {
        if (dismissed) { fabObserver.disconnect(); return; }
        var found = findFabStack();
        if (found) {
          shiftFabStack(found);
          fabObserver.disconnect();
        }
      });
      fabObserver.observe(document.body, { childList: true, subtree: true });
    }

    function dismiss(choice) {
      dismissed = true;
      try { localStorage.setItem(STORAGE_KEY, choice); } catch (e) {}
      applyConsent(choice);
      if (choice !== 'granted') clearAnalyticsCookies();
      bar.remove();
      if (fabObserver) fabObserver.disconnect();
      if (fabStack) {
        if (fabOriginalBottom) { fabStack.style.bottom = fabOriginalBottom; }
        else { fabStack.style.removeProperty('bottom'); }
      }
    }

    document.getElementById('cookie-accept-btn').addEventListener('click', function () { dismiss('granted'); });
    document.getElementById('cookie-reject-btn').addEventListener('click', function () { dismiss('denied'); });
  }

  // "Cookie settings" links (footer, policy page) reopen the banner so a visitor can change their choice.
  document.addEventListener('click', function (e) {
    var link = e.target.closest && e.target.closest('[data-cookie-settings]');
    if (!link) return;
    e.preventDefault();
    showBanner();
    var reject = document.getElementById('cookie-reject-btn');
    if (reject) reject.focus();
  });

  var stored = null;
  try { stored = localStorage.getItem(STORAGE_KEY); } catch (e) {}

  if (stored === 'granted' || stored === 'denied') {
    applyConsent(stored);
    return;
  }

  if (document.body) {
    showBanner();
  } else {
    document.addEventListener('DOMContentLoaded', showBanner);
  }
})();
