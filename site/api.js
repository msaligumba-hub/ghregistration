/* Connects the website to the Google Apps Script backend.
 * Stands in for google.script.run, which only exists on script.google.com pages.
 * Requests are sent without Google cookies, so having several Google accounts
 * signed in does not get in the way. */
(function () {
  var API = window.__API_URL;

  function post(fn, args) {
    return fetch(API, {
      method: 'POST',
      // text/plain keeps this a "simple" request, so the browser skips the CORS preflight Apps Script can't answer
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ fn: fn, args: args }),
      credentials: 'omit',
      redirect: 'follow'
    }).then(function (r) {
      if (!r.ok) throw new Error('Server error (' + r.status + ')');
      return r.json();
    }).then(function (d) {
      if (d && d.__error) throw new Error(d.__error);
      return d ? d.result : null;
    });
  }

  function runner(ok, fail) {
    return new Proxy({}, {
      get: function (_, name) {
        if (name === 'withSuccessHandler') return function (h) { return runner(h, fail); };
        if (name === 'withFailureHandler') return function (h) { return runner(ok, h); };
        return function () {
          var args = Array.prototype.slice.call(arguments);
          post(name, args).then(function (r) { if (ok) ok(r); }, function (e) { if (fail) fail(e); });
        };
      }
    });
  }

  window.google = { script: { run: runner(null, null) } };

  window.__bootPromise = fetch(API + '?action=boot', { credentials: 'omit', redirect: 'follow' })
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function (d) { if (d.__error) throw new Error(d.__error); return d; })
    .catch(function (e) {
      var show = function () {
        document.body.innerHTML = '<div style="font:17px/1.5 system-ui,sans-serif;max-width:520px;margin:15vh auto;padding:24px;text-align:center">' +
          '<h2 style="color:#6b1f3a">Can\'t connect right now</h2><p>Please check your internet connection and refresh the page. If it keeps happening, contact the church office.</p></div>';
      };
      if (document.body) show(); else document.addEventListener('DOMContentLoaded', show);
      throw e;
    });
})();
