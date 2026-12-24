/* Soluna IA — interações do site (home e contato). Cada bloco só roda se os elementos existirem na página. */
(function () {
  'use strict';

  // ---------- Configuração ----------
  var CONFIG = {
    whatsapp: '5511924574553',
    // Vazio = o formulário abre o WhatsApp com o pedido preenchido (padrão).
    // Com uma URL (Formspree, Web3Forms…), o pedido é enviado por POST {nome, whatsapp, tipo, mensagem}.
    formEndpoint: ''
  };

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v) { return Math.max(0, Math.min(1, v)); };
  var isMob = function () { return window.innerWidth < 820; };
  var wa = function (t) { return 'https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent(t); };
  var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var NAV = ['servicos', 'agentes', 'portfolio', 'cases', 'precos'];
  var state = { step: 0, shown: 0, active: '', portIdx: 0, proc: -1, lastY: 0, drawer: false, glass: null, hidden: null };

  // ---------- Revelação ao rolar ----------
  var io;
  function setupReveal() {
    if (rm) return;
    var mob = isMob(); // lido uma vez: innerWidth dentro do laço refaria o layout a cada elemento
    var words = $$('[data-word]');
    var tops = [];
    words.forEach(function (w) { var t = Math.round(w.parentNode.offsetTop); if (tops.indexOf(t) < 0) tops.push(t); });
    tops.sort(function (a, b) { return a - b; });
    words.forEach(function (w) { w.setAttribute('data-delay', 160 + tops.indexOf(Math.round(w.parentNode.offsetTop)) * 110); });

    // Alvo do observador de cada elemento, decidido antes das escritas de estilo abaixo (evita recalcular o layout).
    // Um elemento deslocado para fora de um pai com overflow:hidden (palavras do H1, títulos)
    // nunca "intersecta"; nesses casos observa-se o pai. Idem para os recortados por clip-path (cards de Serviços).
    var targets = $$('[data-reveal],[data-count],[data-draw]').map(function (el) {
      var t = el, par = el.parentElement;
      if (el.hasAttribute('data-reveal') && par && par.children.length === 1 && getComputedStyle(par).overflow === 'hidden') t = par;
      if (el.hasAttribute('data-clip-from') && par) t = par;
      return [el, t];
    });

    $$('[data-reveal]').forEach(function (el) {
      el._tr = el.style.transition; el._fin = el.style.transform || ''; el._op = el.style.opacity || '';
      var cf = el.getAttribute('data-clip-from');
      if (cf) { el._clip = el.style.clipPath || ''; el.style.clipPath = cf; }
      el.style.transition = 'none';
      var from = (mob && el.getAttribute('data-from-mob')) || el.getAttribute('data-from') || 'translateY(28px)';
      el.style.transform = from + (el._fin && !el.hasAttribute('data-replace') ? ' ' + el._fin : '');
      if (!el.hasAttribute('data-noop')) el.style.opacity = '0';
    });
    $$('[data-count]').forEach(function (el) { el.textContent = '0'; });
    $$('[data-draw]').forEach(function (svg) {
      var shapes = svg.tagName.toLowerCase() === 'svg' ? $$('path,polyline,circle', svg) : [svg];
      shapes.forEach(function (p) { p.setAttribute('pathLength', '1'); p.style.strokeDasharray = '1'; p.style.strokeDashoffset = '1'; });
    });

    io = new IntersectionObserver(function (entries) {
      var i = 0;
      entries.filter(function (e) { return e.isIntersecting; }).forEach(function (e) {
        io.unobserve(e.target);
        (e.target._revEls || []).forEach(function (el) {
          var d = el.hasAttribute('data-delay') ? +el.getAttribute('data-delay') : (i++) * 80;
          play(el, d);
        });
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    targets.forEach(function (p) {
      (p[1]._revEls = p[1]._revEls || []).push(p[0]);
      io.observe(p[1]);
    });
  }

  function play(el, d) {
    if (el.hasAttribute('data-reveal')) {
      el.style.transition = 'transform 1.2s cubic-bezier(.16,1,.3,1) ' + d + 'ms, opacity .9s ease ' + d + 'ms, clip-path 1.3s cubic-bezier(.16,1,.3,1) ' + d + 'ms';
      el.style.transform = el._fin; el.style.opacity = el._op;
      if (el._clip !== undefined) el.style.clipPath = el._clip;
      setTimeout(function () { el.style.transition = el._tr; }, d + 1500);
    }
    if (el.hasAttribute('data-count')) {
      var v = +el.getAttribute('data-count');
      setTimeout(function () {
        var t0 = performance.now();
        var tick = function (now) {
          var k = Math.min(1, (now - t0) / 1600);
          el.textContent = Math.round(v * (1 - Math.pow(1 - k, 3))).toLocaleString('pt-BR');
          if (k < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }, d);
    }
    if (el.hasAttribute('data-draw')) {
      var shapes = el.tagName.toLowerCase() === 'svg' ? $$('path,polyline,circle', el) : [el];
      shapes.forEach(function (p) { p.style.transition = 'stroke-dashoffset 1.3s cubic-bezier(.65,0,.35,1) ' + (d + 150) + 'ms'; p.style.strokeDashoffset = '0'; });
    }
  }

  // ---------- Agentes de IA: celular + etapas ----------
  var phoneTyping = $('#phone-typing');
  var typT;
  function renderPhone() {
    $$('[data-pm]').forEach(function (m) { m.style.display = +m.getAttribute('data-pm') <= state.shown ? '' : 'none'; });
  }
  function renderSteps() {
    $$('[data-step]').forEach(function (s, i) {
      var on = i === state.step;
      s.style.opacity = on ? 1 : 0.4;
      var bar = $('[data-bar]', s); if (bar) bar.style.transform = on ? 'scaleX(1)' : 'scaleX(0)';
    });
  }
  function goStep(idx) {
    if (idx === state.step) return;
    clearTimeout(typT);
    state.step = idx;
    if (idx > state.shown && !rm) {
      phoneTyping.style.display = 'flex';
      typT = setTimeout(function () { phoneTyping.style.display = 'none'; state.shown = state.step; renderPhone(); }, 850);
    } else {
      phoneTyping.style.display = 'none'; state.shown = idx; renderPhone();
    }
    renderSteps();
  }
  $$('[data-step]').forEach(function (s, i) { s.addEventListener('click', function () { goStep(i); }); });
  var stepsEl = $('#ag-steps');
  if (stepsEl) stepsEl.addEventListener('scroll', function () {
    if (!isMob()) return;
    var first = stepsEl.firstElementChild, w = first ? first.offsetWidth + 16 : 1;
    goStep(Math.max(0, Math.min(3, Math.round(stepsEl.scrollLeft / w))));
  }, { passive: true });

  // ---------- Portfólio ----------
  var portOuter = $('#port-outer'), portTrack = $('#port-track'), portCount = $('#port-count'), portEmpty = $('#port-empty');
  var portDist = 0, portTop = 0, portNoPin = false, PORT_PAD = 60; // PORT_PAD = espaço acima/abaixo da seção (padding do #port-outer)
  var portInner = portOuter && $('.port-inner', portOuter), portShots = portTrack ? $$('.port-shot', portTrack) : [];
  function setShotHeight(h) {
    portShots.forEach(function (s) {
      s.style.height = h + 'px';
      var img = $('img', s); if (img) img.setAttribute('data-hon', 'translateY(calc(-100% + ' + h + 'px))');
    });
  }
  function portItems() { return !portTrack ? [] : $$('.port-card', portTrack).filter(function (c) { return c.style.display !== 'none'; }); }
  function renderPortCount() {
    if (!portCount) return;
    var n = portItems().length;
    portCount.textContent = n ? String(state.portIdx + 1).padStart(2, '0') + ' / ' + String(n).padStart(2, '0') : '00 / 00';
  }
  function measurePort() {
    // Desktop: a seção fica presa enquanto os cards deslizam. O bloco inteiro (título, filtros,
    // prints e nomes) precisa caber na altura da tela; senão os prints encolhem ou o pin é desligado.
    if (!portOuter) return;
    var vh = window.innerHeight, room = vh - 24; // 12px de folga em cima e embaixo
    setShotHeight(250);
    portInner.style.top = '';
    portOuter.classList.remove('port-nopin');
    portNoPin = isMob() || rm;
    if (!portNoPin) {
      var contentH = portInner.offsetHeight;
      if (contentH > room) { setShotHeight(Math.max(120, 250 - (contentH - room))); contentH = portInner.offsetHeight; }
      if (contentH > room) portNoPin = true;
    }
    if (portNoPin) {
      if (!isMob()) portOuter.classList.add('port-nopin');
      portTrack.style.transform = ''; portOuter.style.height = 'auto'; return;
    }
    portDist = Math.max(0, portTrack.scrollWidth - portTrack.clientWidth);
    portTop = Math.max(12, Math.round((vh - contentH) / 2));
    portInner.style.top = portTop + 'px';
    portOuter.style.height = Math.round(contentH + portDist + PORT_PAD * 2) + 'px';
  }

  $$('[data-filter]').forEach(function (b) {
    b.addEventListener('click', function () {
      var f = b.getAttribute('data-filter');
      $$('[data-filter]').forEach(function (o) {
        var on = o === b;
        o.setAttribute('aria-pressed', on);
        o.style.background = on ? '#f5f4fb' : 'transparent';
        o.style.color = on ? '#14122b' : '#d9d6ec';
        o.style.borderColor = on ? '#f5f4fb' : 'rgba(255,255,255,.18)';
      });
      $$('.port-card', portTrack).forEach(function (c) {
        var cats = c.getAttribute('data-cats').split(' ');
        c.style.display = f === 'all' || cats.indexOf(f) >= 0 ? '' : 'none';
      });
      portEmpty.hidden = portItems().length > 0;
      state.portIdx = 0; portTrack.scrollLeft = 0; renderPortCount();
      requestAnimationFrame(function () { measurePort(); onScroll(); });
    });
  });
  if (portTrack) portTrack.addEventListener('scroll', function () {
    if (!isMob()) return;
    var first = portItems()[0], w = first ? first.offsetWidth + 20 : 1, i = Math.round(portTrack.scrollLeft / w);
    if (i !== state.portIdx) { state.portIdx = i; renderPortCount(); }
  }, { passive: true });

  // ---------- Processo ----------
  var proc = $('#proc'), procFill = $('#proc-fill');
  function renderProc(lit) {
    if (!proc) return;
    $$('[data-proc]', proc).forEach(function (nd, i) {
      var on = i < lit, n = $('[data-proc-n]', nd), t = $('[data-proc-t]', nd);
      n.style.background = on ? 'linear-gradient(135deg,#7c4dff,#3d6bf5)' : '#1a1640';
      n.style.color = on ? '#fff' : '#b6b3cf';
      n.style.borderColor = on ? 'transparent' : 'rgba(255,255,255,.14)';
      n.style.boxShadow = on ? '0 0 30px rgba(124,77,255,.55)' : 'none';
      t.style.opacity = on ? 1 : 0.75;
    });
  }

  // ---------- Rolagem ----------
  var progress = $('#progress'), header = $('#header'), servCurtain = $('#serv-curtain'), serv = $('#servicos');
  var cta = $('#cta'), ctaSun = $('#cta-sun'), footFill = $('#foot-fill');
  var pxEls = $$('[data-px]'), stepEls = $$('[data-step]'), navEls = NAV.map(function (id) { return document.getElementById(id); });
  var raf = 0;

  // Posições fixas dos itens do processo (relidas só no resize)
  var procTops = [];
  function measureProc() { procTops = !proc ? [] : $$('[data-proc]', proc).map(function (nd) { return nd.offsetTop; }); }

  function onScroll() {
    // 1) Leituras de layout (todas antes de qualquer escrita, para não forçar recálculo)
    var y = window.scrollY, vh = window.innerHeight, H = document.documentElement.scrollHeight;
    var mob = isMob();
    var navRects = navEls.map(function (e) { return e ? e.getBoundingClientRect() : null; });
    var rs = rm || !serv ? null : serv.getBoundingClientRect();
    var stepTops = mob ? [] : stepEls.map(function (e) { return e.getBoundingClientRect().top; });
    var rp = (!mob && !portNoPin && portOuter) ? portOuter.getBoundingClientRect() : null;
    var rr = proc ? proc.getBoundingClientRect() : null;
    var rc = cta ? cta.getBoundingClientRect() : null;

    // 2) Escritas
    progress.style.transform = 'scaleX(' + clamp(y / Math.max(1, H - vh)).toFixed(4) + ')';

    var g = y > 40, hide = y > state.lastY && y > 320 && !state.drawer;
    if (g !== state.glass) {
      state.glass = g;
      header.style.background = g ? 'rgba(17,14,44,.72)' : 'transparent';
      header.style.backdropFilter = header.style.webkitBackdropFilter = g ? 'blur(16px)' : 'none';
      header.style.borderBottomColor = g ? 'rgba(255,255,255,.08)' : 'transparent';
    }
    if (hide !== state.hidden) { state.hidden = hide; header.style.transform = hide ? 'translateY(-100%)' : 'translateY(0)'; }
    state.lastY = y;

    if (!rm && y < vh * 1.6) {
      var f = mob ? 0.5 : 1;
      pxEls.forEach(function (el) {
        var tr = 'translate3d(0,' + (y * +el.getAttribute('data-px') * f).toFixed(1) + 'px,0)';
        if (el.hasAttribute('data-px-sun')) { var p = clamp(y / vh); tr += ' scale(' + (1 + p * 0.25).toFixed(3) + ')'; el.style.opacity = (1 - p * 0.7).toFixed(3); }
        el.style.transform = tr;
      });
    }

    var act = '';
    navRects.forEach(function (r, i) { if (r && r.top <= vh * 0.4 && r.bottom > vh * 0.4) act = NAV[i]; });
    if (act !== state.active) {
      state.active = act;
      $$('[data-ul]').forEach(function (u) { u.style.transform = u.getAttribute('data-ul') === act ? 'scaleX(1)' : 'scaleX(0)'; });
    }

    if (rs) servCurtain.style.opacity = (1 - Math.min(clamp((vh - rs.top) / (vh * 0.55)), clamp(rs.bottom / (vh * 0.55)))).toFixed(3);

    if (!mob) {
      var idx = 0;
      stepTops.forEach(function (t, i) { if (t < vh * 0.55) idx = i; });
      goStep(idx);
      if (rp) {
        var pp = portDist > 0 ? clamp((portTop - PORT_PAD - rp.top) / portDist) : 0;
        portTrack.style.transform = 'translate3d(' + (-(pp * portDist)).toFixed(1) + 'px,0,0)';
        var n = portItems().length, pi = Math.round(pp * Math.max(0, n - 1));
        if (pi !== state.portIdx) { state.portIdx = pi; renderPortCount(); }
      }
    }

    if (rr) {
      var pr = rm ? 1 : clamp((vh * 0.62 - rr.top) / rr.height);
      procFill.style.transform = 'scaleY(' + pr.toFixed(4) + ')';
      var lit = 0;
      procTops.forEach(function (t) { if (t + 10 <= pr * rr.height) lit++; });
      if (lit !== state.proc) { state.proc = lit; renderProc(lit); }
    }

    var pc = rm || !rc ? 1 : clamp((vh - rc.top) / (rc.height * 0.9));
    if (ctaSun) ctaSun.style.transform = 'translateX(-50%) translateY(' + ((1 - pc) * 45).toFixed(2) + '%) scale(' + (0.85 + 0.15 * pc).toFixed(3) + ')';

    var pf = rm ? 1 : clamp(1 - (H - vh - y) / (vh * 0.9));
    if (footFill) footFill.style.clipPath = 'inset(0 ' + ((1 - pf) * 100).toFixed(2) + '% 0 0)';
  }
  window.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(function () { raf = 0; onScroll(); }); }, { passive: true });
  var resizeT;
  window.addEventListener('resize', function () { clearTimeout(resizeT); resizeT = setTimeout(function () { measurePort(); measureProc(); onScroll(); }, 120); });

  // ---------- Inclinação 3D, brilho e zonas de hover ----------
  var curTilt = null;
  document.addEventListener('mousemove', function (e) {
    if (isMob()) return;
    var t = e.target && e.target.closest ? e.target.closest('[data-tilt]') : null;
    if (curTilt && curTilt !== t) {
      curTilt.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg)';
      var og = $('[data-glow]', curTilt); if (og) og.style.opacity = '0';
    }
    curTilt = t; if (!t) return;
    var r = t.getBoundingClientRect(), x = e.clientX - r.left, yy = e.clientY - r.top;
    t.style.setProperty('--mx', x + 'px'); t.style.setProperty('--my', yy + 'px');
    var gl = $('[data-glow]', t); if (gl) gl.style.opacity = '1';
    if (!t.hasAttribute('data-flat') && !rm) t.style.transform = 'perspective(1000px) rotateX(' + (-(yy / r.height - 0.5) * 12).toFixed(2) + 'deg) rotateY(' + ((x / r.width - 0.5) * 12).toFixed(2) + 'deg)';
  });
  var hzSet = [];
  function hz(el, on) {
    $$('[data-hon]', el).forEach(function (ch) {
      if (ch._h0 === undefined) ch._h0 = ch.style.transform;
      ch.style.transform = on ? ch.getAttribute('data-hon') : ch._h0;
    });
  }
  function hzUpdate(target) {
    var set = [], n = target;
    while (n && n.nodeType === 1) { if (n.hasAttribute('data-hz')) set.push(n); n = n.parentNode; }
    hzSet.forEach(function (el) { if (set.indexOf(el) < 0) hz(el, false); });
    set.forEach(function (el) { if (hzSet.indexOf(el) < 0) hz(el, true); });
    hzSet = set;
  }
  document.addEventListener('mouseover', function (e) { hzUpdate(e.target); });
  document.addEventListener('focusin', function (e) { hzUpdate(e.target); });

  // ---------- Menu do celular ----------
  var drawer = $('#drawer'), drawerOpen = $('#drawer-open');
  function setDrawer(open) {
    state.drawer = open;
    drawer.hidden = !open; drawer.style.display = open ? 'flex' : '';
    drawerOpen.setAttribute('aria-expanded', open);
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) $('[data-drawer-close]', drawer).focus(); else drawerOpen.focus({ preventScroll: true });
  }
  drawerOpen.addEventListener('click', function () { setDrawer(true); });
  $$('[data-drawer-close]', drawer).forEach(function (b) { b.addEventListener('click', function () { setDrawer(false); }); });

  // ---------- Dúvidas (acordeão) ----------
  $$('[data-faq]').forEach(function (item) {
    var btn = $('button', item);
    btn.addEventListener('click', function () {
      var willOpen = btn.getAttribute('aria-expanded') !== 'true';
      $$('[data-faq]').forEach(function (o) {
        var on = o === item && willOpen, b = $('button', o);
        b.setAttribute('aria-expanded', on);
        o.style.background = on ? '#1a1640' : 'transparent';
        $('span', b).style.transform = on ? 'rotate(45deg)' : 'rotate(0deg)';
        var reg = b.parentNode.nextElementSibling; reg.style.gridTemplateRows = on ? '1fr' : '0fr'; reg.style.visibility = on ? 'visible' : 'hidden';
      });
    });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && state.drawer) setDrawer(false);
  });

  // ---------- Formulário de orçamento ----------
  var form = $('#lead-form'), sent = $('#lead-sent'), err = $('#lead-error');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    err.hidden = true;
    var d = { nome: form.nome.value.trim(), whatsapp: form.whatsapp.value.trim(), tipo: form.tipo.value, mensagem: form.mensagem.value.trim() };
    if (d.whatsapp.replace(/\D/g, '').length < 10) { err.textContent = 'Informe um WhatsApp com DDD, por exemplo (11) 90000-0000.'; err.hidden = false; form.whatsapp.focus(); return; }
    var done = function (viaWa) {
      form.hidden = true; sent.hidden = false; sent.style.display = 'flex';
      if (viaWa) {
        $('#lead-sent-title').textContent = 'Seu pedido está pronto.';
        $('#lead-sent-text').textContent = 'Abrimos o WhatsApp com a mensagem preenchida. É só tocar em enviar que eu respondo em até 24 horas.';
      }
      $('#lead-sent-title').focus();
    };
    if (CONFIG.formEndpoint) {
      fetch(CONFIG.formEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(d) })
        .then(function (r) { if (!r.ok) throw new Error(); done(false); })
        .catch(function () { err.textContent = 'Não foi possível enviar agora. Tente pelo WhatsApp: (11) 92457-4553.'; err.hidden = false; });
    } else {
      window.open(wa('Olá, Jefferson! Vim pelo seu site.\nNome: ' + d.nome + '\nWhatsApp: ' + d.whatsapp + '\nProjeto: ' + d.tipo + (d.mensagem ? '\nMensagem: ' + d.mensagem : '')), '_blank', 'noopener');
      done(true);
    }
  });
  if (form) $('#lead-reset').addEventListener('click', function () {
    form.reset(); sent.hidden = true; sent.style.display = ''; form.hidden = false;
    $('#lead-sent-title').textContent = 'Recebi seu pedido.';
    $('#lead-sent-text').textContent = 'Respondo em até 24 horas pelo WhatsApp que você informou.';
    form.nome.focus();
  });

  // ---------- Início ----------
  renderPhone(); renderSteps(); renderProc(0); renderPortCount();
  setupReveal();
  document.documentElement.classList.remove('js-pending');
  // Medições pesadas (layout da página inteira) logo após o primeiro quadro, em tarefa separada
  requestAnimationFrame(function () { setTimeout(function () { measurePort(); measureProc(); onScroll(); }, 0); });
  window.addEventListener('load', function () { measurePort(); measureProc(); onScroll(); });
})();
