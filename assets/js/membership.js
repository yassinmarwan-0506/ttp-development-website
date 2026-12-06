/* TTP Membership: non-intrusive pop-up + sign-up forms */
(function(){
  "use strict";

  /* ------------------------------------------------------------------
     CONFIGURATION
     ENDPOINT: the form-service URL that emails each sign-up to TTP
     (e.g. a Formspree form URL). Leave empty until it is connected;
     while empty the forms will NOT pretend to succeed.
     ------------------------------------------------------------------ */
  var ENDPOINT = "https://formspree.io/f/xrpkgowl";

  var DELAY_MS = 5000;                  // wait before the pop-up appears
  var DISMISS_DAYS = 30;                // after closing: stay away this long
  var SHOWN_DAYS = 3;                   // after showing at all: don't repeat this soon
  var DAY = 86400000;

  /* cookie storage with in-memory fallback (works even when cookies are blocked) */
  var mem = {};
  function get(k){
    try{
      var m = document.cookie.match(new RegExp('(?:^|; )' + k + '=([^;]*)'));
      if(m) return decodeURIComponent(m[1]);
    }catch(_){}
    return mem[k] || null;
  }
  function set(k, v){
    mem[k] = v;
    try{ document.cookie = k + '=' + encodeURIComponent(v) + '; max-age=31536000; path=/; SameSite=Lax'; }catch(_){}
  }
  function recent(k, days){ var t = parseInt(get(k), 10); return t && (Date.now() - t) < days * DAY; }

  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var MSG = {
    invalid: "Please enter a valid email address, for example name@example.com.",
    empty: "Please enter your email address.",
    ok: "Thank you for joining TTP Membership!",
    dup: "You're already signed up with this email. Thank you.",
    fail: "Something went wrong and your sign-up wasn't sent. Please try again in a moment.",
    off: "Membership sign-up isn't available just yet. Please check back soon."
  };

  var forms = [];
  var submitting = false;

  function status(form, text, kind){
    var s = form.querySelector('.mem-status'); if(!s) return;
    s.textContent = text || '';
    s.className = 'mem-status' + (kind ? ' is-' + kind : '');
  }
  function markDone(form){
    form.classList.add('is-done');
    var i = form.querySelector('input[type=email]'); if(i) i.setAttribute('aria-invalid', 'false');
  }
  function joined(){ return get('ttp_member_joined') === '1'; }

  function submit(form){
    if(submitting) return;
    var input = form.querySelector('input[type=email]');
    var hp = form.querySelector('input[name=_gotcha]');
    var email = (input.value || '').trim();
    status(form, '', '');
    input.removeAttribute('aria-invalid');
    if(!email){ input.setAttribute('aria-invalid', 'true'); status(form, MSG.empty, 'error'); input.focus(); return; }
    if(!EMAIL_RE.test(email)){ input.setAttribute('aria-invalid', 'true'); status(form, MSG.invalid, 'error'); input.focus(); return; }
    if(hp && hp.value){ done(form, email, true); return; }               // bot trap: look successful, send nothing
    if((get('ttp_member_email') || '').toLowerCase() === email.toLowerCase()){ forms.forEach(markDone); forms.forEach(function(f){ status(f, MSG.dup, 'ok'); }); set('ttp_member_joined', '1'); return; }
    if(!ENDPOINT){ status(form, MSG.off, 'error'); return; }

    submitting = true;
    var btn = form.querySelector('button[type=submit]'), label = btn.querySelector('.mem-btn-label');
    var orig = label.textContent; btn.disabled = true; label.textContent = 'Sending…';
    var payload = {
      email: email,
      source: form.getAttribute('data-source') || 'website',
      page: location.pathname.split('/').pop() || 'index.html',
      signed_up_at: new Date().toISOString(),
      _subject: 'New TTP Membership sign-up'
    };
    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function(r){
      if(!r.ok) throw new Error('HTTP ' + r.status);
      done(form, email, false);
    }).catch(function(){
      status(form, MSG.fail, 'error');
    }).then(function(){
      submitting = false; btn.disabled = false; label.textContent = orig;
    });
  }
  function done(form, email, silent){
    if(!silent){ set('ttp_member_joined', '1'); set('ttp_member_email', email); }
    forms.forEach(function(f){ markDone(f); status(f, MSG.ok, 'ok'); });
    if(pop){ var later = pop.querySelector('.mem-later'); if(later) later.hidden = true; setTimeout(function(){ closePop(false); }, 6000); }
  }

  function wire(form){
    forms.push(form);
    form.addEventListener('submit', function(e){ e.preventDefault(); submit(form); });
    var i = form.querySelector('input[type=email]');
    i.addEventListener('input', function(){ i.removeAttribute('aria-invalid'); var s = form.querySelector('.mem-status'); if(s && s.classList.contains('is-error')) status(form, '', ''); });
  }

  /* ---------------- pop-up ---------------- */
  var pop = null, timer = null;
  var X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  function build(){
    pop = document.createElement('aside');
    pop.className = 'mem-pop';
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', 'TTP Membership');
    pop.innerHTML =
      '<button type="button" class="mem-x" aria-label="Close membership pop-up">' + X + '</button>' +
      '<p class="eyebrow mem-eyebrow"><span class="dot"></span>TTP Membership</p>' +
      '<h3>Join the <span class="accent">TTP</span> community</h3>' +
      '<p class="mem-pop-text">Members get access to exclusive benefits, special offers, partner rewards and future member-only opportunities.</p>' +
      '<form class="mem-form" data-source="popup" novalidate>' +
        '<label class="mem-label" for="mem-email-pop" style="position:absolute;left:-9999px">Your email address</label>' +
        '<div class="mem-row"><input id="mem-email-pop" name="email" type="email" inputmode="email" autocomplete="email" placeholder="Your email address" required>' +
        '<button class="btn btn-primary" type="submit"><span class="mem-btn-label">Become a Member</span></button></div>' +
        '<input class="mem-hp" type="text" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true">' +
        '<p class="mem-status" role="status" aria-live="polite"></p>' +
        '<p class="mem-note">Your email is used only for TTP membership communications.</p>' +
      '</form>' +
      '<button type="button" class="mem-later">No thanks</button>';
    document.body.appendChild(pop);
    wire(pop.querySelector('form'));
    pop.querySelector('.mem-x').addEventListener('click', function(){ closePop(true); });
    pop.querySelector('.mem-later').addEventListener('click', function(){ closePop(true); });
    pop.addEventListener('keydown', function(e){ if(e.key === 'Escape') closePop(true); });
  }
  function closePop(remember){
    if(!pop) return;
    if(remember) set('ttp_member_dismissed', String(Date.now()));
    pop.classList.remove('is-open');
    setTimeout(function(){ if(pop && !pop.classList.contains('is-open')) pop.setAttribute('hidden', ''); }, 600);
  }
  function busy(){
    if(document.body.classList.contains('menu-open')) return true;
    var a = document.activeElement;
    if(a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT')) return true;
    var sec = document.getElementById('membership');
    if(sec){ var r = sec.getBoundingClientRect(); if(r.top < innerHeight && r.bottom > 0) return true; }
    return false;
  }
  function tryShow(tries){
    if(joined() || recent('ttp_member_dismissed', DISMISS_DAYS) || recent('ttp_member_shown', SHOWN_DAYS)) return;
    if(busy()){ if(tries < 6) timer = setTimeout(function(){ tryShow(tries + 1); }, 8000); return; }
    if(!pop) build();
    pop.removeAttribute('hidden');
    set('ttp_member_shown', String(Date.now()));
    requestAnimationFrame(function(){ requestAnimationFrame(function(){ pop.classList.add('is-open'); }); });
  }

  function init(){
    document.querySelectorAll('[data-membership-form]').forEach(wire);
    if(joined()) forms.forEach(function(f){ markDone(f); status(f, "You're already a TTP member. Thank you.", 'ok'); });
    if(!joined() && !recent('ttp_member_dismissed', DISMISS_DAYS) && !recent('ttp_member_shown', SHOWN_DAYS)){
      timer = setTimeout(function(){ tryShow(0); }, DELAY_MS);
    }
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

})();
