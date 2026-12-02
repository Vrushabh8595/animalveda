// Google Tag Manager loader. Kept in its own file because the site's
// Content-Security-Policy does not allow inline scripts.
// Not loaded on admin/author pages: their private sign-in links must never be
// sent to Google Analytics (or any third party) as page URLs.
(function (w, d, s, l, i) {
  if (/^\/(admin|author)(\/|$)/.test(w.location.pathname)) return;
  w[l] = w[l] || [];
  w[l].push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
  var f = d.getElementsByTagName(s)[0];
  var j = d.createElement(s);
  var dl = l != 'dataLayer' ? '&l=' + l : '';
  j.async = true;
  j.src = 'https://www.googletagmanager.com/gtm.js?id=' + i + dl;
  f.parentNode.insertBefore(j, f);
})(window, document, 'script', 'dataLayer', 'GTM-K6LHQZ5Q');
