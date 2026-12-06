/* TTP carousels: looping, swipe/drag/arrow controlled, with marquee or stepped auto-advance */
(function(){
  "use strict";
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SPEED = 30;      // marquee px/s
  var DWELL = 3400;    // step mode dwell (ms)
  var SLIDE = 520;     // step mode transition (ms)
  var ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="PATH"/></svg>';

  function ease(t){ return 1 - Math.pow(1 - t, 3); }
  function mk(tag, cls, html){ var e = document.createElement(tag); if(cls) e.className = cls; if(html) e.innerHTML = html; return e; }

  function Car(root){
    var win = root.querySelector('.mcar-window'), track = root.querySelector('.mcar-track');
    if(!win || !track || track.children.length < 2) return;
    var n = track.children.length, step = root.getAttribute('data-mode') === 'step';
    Array.prototype.forEach.call(track.children, function(c, i){ c.setAttribute('data-i', i); });
    var x = 0, stride = 1, tween = null, drag = null;
    var visible = false, hover = false, focusIn = false, userPaused = false, holdUntil = 0, dwell = 0, last = 0, raf = 0;

    root.classList.add('is-live');
    root.setAttribute('tabindex', '-1');

    // ---- controls
    var ctrl = mk('div', 'mcar-ctrl');
    var prev = mk('button', 'mcar-btn', ARROW.replace('PATH', 'M15 5l-7 7 7 7')); prev.type = 'button'; prev.setAttribute('aria-label', 'Previous');
    var next = mk('button', 'mcar-btn', ARROW.replace('PATH', 'M9 5l7 7-7 7')); next.type = 'button'; next.setAttribute('aria-label', 'Next');
    var mid = mk('div', 'mcar-mid'), dots = null, pauseBtn = null;
    if(step){
      dots = mk('div', 'mcar-dots');
      for(var i = 0; i < n; i++){
        (function(i){
          var b = mk('button'); b.type = 'button'; b.textContent = track.querySelector('[data-i="' + i + '"]').getAttribute('data-label') || '';
          b.setAttribute('aria-label', 'Show ' + (track.querySelector('[data-i="' + i + '"]').getAttribute('data-label') || ('item ' + (i + 1))));
          b.addEventListener('click', function(){ goTo(i); });
          dots.appendChild(b);
        })(i);
      }
      mid.appendChild(dots);
    }
    pauseBtn = mk('button', 'mcar-pause mono'); pauseBtn.type = 'button';
    function labelPause(){ pauseBtn.textContent = userPaused ? 'Resume scrolling' : 'Pause scrolling'; pauseBtn.setAttribute('aria-pressed', userPaused ? 'true' : 'false'); }
    labelPause();
    pauseBtn.addEventListener('click', function(){ userPaused = !userPaused; labelPause(); });
    if(!reduced) mid.appendChild(pauseBtn);
    ctrl.appendChild(prev); ctrl.appendChild(mid); ctrl.appendChild(next);
    root.appendChild(ctrl);

    // ---- geometry
    function measure(){
      var a = track.children[0], b = track.children[1];
      var ns = b.offsetLeft - a.offsetLeft;
      if(ns > 0 && ns !== stride){ x = x / stride * ns; if(tween){ tween.from *= ns / stride; tween.to *= ns / stride; } stride = ns; }
    }
    function sysFlag(el){
      el.querySelectorAll('video').forEach(function(v){ v._sys = true; setTimeout(function(){ v._sys = false; }, 250); });
    }
    function normalize(){
      var g = 0;
      while(x <= -stride && g++ < 20){
        var f = track.children[0]; sysFlag(f); track.appendChild(f);
        x += stride; if(tween){ tween.from += stride; tween.to += stride; } if(drag) drag.base += stride;
      }
      while(x > 0 && g++ < 40){
        var l = track.children[n - 1]; sysFlag(l); track.insertBefore(l, track.firstChild);
        x -= stride; if(tween){ tween.from -= stride; tween.to -= stride; } if(drag) drag.base -= stride;
      }
    }
    function paint(){
      track.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)';
      if(dots){
        var idx = parseInt(track.children[Math.min(n - 1, Math.round(-x / stride))].getAttribute('data-i'), 10);
        if(tween) idx = parseInt(track.children[Math.min(n - 1, Math.max(0, Math.round(-tween.to / stride)))].getAttribute('data-i'), 10);
        Array.prototype.forEach.call(dots.children, function(d, k){ if(k === idx) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
      }
    }
    function animateTo(target, ms){
      measure();
      if(reduced || ms === 0){ x = target; tween = null; normalize(); paint(); return; }
      tween = { from: x, to: target, t0: performance.now(), ms: ms || SLIDE };
      dwell = 0; kick();
    }
    function slideBy(d, hold){
      measure();
      var base = tween ? tween.to : x;
      var target = Math.round(base / stride) * stride - d * stride;
      if(hold) holdUntil = performance.now() + 2500;
      animateTo(target, SLIDE);
    }
    function goTo(i){
      measure();
      var cur = parseInt(track.children[Math.min(n - 1, Math.max(0, Math.round(-x / stride)))].getAttribute('data-i'), 10);
      var d = ((i - cur) % n + n) % n; if(d > n / 2) d -= n;
      holdUntil = performance.now() + 2500;
      if(d !== 0) animateTo(Math.round(x / stride) * stride - d * stride, SLIDE);
    }
    prev.addEventListener('click', function(){ slideBy(-1, true); });
    next.addEventListener('click', function(){ slideBy(1, true); });

    // ---- loop
    function unmutedPlaying(){
      var v = root.querySelectorAll('video'), i;
      for(i = 0; i < v.length; i++){ if(!v[i].paused && !v[i].muted) return true; }
      return false;
    }
    function auto(){
      if(reduced || !visible || userPaused || hover || focusIn || drag || document.hidden) return false;
      if(performance.now() < holdUntil) return false;
      if(unmutedPlaying()) return false;
      return true;
    }
    function frame(t){
      raf = 0;
      var dt = Math.min(64, t - (last || t)); last = t;
      if(tween){
        var p = Math.min(1, (t - tween.t0) / tween.ms);
        x = tween.from + (tween.to - tween.from) * ease(p);
        if(p >= 1){ x = tween.to; tween = null; }
        normalize(); paint();
      } else if(!drag && auto()){
        if(step){
          dwell += dt;
          if(dwell >= DWELL){ dwell = 0; slideBy(1, false); }
        } else {
          x -= SPEED * dt / 1000; normalize(); paint();
        }
      } else if(!drag && step){ dwell = 0; }
      if(visible && !reduced) raf = requestAnimationFrame(frame); else last = 0;
    }
    function kick(){ if(!raf && (visible || tween)){ last = 0; raf = requestAnimationFrame(frame); } }

    new IntersectionObserver(function(en){ visible = en[0].isIntersecting; if(visible) kick(); }, {threshold: 0}).observe(root);
    if(window.ResizeObserver) new ResizeObserver(function(){ measure(); paint(); }).observe(win); else addEventListener('resize', function(){ measure(); paint(); });
    document.addEventListener('visibilitychange', function(){ if(!document.hidden) kick(); });

    // ---- hover / focus
    root.addEventListener('pointerenter', function(e){ if(e.pointerType === 'mouse') hover = true; });
    root.addEventListener('pointerleave', function(e){ if(e.pointerType === 'mouse'){ hover = false; holdUntil = Math.max(holdUntil, performance.now() + 450); } });
    root.addEventListener('focusin', function(e){
      var fv = false; try{ fv = e.target.matches(':focus-visible'); }catch(_){}
      if(fv){
        focusIn = true;
        var s = e.target.closest('.mcar-slide');
        if(s && s.parentNode === track){
          measure();
          var pos = Array.prototype.indexOf.call(track.children, s);
          var k = Math.max(1, Math.round((win.clientWidth + 1) / stride));
          if(pos >= 0 && (pos < Math.round(-x / stride) || pos > Math.round(-x / stride) + k - 1)){
            win.scrollLeft = 0; animateTo(-pos * stride, SLIDE);
          }
        }
      }
    });
    root.addEventListener('focusout', function(){ focusIn = false; });
    win.addEventListener('scroll', function(){ win.scrollLeft = 0; });
    root.addEventListener('keydown', function(e){
      if(e.key === 'ArrowLeft'){ slideBy(-1, true); }
      else if(e.key === 'ArrowRight'){ slideBy(1, true); }
    });

    // ---- drag / swipe
    win.addEventListener('dragstart', function(e){ e.preventDefault(); });
    win.addEventListener('pointerdown', function(e){
      if(e.pointerType === 'mouse' && e.button !== 0) return;
      if(e.target.closest('.snd-btn')) return;
      var vc = e.target.closest('video');
      if(vc){ var r = vc.getBoundingClientRect(); if(e.clientY > r.bottom - 54) return; }
      measure();
      tween = null;
      drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, base: x, locked: false, pt: e.pointerType, lastX: e.clientX, lastT: performance.now(), v: 0, moved: 0 };
    });
    win.addEventListener('pointermove', function(e){
      if(!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
      if(!drag.locked){
        if(Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)){
          drag.locked = true; root.classList.add('dragging');
          try{ win.setPointerCapture(e.pointerId); }catch(_){}
        } else if(Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)){ drag = null; return; }
        else return;
      }
      var now = performance.now();
      drag.v = (e.clientX - drag.lastX) / Math.max(1, now - drag.lastT);
      drag.lastX = e.clientX; drag.lastT = now;
      x = drag.base + dx; drag.moved = dx;
      normalize(); paint();
    });
    function end(e){
      if(!drag || (e && e.pointerId !== drag.id)) return;
      var d = drag; drag = null; root.classList.remove('dragging');
      if(!d.locked) return;
      suppress = true; setTimeout(function(){ suppress = false; }, 50);
      holdUntil = performance.now() + (d.pt === 'mouse' ? 450 : 2500);
      if(step){
        var dx = e ? e.clientX - d.sx : d.moved;
        var s0 = Math.round(-(x - dx) / stride);
        // after normalisation, derive start slide from the current position and the drag distance
        var posNow = -x / stride, startPos = posNow + dx / stride, base = Math.round(startPos);
        var tgt = base;
        if(dx < -40 || d.v < -0.5) tgt = base + 1; else if(dx > 40 || d.v > 0.5) tgt = base - 1;
        animateTo(-tgt * stride, 380);
      } else {
        // let momentum carry a little, then resume drift
        var coast = Math.max(-220, Math.min(220, d.v * 180));
        if(Math.abs(coast) > 20 && !reduced) animateTo(x + coast, 520);
      }
    }
    var suppress = false;
    win.addEventListener('pointerup', end);
    win.addEventListener('pointercancel', end);
    win.addEventListener('click', function(e){ if(suppress){ e.preventDefault(); e.stopPropagation(); } }, true);

    measure(); paint(); kick();
  }

  function init(){ document.querySelectorAll('[data-carousel]').forEach(Car); }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
