/* Kardan · avvio animato, logo liquido di accesso e registrazione, emblemi dei settori.
   Design approvato da Torcio il 21/12/2026. Usa GSAP (lib/gsap-3.12.5.min.js) e le maschere dei loghi originali (kardan/avvio/*.png).
   - KAV.avvio()   schermata d'avvio: la crociera in vetro diventa la K e poi «kardan» (uguale per i 3 settori e nella Prova)
   - KAV.forma(el) il logo «kardan» nasce da una goccia liquida e la schermata sotto si addensa come vapore (accesso, registrazione)
   - KAV.emblema(s) emblema del settore (solo nella scelta del settore alla registrazione)
   Con «riduci animazioni» non c'è movimento: si vede subito il logo finito. */
(function () {
  'use strict';
  var BASE = 'kardan/avvio/';
  var EMB = {
    nautica: "<svg class=\"emb\" viewBox=\"0 0 160 150\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M10 58 80 22l70 36\"/><path d=\"M20 56V108M140 56V108M6 108H154\"/><path d=\"M20 66H140\" stroke-width=\"2\"/> <path d=\"M112 36V12H146V24\"/><circle cx=\"146\" cy=\"28\" r=\"3\"/> <path d=\"M44 94H116Q110 106 98 106H62Q50 106 44 94Z\" fill=\"currentColor\" transform=\"translate(0,-6)\"/> <path d=\"M58 82V70H100L108 82\" transform=\"translate(0,-0)\"/><path d=\"M66 76h5M77 76h5M88 76h5\" stroke-width=\"2.5\"/> <path d=\"M72 70V60H88V70M80 60V48M74 48H86\"/> <path d=\"M62 96 58 108M98 96 102 108\" /> <g stroke-width=\"3\"><path d=\"M24 116V138\"/><circle cx=\"24\" cy=\"116\" r=\"4\"/><path d=\"M52 116V138M47 116H57\"/><path d=\"M82 116V138\"/><path d=\"M78 116H86\"/><path d=\"M110 116H128V122H110ZM119 122V138\" /></g></svg>",
    officina: "<svg class=\"emb\" viewBox=\"0 0 160 150\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><defs><g id=\"kav-wr\"><path d=\"M0 -48V50\" stroke-width=\"8\"/><circle cx=\"0\" cy=\"-54\" r=\"13\" stroke-width=\"7\"/><rect x=\"-5\" y=\"-76\" width=\"10\" height=\"17\" class=\"cf\" stroke=\"none\"/></g></defs> <use href=\"#kav-wr\" transform=\"translate(80 78) rotate(-45)\"/> <use href=\"#kav-wr\" transform=\"translate(80 78) rotate(45)\"/> <rect x=\"64\" y=\"6\" width=\"32\" height=\"40\" rx=\"5\" fill=\"currentColor\"/><path d=\"M64 15H96M64 23H96M64 31H96\" class=\"cs\" stroke-width=\"2.5\"/> <path d=\"M80 46V66\"/><circle cx=\"80\" cy=\"78\" r=\"9\" class=\"cf\"/><circle cx=\"80\" cy=\"78\" r=\"4\" fill=\"currentColor\"/> <path d=\"M14 112 Q80 134 146 112 L146 134 Q80 156 14 134Z\" fill=\"currentColor\" stroke-width=\"2\"/><path id=\"kav-rb-o\" d=\"M22 124 Q80 146 138 124\" fill=\"none\" stroke=\"none\"/><text font-family=\"Archivo,Inter,Arial,sans-serif\" font-weight=\"800\" font-size=\"13\" letter-spacing=\"3\" class=\"cf\" stroke=\"none\" text-anchor=\"middle\"><textPath href=\"#kav-rb-o\" startOffset=\"50%\">OFFICINA</textPath></text></svg>",
    impianti: "<svg class=\"emb\" viewBox=\"0 0 160 150\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M6 66H62Q78 66 78 82V90\" stroke-width=\"9\"/> <path d=\"M66 90H90\" stroke-width=\"9\"/> <path d=\"M38 66V48\"/><path d=\"M26 48H50\" stroke-width=\"5\"/><path d=\"M12 62V70M46 62V70\" stroke-width=\"3\" class=\"cs\"/> <path d=\"M84 104c-5-7-8-11-8-15a8 8 0 0 1 16 0c0 4-3 8-8 15z\" transform=\"translate(-6 8)\" fill=\"currentColor\"/> <path d=\"M122 4V16\"/><path d=\"M122 34a24 24 0 1 1 0 0z\" transform=\"translate(0 0)\" fill=\"none\" stroke=\"none\"/> <path d=\"M112 38c-8-6-12-12-12-20a22 22 0 0 1 44 0c0 8-4 14-12 20z\" transform=\"translate(0 20)\" fill=\"currentColor\" stroke-width=\"2\"/> <rect x=\"112\" y=\"57\" width=\"20\" height=\"13\" rx=\"3\" fill=\"currentColor\"/><path d=\"M112 63.5H132\" class=\"cs\" stroke-width=\"2\"/> <path d=\"M113 36q9 11 18 0M122 36V48\" class=\"cs\" stroke-width=\"2.5\" fill=\"none\"/> <path d=\"M30 124H130\" stroke-width=\"8\"/> <circle cx=\"26\" cy=\"124\" r=\"13\" stroke-width=\"6\"/><circle cx=\"134\" cy=\"124\" r=\"13\" stroke-width=\"6\"/> <rect x=\"8\" y=\"118\" width=\"14\" height=\"12\" class=\"cf\" stroke=\"none\"/><rect x=\"138\" y=\"118\" width=\"14\" height=\"12\" class=\"cf\" stroke=\"none\"/></svg>"
  };
  var done = null, cssOk = false, attivo = false, pronto = Promise.resolve();
  function ridotto() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function g() { return window.gsap; }

  var CSS = '' +
    '.kav{position:fixed;inset:0;z-index:100001;background:var(--bg,#06002E);display:flex;align-items:center;justify-content:center;overflow:hidden;transition:opacity .5s ease}' +
    '.kav.out{opacity:0;pointer-events:none}' +
    '.kav-s{width:320px;height:200px;flex:none;transform-origin:50% 50%}' +
    '.kav .lq{position:relative;width:320px;height:200px}.kav .lq>*{position:absolute}' +
    '.kav .gi{left:112px;top:52px;width:96px;height:96px;border-radius:24px;background:linear-gradient(180deg,#5a84ee,#2646a6);border:1px solid rgba(255,255,255,.4);box-shadow:inset 0 1px 0 rgba(255,255,255,.45),inset 0 -10px 20px rgba(10,20,80,.25),0 18px 40px rgba(20,40,120,.45);overflow:hidden;opacity:0}' +
    '.kav .gi::before{content:"";position:absolute;left:8%;right:8%;top:3%;height:38%;border-radius:50% 50% 60% 60%/60% 60% 40% 40%;background:linear-gradient(180deg,rgba(255,255,255,.34),rgba(255,255,255,0))}' +
    '.kav .gsh{position:absolute;top:-20%;bottom:-20%;width:34px;left:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.4),transparent);transform:skewX(-20deg) translateX(-80px)}' +
    '.kav .liq{left:0;top:0;width:320px;height:200px}.kav .liq>*{position:absolute}' +
    '.kav .liq img{width:auto;height:auto;max-width:none;opacity:0}' +
    '.kav .liq .mA,.kav .liq .mC{width:80.7px;height:80.7px;left:119.7px;top:59.7px}' +
    '.kav .liq .mW{width:258.3px;height:58.5px;left:31px;top:70.7px}' +
    '.kav .dt{width:6.5px;height:6.5px;border-radius:9px;background:#f2c14e;left:156.7px;top:96.9px;opacity:0}' +
    '.kav .kw2{left:31px;top:70.7px;width:258.3px;height:58.5px;opacity:0;max-width:none}' +
    '.kav.ridotto .kw2{opacity:1}' +
    /* logo di accesso e registrazione */
    '.kgl{position:relative;display:grid;place-items:center;margin:22px auto 24px;width:100%}' +
    '.kgl.s{margin:14px auto 12px}' +
    '.kgw{position:relative;width:min(250px,68vw);aspect-ratio:574/130}.kgl.s .kgw{width:min(190px,56vw)}' +
    '.kgw img{position:absolute;left:0;top:0;width:100%;height:100%;max-width:none;display:block}' +
    '.kgw .mw{opacity:0}' +
    '.kvap{will-change:filter,opacity,transform}' +
    /* emblemi dei settori */
    '.nmsett .sec .ic.emb{width:84px;height:79px;border-radius:0;background:none}.nmsett .sec .ic.emb svg{width:84px;height:79px}' +
    '.nmsett .emb .cf{fill:#0f0e3e;stroke:none}.nmsett .emb .cs{stroke:#0f0e3e}.nmsett .sec[aria-pressed="true"] .emb .cf{fill:#121e49}.nmsett .sec[aria-pressed="true"] .emb .cs{stroke:#121e49}' +
    '.nmsett .sec .ic.emb.n{color:#4b8ee8}.nmsett .sec .ic.emb.o{color:#ee7b6a}.nmsett .sec .ic.emb.a{color:#f2c14e}';

  function css() {
    if (cssOk || !document.head) return; cssOk = true;
    var st = document.createElement('style'); st.id = 'kav-css'; st.textContent = CSS; document.head.appendChild(st);
    var f = document.createElement('div');
    f.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; f.setAttribute('aria-hidden', 'true');
    f.innerHTML = '<svg width="0" height="0"><filter id="kav-f" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur id="kav-fb" in="SourceGraphic" stdDeviation="0"/><feColorMatrix mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 16 -6"/></filter>' +
      '<filter id="kav-g" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur id="kav-gb" in="SourceGraphic" stdDeviation="0"/><feColorMatrix mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 16 -6"/></filter></svg>';
    document.body ? document.body.appendChild(f) : document.documentElement.appendChild(f);
  }

  /* ---------- avvio ---------- */
  function avvio() {
    if (attivo || !document.body) return; css();
    attivo = true;
    var rid = ridotto() || !g();
    var o = document.createElement('div'); o.className = 'kav' + (rid ? ' ridotto' : ''); o.setAttribute('role', 'img'); o.setAttribute('aria-label', 'Kardan');
    o.innerHTML = '<div class="kav-s"><div class="lq"><div class="gi"><div class="gsh"></div></div>' +
      '<div class="liq"><img class="mA" src="' + BASE + 'm-a.png" alt=""><img class="mC" src="' + BASE + 'm-c.png" alt=""><img class="mW" src="' + BASE + 'm-w.png" alt=""></div>' +
      '<div class="dt"></div><img class="kw2" src="' + BASE + 'k-word.png" alt=""></div></div>';
    document.body.appendChild(o);
    var s = o.firstChild;
    function fit() { var k = Math.min(innerWidth * .92 / 320, innerHeight * .5 / 200, 1.9); s.style.transform = 'scale(' + k + ')'; }
    fit(); addEventListener('resize', fit);
    var rilasciato = false, tl = null;
    var libera;
    pronto = new Promise(function (r) { libera = r; });
    function chiudi() {
      if (rilasciato) return; rilasciato = true;
      libera(); o.classList.add('out'); removeEventListener('resize', fit); document.removeEventListener('keydown', tasto);
      setTimeout(function () { if (tl) tl.kill(); o.remove(); attivo = false; }, 600);
    }
    o.addEventListener('click', chiudi); // un tocco salta l'animazione
    function tasto(e) { if (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ') { e.preventDefault(); chiudi(); } } // anche da tastiera
    document.addEventListener('keydown', tasto);
    if (rid) { setTimeout(chiudi, 1300); return; }
    var G = g(), q = function (c) { return o.querySelector(c); };
    var fb = document.getElementById('kav-fb'), B = { v: 0 }, setB = function () { fb.setAttribute('stdDeviation', B.v); };
    var liq = q('.liq'), Fon = function () { G.set(liq, { filter: 'url(#kav-f)' }); }, Foff = function () { G.set(liq, { filter: 'none' }); };
    var gi = q('.gi'), gsh = q('.gsh'), mA = q('.mA'), mC = q('.mC'), mW = q('.mW'), dt = q('.dt'), kw = q('.kw2'), lq = q('.lq');
    tl = G.timeline({ defaults: { ease: 'power3.inOut' }, onComplete: function () { setTimeout(chiudi, 700); } });
    tl.set(gi, { opacity: 0, scale: .6, x: 0, y: 0, transformOrigin: '50% 50%' })
      .set(gsh, { x: 0 }).call(Foff)
      .set(mA, { opacity: 1, rotation: 0, transformOrigin: '50% 50%', scale: 1 })
      .set(mC, { opacity: 0, x: 0, y: 0, scale: 1, transformOrigin: '0 0' })
      .set(mW, { opacity: 0, scaleX: .82, transformOrigin: '9px 50%' })
      .set(kw, { opacity: 0 }).set(dt, { opacity: 1, left: 156.7, top: 96.9, width: 6.5, height: 6.5, xPercent: 0 })
      .set(lq, { opacity: 1 })
      .to(gi, { opacity: 1, scale: 1, duration: .7, ease: 'back.out(1.6)' }, 0)
      .to(gsh, { x: 190, duration: .9, ease: 'power2.inOut' }, .5)
      /* la crociera fa due giri completi, accelerando e frenando */
      .to(mA, { rotation: 720, duration: 2.0, ease: 'power2.inOut' }, .35)
      .to(gi, { scale: 1.04, duration: .5, yoyo: true, repeat: 1, ease: 'sine.inOut' }, .8)
      /* si scioglie da crociera a K mentre gira ancora; la K arriva girando */
      .call(Fon, null, 1.2)
      .to(B, { v: 5, duration: .5, ease: 'power2.in', onUpdate: setB }, 1.2)
      .to(mA, { opacity: 0, duration: .4, ease: 'none' }, 1.55)
      .set(mC, { rotation: -360, transformOrigin: '50% 50%' }, 1.2)
      .to(mC, { opacity: 1, duration: .4, ease: 'none' }, 1.6)
      .to(mC, { rotation: 0, duration: 1.1, ease: 'power3.out' }, 1.4)
      .to(dt, { top: 106.9, left: 157.4, duration: .8 }, 1.5)
      .to(B, { v: 0, duration: .6, ease: 'power2.out', onUpdate: setB }, 1.95)
      /* il vetro si ritira dentro la K */
      .to(gi, { scale: .22, opacity: 0, duration: .6, ease: 'power3.in' }, 1.55)
      .call(Foff, null, 2.6)
      .set(mC, { transformOrigin: '0 0' }, 2.6)
      /* la K va a posto */
      .to(mC, { x: -99, y: 4.5, scale: .87, duration: .9 }, 2.7)
      .to(dt, { left: 52.9, top: 105.1, width: 5, height: 5, duration: .9 }, 2.7)
      /* liquido: dalla K alla scritta */
      .call(Fon, null, 3.5)
      .to(B, { v: 4, duration: .4, ease: 'power2.in', onUpdate: setB }, 3.5)
      .to(mC, { opacity: 0, duration: .35, ease: 'none' }, 3.75)
      .to(mW, { opacity: 1, scaleX: 1, duration: .7, ease: 'power3.out' }, 3.7)
      .to(B, { v: 0, duration: .6, ease: 'power2.out', onUpdate: setB }, 4.05)
      .call(Foff, null, 4.7)
      .to(kw, { opacity: 1, duration: .25, ease: 'none' }, 4.7)
      .to([mW, dt], { opacity: 0, duration: .2, ease: 'none' }, 4.8);
    /* sicurezza: se qualcosa si blocca, dopo 12 secondi si chiude comunque */
    setTimeout(chiudi, 12000);
  }

  /* ---------- logo liquido + vapore (accesso, registrazione) ---------- */
  // root: la schermata (#nmfb). Cambia l'immagine del logo con la scritta «kardan» che nasce da una goccia e
  // fa comparire il resto da «vapore» (sfocato e trasparente → nitido), un pezzo dopo l'altro.
  function pezzi(box, skip) {
    var out = [];
    Array.prototype.forEach.call(box.children, function (c) {
      if (c === skip || c.classList.contains('kgl') || c.classList.contains('kfirma') || c.classList.contains('cpy')) return;
      if (c.tagName === 'FORM') { Array.prototype.forEach.call(c.children, function (d) { if (d.classList && d.classList.contains('nmsett')) Array.prototype.forEach.call(d.children, function (e) { out.push(e); }); else out.push(d); }); }
      else out.push(c);
    });
    return out;
  }
  function forma(root, opz) {
    opz = opz || {}; css();
    var box = root && root.querySelector('.box'), img = box && box.querySelector('img.logo'); if (!box || !img) return;
    var gl = document.createElement('div'); gl.className = 'kgl' + (opz.piccolo ? ' s' : '');
    gl.innerHTML = '<div class="kgw"><img class="mw" src="' + BASE + 'm-w.png" alt=""><img class="kk" src="' + BASE + 'k-word.png" alt="Kardan"></div>';
    img.replaceWith(gl);
    var rest = pezzi(box, null), gw = gl.firstChild, mw = gw.querySelector('.mw'), kk = gw.querySelector('.kk');
    if (ridotto() || !g() || opz.fermo) return; // niente movimento: schermata già finita
    var G = g(), fb = document.getElementById('kav-gb'), B = { v: 0 }, k = gw.offsetWidth / 170 || 1.4;
    function setB() { fb.setAttribute('stdDeviation', B.v * k); }
    rest.forEach(function (e) { e.classList.add('kvap'); });
    G.set(gw, { filter: 'url(#kav-g)' }); G.set(mw, { opacity: 1, scaleX: .08, scaleY: .5, transformOrigin: '50% 50%' }); G.set(kk, { opacity: 0 });
    G.set(rest, { opacity: 0, y: 16, scaleY: .97, filter: 'blur(16px)', transformOrigin: '50% 0' });
    function parti() {
      if (!gw.isConnected) return;
      var tl = G.timeline({ defaults: { ease: 'power2.out' } });
      tl.call(function () { B.v = 10; setB(); }, null, 0)
        .to(mw, { scaleX: 1, scaleY: 1, duration: 1.3, ease: 'power3.out' }, .15)
        .to(B, { v: 0, duration: 1.3, ease: 'power2.inOut', onUpdate: setB }, .3)
        .set(gw, { filter: 'none' }, 1.65).set(kk, { opacity: 1 }, 1.65).set(mw, { opacity: 0 }, 1.65)
        .to(rest, { opacity: 1, y: 0, scaleY: 1, filter: 'blur(0px)', duration: 1.0, stagger: opz.passo || .12, clearProps: 'filter,opacity,transform,willChange' }, 1.3);
    }
    var sicuro = setTimeout(function () { G.set(rest, { clearProps: 'filter,opacity,transform' }); G.set(gw, { filter: 'none' }); G.set(kk, { opacity: 1 }); G.set(mw, { opacity: 0 }); }, 14000);
    pronto.then(function () { clearTimeout(sicuro); parti(); setTimeout(function () { /* rete di sicurezza */ G.set(rest, { clearProps: 'filter,opacity,transform' }); }, 5000); });
  }

  function emblema(k) { return EMB[k] || ''; }

  window.KAV = { avvio: avvio, forma: forma, emblema: emblema, ridotto: ridotto, base: BASE + 'k-word.png' };
})();
