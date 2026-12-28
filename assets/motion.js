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
