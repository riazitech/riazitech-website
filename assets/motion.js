// Riazi Tech slim site motion — film + light + headings only.
// No WebGL, no layout-property animation. Transform/opacity only (Neemo motion spec §5).
(function(){
  // Word-by-word headline entrance (spec 1.3): starts ~1.2s, 0.3s per word.
  document.querySelectorAll('[data-words]').forEach(function(el){
    var words = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    el.setAttribute('aria-label', words.join(' '));
    words.forEach(function(w,i){
      var s = document.createElement('span');
      s.className = 'word'; s.textContent = w; s.setAttribute('aria-hidden','true');
      el.appendChild(s);
      if(i < words.length-1) el.appendChild(document.createTextNode(' '));
      setTimeout(function(){ s.classList.add('on'); }, 1200 + i*180);
    });
  });
  // Scroll reveals at 20% viewport entry (spec 3.1), staggered for grids (3.3).
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(e){
      if(!e.isIntersecting) return;
      var el = e.target;
      var sibs = Array.prototype.slice.call(el.parentNode.children).filter(function(c){return c.classList.contains('reveal');});
      var idx = Math.max(0, sibs.indexOf(el));
      setTimeout(function(){ el.classList.add('in'); }, idx*90);
      io.unobserve(el);
    });
  }, {threshold: 0.2});
  document.querySelectorAll('.reveal').forEach(function(el){ io.observe(el); });
  // Contact submit pulse once when form fully visible (spec 2.19).
  var btn = document.querySelector('.btn.pulse-on-view');
  if(btn){
    var io2 = new IntersectionObserver(function(es){
      es.forEach(function(e){ if(e.isIntersecting){ btn.classList.add('pulse'); io2.disconnect(); } });
    }, {threshold: 1});
    io2.observe(btn);
  }
})();

// Site piano + Bestie's spoken welcome (founder's order, Dec 28, 2026).
// Browsers forbid sound before a visitor's first tap or key press, so the
// piano starts on that first gesture and then plays on every page. It ducks
// away by itself whenever a film with sound plays, and returns afterwards.
(function(){
  var BASE = 'assets/audio/';
  var piano = new Audio(BASE + 'piano-loop.mp3');
  piano.loop = true; piano.preload = 'auto'; piano.volume = 0;
  var greet = new Audio(BASE + 'bestie-welcome.mp3');
  greet.preload = 'auto';
  var FULL = 0.42, DUCK = 0.10;
  var wantSound = sessionStorage.getItem('rt-sound') !== 'off';
  var greeted = sessionStorage.getItem('rt-greeted') === '1';
  var started = false, videoHold = false, fadeTimer = null;

  var btn = document.createElement('button');
  btn.className = 'soundbtn' + (wantSound ? '' : ' off');
  btn.type = 'button';
  btn.setAttribute('aria-pressed', wantSound ? 'true' : 'false');
  btn.textContent = wantSound ? 'Sound: On' : 'Sound: Off';
  document.body.appendChild(btn);

  function fadeTo(target, done){
    if(fadeTimer) clearInterval(fadeTimer);
    var step = (target - piano.volume) / 12;
    if(Math.abs(step) < 0.004){ piano.volume = target; if(done) done(); return; }
    fadeTimer = setInterval(function(){
      var v = piano.volume + step;
      if((step > 0 && v >= target) || (step < 0 && v <= target)){ v = target; clearInterval(fadeTimer); fadeTimer = null; if(done) done(); }
      piano.volume = Math.max(0, Math.min(1, v));
    }, 60);
  }
  function startPiano(){
    if(!wantSound) return;
    if(started){ if(piano.paused && !videoHold) piano.play().catch(function(){}); if(!videoHold) fadeTo(FULL); return; }
    started = true;
    var t = parseFloat(sessionStorage.getItem('rt-piano-t') || '0');
    piano.play().then(function(){
      if(t > 0 && piano.duration && t < piano.duration){ try{ piano.currentTime = t; }catch(e){} }
      if(!greeted){
        greeted = true; sessionStorage.setItem('rt-greeted', '1');
        piano.volume = DUCK;
        greet.play().catch(function(){ fadeTo(FULL); });
        greet.onended = function(){ if(!videoHold) fadeTo(FULL); };
      } else { fadeTo(FULL); }
    }).catch(function(){ started = false; });
  }
  function stopPiano(){
    fadeTo(0, function(){ piano.pause(); });
    greet.pause();
  }
  ['pointerdown','keydown','touchstart'].forEach(function(ev){
    document.addEventListener(ev, function(){ startPiano(); }, {once:false});
  });
  btn.addEventListener('click', function(e){
    e.stopPropagation();
    wantSound = !wantSound;
    sessionStorage.setItem('rt-sound', wantSound ? 'on' : 'off');
    btn.className = 'soundbtn' + (wantSound ? '' : ' off');
    btn.setAttribute('aria-pressed', wantSound ? 'true' : 'false');
    btn.textContent = wantSound ? 'Sound: On' : 'Sound: Off';
    if(wantSound){ started = false; startPiano(); } else { stopPiano(); }
  });
  document.querySelectorAll('video').forEach(function(v){
    if(v.muted) return;
    v.addEventListener('play', function(){ videoHold = true; if(started) fadeTo(0, function(){ piano.pause(); }); greet.pause(); });
    var release = function(){
      // If another film with sound is playing (this one was stopped by the
      // one-sound-at-a-time rule below), the piano stays down.
      var other = Array.prototype.some.call(document.querySelectorAll('video'), function(o){ return o !== v && !o.muted && !o.paused; });
      if(other){ videoHold = true; return; }
      videoHold = false; if(wantSound && started){ piano.play().catch(function(){}); fadeTo(FULL); }
    };
    v.addEventListener('pause', release);
    v.addEventListener('ended', release);
  });
  setInterval(function(){ if(!piano.paused) sessionStorage.setItem('rt-piano-t', String(piano.currentTime)); }, 4000);
  window.addEventListener('pagehide', function(){ sessionStorage.setItem('rt-piano-t', String(piano.currentTime)); });
})();

// One sound at a time (founder's order, Jan 1, 2027): when a visitor starts
// one film, every other film on the page stops by itself, so sounds never
// mix. 'play' and 'volumechange' do not bubble, so listen in the capture
// phase — this also covers any media element added to a page later. Muted
// media (the silent hero background film on the home page) makes no sound,
// so it is left exactly as it was: it neither stops others nor is stopped.
// The piano and Bestie's greeting are not page elements; the block above
// already steps them aside whenever a film plays.
(function(){
  function stopOthers(started){
    document.querySelectorAll('video, audio').forEach(function(m){
      if(m !== started && !m.muted && !m.paused){ m.pause(); }
    });
  }
  document.addEventListener('play', function(e){
    var t = e.target;
    if(!t || (t.tagName !== 'VIDEO' && t.tagName !== 'AUDIO') || t.muted) return;
    stopOthers(t);
  }, true);
  // Unmuting a film that is already playing is also a sound starting.
  document.addEventListener('volumechange', function(e){
    var t = e.target;
    if(!t || (t.tagName !== 'VIDEO' && t.tagName !== 'AUDIO') || t.muted || t.paused) return;
    stopOthers(t);
  }, true);
})();

// Big play button over the Bestie film (Dec 28): the picture must say "video".
(function(){
  document.querySelectorAll('[data-playbtn]').forEach(function(btn){
    var wrap = btn.closest('.playwrap');
    var v = wrap ? wrap.querySelector('video') : null;
    if(!v) return;
    btn.addEventListener('click', function(){ v.play().catch(function(){}); });
    v.addEventListener('play', function(){ btn.style.display = 'none'; });
    v.addEventListener('ended', function(){ btn.style.display = 'flex'; });
    v.addEventListener('pause', function(){ if(v.ended) btn.style.display = 'flex'; });
  });
})();
