(function(){
  "use strict";
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // year
  var y = document.getElementById('year'); if(y) y.textContent = new Date().getFullYear();

  // hero ready
  var hero = document.querySelector('.hero');
  if(hero){
    requestAnimationFrame(function(){ requestAnimationFrame(function(){ hero.classList.add('ready'); }); });
    setTimeout(function(){ hero.classList.add('ready'); }, 400); // fail-safe
  }

  // nav state
  var nav = document.getElementById('nav'), ticking = false;
  function onScroll(){
    if(nav) nav.classList.toggle('scrolled', window.scrollY > 80);
    ticking = false;
  }
  addEventListener('scroll', function(){ if(!ticking){ ticking = true; requestAnimationFrame(onScroll);} }, {passive:true});
  onScroll();

  // mobile menu
  var burger = document.getElementById('burger'), menu = document.getElementById('mobileMenu');
  function closeMenu(){ document.body.classList.remove('menu-open'); if(burger) burger.setAttribute('aria-expanded','false'); }
  if(burger){
    burger.addEventListener('click', function(){
      var open = document.body.classList.toggle('menu-open');
      burger.setAttribute('aria-expanded', open);
    });
  }
  if(menu){
    menu.querySelectorAll('a').forEach(function(a){ a.addEventListener('click', closeMenu); });
  }
  addEventListener('keydown', function(e){ if(e.key === 'Escape') closeMenu(); });

  // reveals (split lines + fade-ups)
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(en){
      if(en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); }
    });
  }, {threshold:.18, rootMargin:'0px 0px -6% 0px'});
  document.querySelectorAll('.rv, .sl').forEach(function(el){ io.observe(el); });

  // active nav link
  var links = document.querySelectorAll('.nav-links a');
  if(links.length){
    var secIO = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if(en.isIntersecting){
          var id = '#' + en.target.id;
          links.forEach(function(a){ if(a.getAttribute('href').charAt(0) === '#') a.classList.toggle('active', a.getAttribute('href') === id); });
        }
      });
    }, {rootMargin:'-40% 0px -55% 0px'});
    document.querySelectorAll('main section[id], header.hero[id]').forEach(function(s){ secIO.observe(s); });
  }

  // video cards: autoplay (muted) when visible, pause when not, sound toggle
  var SPK_OFF = '<svg class="off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4z"/><path d="M22 9l-6 6M16 9l6 6"/></svg>';
  var SPK_ON = '<svg class="on" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13"/></svg>';
  function sysPlay(v){ v._sys = true; var p = v.play(); setTimeout(function(){ v._sys = false; }, 300); if(p && p.catch) p.catch(function(){}); }
  function sysPause(v){ v._sys = true; v.pause(); setTimeout(function(){ v._sys = false; }, 300); }
  var cards = document.querySelectorAll('[data-video], .tcard');
  cards.forEach(function(card){
    var v = card.querySelector('video'), btn = card.querySelector('.play-btn');
    if(!v) return;
    var inCar = !!card.closest('.mcar');
    if(inCar){
      v.muted = true; v.setAttribute('muted', '');
      var sb = document.createElement('button');
      sb.type = 'button'; sb.className = 'snd-btn'; sb.innerHTML = SPK_OFF + SPK_ON;
      function sync(){ sb.setAttribute('aria-pressed', v.muted ? 'false' : 'true'); sb.setAttribute('aria-label', v.muted ? 'Turn sound on' : 'Turn sound off'); }
      sync();
      sb.addEventListener('click', function(e){
        e.stopPropagation();
        if(v.muted){
          document.querySelectorAll('.mcar video').forEach(function(o){ if(o !== v) o.muted = true; });
          v.muted = false; if(v.paused){ v._user = false; v.play().catch(function(){}); }
        } else { v.muted = true; }
      });
      v.addEventListener('volumechange', function(){
        sync();
        if(!v.muted) document.querySelectorAll('.mcar video').forEach(function(o){ if(o !== v) o.muted = true; });
      });
      card.appendChild(sb);
    }
    if(btn){
      btn.addEventListener('click', function(){
        document.querySelectorAll('main video, .page-main video').forEach(function(o){ if(o !== v && !o.muted){ o.pause(); } });
        if(card.classList.contains('tcard')) v.muted = false;
        v._user = false;
        var pp = v.play();
        if(pp && pp.catch) pp.catch(function(){ v.muted = true; v.play().catch(function(){}); });
      });
    }
    v.addEventListener('play', function(){ card.classList.add('playing'); if(!v._sys) v._user = false; });
    v.addEventListener('pause', function(){ card.classList.remove('playing'); if(!v._sys && inCar && v.isConnected) v._user = true; });
  });
  var vidIO = new IntersectionObserver(function(entries){
    entries.forEach(function(en){
      var card = en.target, v = card.querySelector('video'); if(!v) return;
      if(card.closest('.mcar')){
        if(reduced) return;
        if(en.intersectionRatio >= .4){ if(v.paused && !v._user) sysPlay(v); }
        else if(en.intersectionRatio < .15 && !v.paused){ sysPause(v); }
        if(en.intersectionRatio < .15) v._user = false;
      } else if(!en.isIntersecting && !v.paused){ v.pause(); }
    });
  }, {threshold:[0,.15,.4,.7]});
  cards.forEach(function(c){ vidIO.observe(c); });

  if(reduced) return;

  // parallax on select images
  var plx = document.querySelectorAll('[data-plx]');
  var raf = false;
  function plxTick(){
    plx.forEach(function(el){
      var r = el.getBoundingClientRect();
      var mid = r.top + r.height/2 - innerHeight/2;
      el.style.transform = 'translateY(' + (mid * -0.07) + 'px) scale(1.12)';
    });
    raf = false;
  }
  addEventListener('scroll', function(){
    if(!raf && plx.length){ raf = true; requestAnimationFrame(plxTick); }
  }, {passive:true});
  plxTick();

  // 3D tilt cards (desktop pointers only)
  var fine = matchMedia('(pointer:fine)').matches;
  if(fine){
    document.querySelectorAll('.tilt').forEach(function(card){
      card.addEventListener('mousemove', function(e){
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left)/r.width - .5;
        var y = (e.clientY - r.top)/r.height - .5;
        card.style.setProperty('--ry', (x*7).toFixed(2)+'deg');
        card.style.setProperty('--rx', (-y*7).toFixed(2)+'deg');
      });
      card.addEventListener('mouseleave', function(){
        card.style.setProperty('--rx','0deg'); card.style.setProperty('--ry','0deg');
      });
    });
  }
})();
