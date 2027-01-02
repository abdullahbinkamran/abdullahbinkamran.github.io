(function () {
  'use strict';

  var reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- theme toggle: lamp pull cord ---------- */
  function toggleTheme() {
    var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
  }
  (function () {
    var pull = $('themeBtn'), cord = $('lampCord');
    var x = 0, y = 0, vx = 0, vy = 0;        // knob offset from rest, and velocity
    var drag = null, frame = 0, skipClick = false;
    var PULL_AT = 28;                        // px of downward pull that flips the switch

    function draw() {
      pull.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      var sag = Math.max(0, -y) * 0.6;
      cord.setAttribute('d', 'M31 28 Q' + (31 + x * 0.3 + sag) + ' ' + (55 + y * 0.5) + ' ' + (31 + x) + ' ' + (82 + y));
    }
    function spring() {
      vx = (vx - x * 0.12) * 0.86;
      vy = (vy - y * 0.18) * 0.82;
      x += vx; y += vy;
      if (Math.abs(x) + Math.abs(y) + Math.abs(vx) + Math.abs(vy) < 0.3) { x = y = vx = vy = 0; frame = 0; }
      else frame = requestAnimationFrame(spring);
      draw();
    }
    function release() {
      cancelAnimationFrame(frame);
      if (reduceMotion) { x = y = vx = vy = 0; frame = 0; draw(); }
      else frame = requestAnimationFrame(spring);
    }

    pull.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      cancelAnimationFrame(frame);
      drag = { id: e.pointerId, sx: e.clientX - x, sy: e.clientY - y, moved: false, cx: e.clientX, cy: e.clientY };
      skipClick = false;
      pull.setPointerCapture(e.pointerId);
    });
    pull.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (Math.abs(e.clientX - drag.cx) + Math.abs(e.clientY - drag.cy) > 6) drag.moved = true;
      x = Math.max(-70, Math.min(30, e.clientX - drag.sx));
      y = Math.max(-20, Math.min(70, e.clientY - drag.sy));
      draw();
    });
    function end(e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (drag.moved) {
        skipClick = true;                    // a drag must not also count as a click
        if (e.type === 'pointerup' && y >= PULL_AT) toggleTheme();
      }
      drag = null; vx = vy = 0;
      release();
    }
    pull.addEventListener('pointerup', end);
    pull.addEventListener('pointercancel', end);

    pull.addEventListener('click', function (e) {
      if (skipClick && e.detail !== 0) { skipClick = false; return; }
      toggleTheme();
      vy = 9;                                // little tug on click / Enter / Space
      release();
    });
  })();

  /* ---------- live clock (Pakistan time) ---------- */
  var clockEl = $('clock');
  function tick() {
    try {
      clockEl.textContent = new Intl.DateTimeFormat('en-GB', {
        hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Karachi'
      }).format(new Date());
    } catch (e) { clockEl.textContent = '--:--'; }
  }
  tick();
  setInterval(tick, 15000);
  $('year').textContent = new Date().getFullYear();

  /* ---------- rotating role ---------- */
  var roles = ['AI systems', 'RAG chatbots', 'ML models', 'HA databases', 'backend APIs'];
  var roleEl = $('roleText');
  var ri = 0;
  if (!reduceMotion) {
    setInterval(function () {
      roleEl.classList.add('out');
      setTimeout(function () {
        ri = (ri + 1) % roles.length;
        roleEl.textContent = roles[ri];
        roleEl.classList.remove('out');
      }, 260);
    }, 2400);
  }

  /* ---------- reveal on scroll ---------- */
  var reveals = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  var counters = new Map();
  reveals.forEach(function (el) {
    var p = el.parentElement;
    var n = counters.get(p) || 0;
    counters.set(p, n + 1);
    el.style.setProperty('--d', Math.min(n * 0.08, 0.5) + 's');
  });
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- projects: rack + case-study panel ---------- */
  var projects = [
    {
      unit: 'U1', img: 'lab', cap: 'Interactive demo on this page', name: 'PostgreSQL High Availability Cluster', sub: 'linux · 3 VMs', featured: true,
      kind: 'Infrastructure · Linux',
      summary: 'A production-style PostgreSQL environment built to keep serving writes when a node dies. One primary, two standbys, and no human needed for the failover.',
      points: [
        'Primary plus two standbys using PostgreSQL streaming replication.',
        'Patroni manages automatic failover and planned switchover, with etcd as the consensus store and quorum.',
        'HAProxy and Keepalived provide a virtual IP, so applications keep one stable address through failovers.',
        'Replication lag monitoring and a dedicated backup server.',
        'What I learned: streaming replication, WAL, failover mechanics, quorum, and Linux networking.'
      ],
      tags: ['PostgreSQL', 'Patroni', 'etcd', 'HAProxy', 'Keepalived', 'Linux'],
      link: { lab: true },
      note: 'No public repository yet. This is a case study; the failover lab on this page simulates its behaviour.',
      leds: 3
    },
    {
      unit: 'U2', img: 'unibot', cap: 'App screenshot', name: 'UniBot — University Admission & Student Assistant', sub: 'python · fastapi · sql server',
      kind: 'NLP · Full-stack',
      summary: 'A role-based chatbot web app for BIIT. Guests, students and admins each see different things, backed by a hand-built NLP pipeline and a Qwen model hosted locally on my machine.',
      points: [
        'Built with Ahmad Mustafa Kiani.',
        'Answers questions about BIIT (Barani Institute of Information Technology).',
        'Guests ask about programs, fees, deadlines and eligibility, including a guided multi-turn eligibility check.',
        'Students sign in with their ARID number to read admin-uploaded course material and check teacher timetables.',
        'Admins upload and index documents, manage programs and criteria, create student accounts and view feedback.',
        'Pipeline: text preprocessing, intent classification, entity extraction with query expansion, and TF-IDF cosine search over document chunks.',
        'A locally hosted Qwen model (through Ollama) explains the retrieved study material.',
        'FastAPI backend with JWT authentication, SQL Server through pyodbc, and a single-page HTML/CSS/JS frontend.'
      ],
      tags: ['Python', 'FastAPI', 'SQL Server', 'NLP', 'TF-IDF', 'Ollama / Qwen', 'JWT'],
      link: { href: 'https://github.com/abdullahbinkamran/unibot-university-chatbot' }, leds: 3
    },
    {
      unit: 'U3', img: 'weather', cap: 'Sample images from the dataset', name: 'Weather Image Classifier', sub: 'python · tensorflow / keras',
      kind: 'Deep learning · Computer vision',
      summary: 'Four-class weather image classification (cloudy, rain, shine, sunrise), comparing a small CNN, LeNet-5 and a deeper VGG-style network, all trained from scratch.',
      points: [
        'A small two-block CNN on 28×28 inputs.',
        'The classic LeNet-5 architecture on 32×32 grayscale inputs.',
        'A deeper VGG-style network on 224×224 inputs, trained without pre-trained weights.',
        'Built from my deep learning course labs, then reorganised into a clean repository with a sample dataset.',
        'The VGG-style model file is over 1 GB, so it is kept out of Git instead of being committed.'
      ],
      tags: ['Python', 'TensorFlow / Keras', 'CNN', 'LeNet-5', 'VGG-style', 'Computer Vision'],
      link: { href: 'https://github.com/abdullahbinkamran/weather-image-classifier' }, leds: 3
    },
    {
      unit: 'U4', img: 'rag', cap: 'App window, start screen', name: 'Local RAG Chatbot', sub: 'python · chromadb · ollama',
      kind: 'LLM · Retrieval',
      summary: 'A local Retrieval-Augmented Generation chatbot. The model runs on the machine and no cloud API is involved.',
      points: [
        'Dialog pairs are embedded into ChromaDB.',
        'At query time the closest examples are retrieved and passed to Llama 3 through Ollama.',
        'The retrieved examples guide the tone and content of each reply.'
      ],
      tags: ['Python', 'RAG', 'ChromaDB', 'Ollama / Llama 3'],
      link: { href: 'https://github.com/abdullahbinkamran/rag-chatbot-ollama' }, leds: 2
    },
    {
      unit: 'U5', img: 'car', cap: 'App showing a price estimate', name: 'Car Price Prediction System', sub: 'python · flask · tkinter',
      kind: 'Machine learning · Client-server',
      summary: 'A used-car price predictor split into a real client and server, rather than one notebook script.',
      points: [
        'A random forest model trained on about 45,000 used-car records.',
        'A Flask REST API handles preprocessing and model inference.',
        'A separate Tkinter desktop client calls it asynchronously, so the UI never freezes while waiting.',
        'The split mirrors how ML models are served in practice.'
      ],
      tags: ['Python', 'Flask', 'scikit-learn', 'Tkinter'],
      link: { href: 'https://github.com/abdullahbinkamran/Car-Price-Prediction-Model' }, leds: 2
    },
    {
      unit: 'U6', img: 'booking', cap: 'Console output', name: 'BST Car Booking System', sub: 'java · data structures',
      kind: 'Data structures · OOP',
      summary: 'A console booking system built on custom Binary Search Trees, written twice so the two approaches can be compared head to head.',
      points: [
        'One version is array-based, the other uses linked nodes.',
        'Both manage car records and customer records.',
        'Built with Ahmad Mustafa Kiani.',
        'The point was to see the trade-offs directly instead of trusting a textbook.'
      ],
      tags: ['Java', 'Data Structures', 'OOP'],
      link: { href: 'https://github.com/abdullahbinkamran/bst-car-booking-system' }, leds: 2
    },
    {
      unit: 'U7', img: 'graphics', cap: 'App screenshot', name: '2D Graphics Editor', sub: 'c# · windows forms · .net 8',
      kind: 'Computer graphics · HCI',
      summary: 'A desktop editor for drawing, editing and animating 2D shapes, built for my HCI and Computer Graphics course.',
      points: [
        'Lines, circles and ellipse outlines are plotted with my own DDA, Bresenham and Midpoint code.',
        'Shapes can be moved, resized, rotated and organised in layers, with undo and redo.',
        'Objects can be animated: move, rotate, scale and follow a path.',
        'Drawings export as images or save in an editable XML-based format.'
      ],
      tags: ['C#', 'Windows Forms', 'Computer Graphics'],
      link: { href: 'https://github.com/abdullahbinkamran/graphics-editor' }, leds: 2
    }
  ];

  var rack = $('rack');
  var panel = $('panel');
  var lastFocus = null;

  function chip(text) { var s = document.createElement('span'); s.textContent = text; return s; }

  projects.forEach(function (p, i) {
    var b = document.createElement('button');
    b.className = 'unit' + (p.featured ? ' is-featured' : '');
    b.type = 'button';
    b.setAttribute('aria-label', 'Open case study: ' + p.name);

    var no = document.createElement('span'); no.className = 'unit-no'; no.textContent = p.unit;
    var nm = document.createElement('span'); nm.className = 'unit-name';
    nm.appendChild(document.createTextNode(p.name));
    var sm = document.createElement('small'); sm.textContent = p.sub; nm.appendChild(sm);
    var st = document.createElement('span'); st.className = 'unit-stack';
    p.tags.slice(0, 3).forEach(function (t) { st.appendChild(chip(t)); });
    var leds = document.createElement('span'); leds.className = 'unit-leds';
    for (var k = 0; k < 3; k++) { var l = document.createElement('i'); l.className = 'led'; leds.appendChild(l); }

    var shot = document.createElement('span'); shot.className = 'unit-shot';
    var im = document.createElement('img'); im.src = 'assets/projects/' + p.img + '.jpg'; im.alt = p.name + ': ' + p.cap; im.loading = 'lazy'; im.width = 1200; im.height = 750;
    var cp = document.createElement('em'); cp.textContent = p.cap;
    shot.appendChild(im); shot.appendChild(cp); b.appendChild(shot);
    b.appendChild(no); b.appendChild(nm); b.appendChild(st); b.appendChild(leds);
    b.addEventListener('click', function () { openPanel(p, b); });
    rack.appendChild(b);
  });

  function openPanel(p, trigger) {
    lastFocus = trigger;
    $('pUnit').textContent = p.unit + ' · ' + p.sub;
    $('pKind').textContent = p.kind;
    $('pTitle').textContent = p.name;
    $('pSum').textContent = p.summary;
    var ul = $('pPoints'); ul.textContent = '';
    p.points.forEach(function (t) { var li = document.createElement('li'); li.textContent = t; ul.appendChild(li); });
    var tg = $('pTags'); tg.textContent = '';
    p.tags.forEach(function (t) { tg.appendChild(chip(t)); });

    var lk = $('pLinks'); lk.textContent = '';
    if (p.link && p.link.href) {
      var a = document.createElement('a');
      a.className = 'btn btn-primary'; a.href = p.link.href; a.target = '_blank'; a.rel = 'noopener';
      a.textContent = 'View on GitHub ↗'; lk.appendChild(a);
    }
    if (p.link && p.link.lab) {
      var l = document.createElement('a');
      l.className = 'btn btn-primary'; l.href = '#lab'; l.textContent = 'Try the failover lab →';
      l.addEventListener('click', function () { panel.close(); });
      lk.appendChild(l);
    }
    if (p.note) { var n = document.createElement('p'); n.className = 'panel-note'; n.textContent = p.note; lk.appendChild(n); }

    document.documentElement.style.overflow = 'hidden';
    if (panel.showModal) panel.showModal(); else panel.setAttribute('open', '');
    $('pClose').focus();
  }
  function closePanel() { if (panel.close) panel.close(); else panel.removeAttribute('open'); }
  $('pClose').addEventListener('click', closePanel);
  panel.addEventListener('click', function (e) { if (e.target === panel) closePanel(); });
  panel.addEventListener('close', function () {
    document.documentElement.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  });

  /* ---------- failover lab (simulation) ---------- */
  var initial = function () {
    return {
      nodes: [
        { id: 'pg-1', role: 'primary', state: 'up', lag: 0 },
        { id: 'pg-2', role: 'standby', state: 'up', lag: 0 },
        { id: 'pg-3', role: 'standby', state: 'up', lag: 24 }
      ],
      timeline: 1, vip: 'pg-1', writes: true,
      etcd: 'leader key held by pg-1 · quorum healthy'
    };
  };
  var S = initial();
  var busy = false, token = 0, t0 = 0;
  var CANCEL = {};

  var nodesEl = $('nodes'), logEl = $('log');
  var nodeEls = {};
  S.nodes.forEach(function (n) {
    var d = document.createElement('div'); d.className = 'node';
    d.innerHTML = '<div class="node-head"><span class="node-name"></span><i class="node-led"></i></div>' +
      '<span class="node-role"></span><div class="node-meta"></div>';
    d.querySelector('.node-name').textContent = n.id;
    nodesEl.appendChild(d);
    nodeEls[n.id] = d;
  });

  function fmtLag(v) { return v === 0 ? '0 B' : v + ' kB'; }
  function byId(id) { return S.nodes.filter(function (n) { return n.id === id; })[0]; }
  function up() { return S.nodes.filter(function (n) { return n.state !== 'down'; }); }
  function primary() { return S.nodes.filter(function (n) { return n.role === 'primary' && n.state === 'up'; })[0]; }

  function render() {
    S.nodes.forEach(function (n) {
      var d = nodeEls[n.id];
      d.setAttribute('data-role', n.role);
      d.setAttribute('data-state', n.state);
      d.querySelector('.node-role').textContent = n.state === 'down' ? 'down' : n.role;
      var run = n.state === 'down' ? 'stopped' : n.state === 'electing' ? 'electing' : 'running';
      d.querySelector('.node-meta').innerHTML = '';
      [['state', run], ['replication lag', n.state === 'down' ? '—' : (n.role === 'primary' ? 'n/a' : fmtLag(n.lag))], ['timeline', n.state === 'down' ? '—' : String(S.timeline)]]
        .forEach(function (r) {
          var row = document.createElement('div'); row.textContent = r[0] + ': ' + r[1];
          d.querySelector('.node-meta').appendChild(row);
        });
    });
    var pr = primary();
    $('vipTarget').textContent = '→ ' + S.vip + (S.nodes.filter(function (n) { return n.id === S.vip; })[0].state === 'down' ? ' ✕' : '');
    $('writes').setAttribute('data-ok', String(S.writes));
    $('writesText').textContent = S.writes ? 'writes available' : 'writes unavailable';
    $('etcdText').textContent = S.etcd;

    var upCount = up().length;
    var hasDown = S.nodes.some(function (n) { return n.state === 'down'; });
    $('btnKill').disabled = busy || !pr || upCount < 2;
    $('btnSwitch').disabled = busy || !pr || upCount < 2;
    $('btnRecover').disabled = busy || !hasDown;
    $('btnKill').title = (!busy && pr && upCount < 2) ? 'Need at least one standby to fail over to' : '';
  }

  function log(msg, cls) {
    var idle = logEl.querySelector('.log-idle'); if (idle) idle.remove();
    var li = document.createElement('li'); if (cls) li.className = cls;
    var t = document.createElement('span'); t.className = 't';
    t.textContent = '+' + ((Date.now() - t0) / 1000).toFixed(1) + 's';
    li.appendChild(t); li.appendChild(document.createTextNode(msg));
    logEl.appendChild(li); logEl.scrollTop = logEl.scrollHeight;
  }
  function wait(ms) {
    var my = token;
    return new Promise(function (res, rej) {
      setTimeout(function () { my === token ? res() : rej(CANCEL); }, reduceMotion ? Math.min(ms, 120) : ms);
    });
  }
  function begin() { busy = true; t0 = Date.now(); logEl.textContent = ''; render(); }
  function end() { busy = false; render(); }
  function guard(fn) {
    return function () {
      if (busy) return;
      var my = token;
      begin();
      fn().then(function () { if (my === token) end(); }).catch(function (e) { if (e !== CANCEL) { throw e; } });
    };
  }

  function bestStandby() {
    return S.nodes.filter(function (n) { return n.role === 'standby' && n.state !== 'down'; })
      .sort(function (a, b) { return a.lag - b.lag; })[0];
  }
  function promote(n) {
    S.nodes.forEach(function (x) { if (x.role === 'primary') x.role = 'standby'; });
    n.role = 'primary'; n.state = 'up'; n.lag = 0; S.timeline += 1;
    S.etcd = 'leader key held by ' + n.id + ' · quorum healthy';
  }

  var kill = guard(async function () {
    var p = primary();
    p.state = 'down'; p.role = 'standby'; S.writes = false;
    S.etcd = 'leader key not renewed · waiting for TTL';
    log(p.id + ' crashes. The primary is unreachable.', 'bad'); render();

    await wait(1000);
    var cands = S.nodes.filter(function (n) { return n.state === 'up'; });
    cands.forEach(function (n) { n.state = 'electing'; });
    S.etcd = 'leader key expired · election open';
    log('Leader key in etcd expires. Standbys start an election.', 'warn'); render();

    await wait(1200);
    var win = cands.slice().sort(function (a, b) { return a.lag - b.lag; })[0];
    log('Candidates compare WAL positions. ' + win.id + ' is the most up to date (lag ' + fmtLag(win.lag) + ') and wins.', 'warn');

    await wait(1100);
    cands.forEach(function (n) { n.state = 'up'; });
    promote(win);
    log(win.id + ' is promoted to primary (new timeline ' + S.timeline + ').', 'good');
    S.nodes.forEach(function (n) { if (n.role === 'standby' && n.state === 'up') { n.lag = Math.min(n.lag, 8); } });
    var others = S.nodes.filter(function (n) { return n.role === 'standby' && n.state === 'up'; }).map(function (n) { return n.id; });
    if (others.length) log(others.join(', ') + ' re-point replication to ' + win.id + '.', 'good');
    render();

    await wait(1000);
    S.vip = win.id; S.writes = true;
    log('HAProxy health checks see ' + win.id + ' as primary. The virtual IP now leads there and writes are restored.', 'good');
  });

  var switchover = guard(async function () {
    var p = primary(); var target = bestStandby();
    log('Switchover requested: ' + p.id + ' → ' + target.id + '.');
    await wait(800);
    S.writes = false; S.etcd = 'switchover in progress';
    log('Patroni pauses writes and demotes ' + p.id + ' with a clean shutdown and checkpoint.', 'warn'); render();

    await wait(1200);
    target.lag = 0;
    log(target.id + ' has fully caught up (lag 0 B). Nothing committed is lost.', 'warn'); render();

    await wait(900);
    promote(target);
    p.role = 'standby'; p.lag = 0;
    log(target.id + ' is promoted (timeline ' + S.timeline + '). ' + p.id + ' restarts as a standby following it.', 'good'); render();

    await wait(900);
    S.vip = target.id; S.writes = true;
    log('Virtual IP moves to ' + target.id + '. Writes are back, with a planned pause of about a second or two.', 'good');
  });

  var recover = guard(async function () {
    var n = S.nodes.filter(function (x) { return x.state === 'down'; })[0];
    log(n.id + ' is back online.');
    await wait(900);
    n.state = 'up'; n.role = 'standby'; n.lag = 16;
    log(n.id + ' rejoins as a standby. It replays WAL from the new primary, and Patroni rewinds it first if its timeline diverged.', 'good');
    if (S.writes === false) { S.writes = true; }
  });

  function reset() {
    token += 1; busy = false;
    S = initial();
    logEl.textContent = '';
    var li = document.createElement('li'); li.className = 'log-idle'; li.textContent = 'Cluster healthy. Try killing the primary.';
    logEl.appendChild(li);
    render();
  }

  $('btnKill').addEventListener('click', kill);
  $('btnSwitch').addEventListener('click', switchover);
  $('btnRecover').addEventListener('click', recover);
  $('btnReset').addEventListener('click', reset);
  render();
})();

/* showcase animations */
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  var bar = document.createElement('div'); bar.className = 'progress'; document.body.appendChild(bar);
  addEventListener('scroll', function () {
    var max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? scrollY / max : 0) + ')';
  }, { passive: true });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('pop-in'); io.unobserve(e.target); } });
  }, { threshold: 0.12 });
  document.querySelectorAll('.unit, .cert, .skill-group').forEach(function (el, i) {
    el.classList.add('pop'); el.style.setProperty('--d', (i % 2) * 0.12 + 's'); io.observe(el);
  });
})();

/* contact form -> Google Sheet */
(function () {
  var form = document.getElementById('msgForm'), status = document.getElementById('msgStatus');
  if (!form || !window.fetch) return;
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = form.querySelector('button');
    if (!form.elements.name.value.trim() || !form.elements.message.value.trim()) { status.textContent = 'Please fill in your name and message.'; return; }
    btn.disabled = true; status.textContent = 'Sending…';
    fetch(form.action, { method: 'POST', body: new URLSearchParams(new FormData(form)) })
      .then(function (r) { return r.text(); })
      .then(function (t) {
        if (t.trim() !== 'ok') throw new Error('unexpected reply');
        form.reset(); status.textContent = 'Thanks! Your message has been sent.';
      })
      .catch(function () { status.textContent = 'Could not confirm it was sent. Please email me using the button below.'; })
      .then(function () { btn.disabled = false; });
  });
})();
