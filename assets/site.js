/* Simran Sainand Revankar · research site
   Shared behaviour for every research page, plus the renderers that read the
   JSON files in /content. Each page names itself with <body data-page="...">. */
(function () {
  'use strict';
  document.documentElement.classList.add('js');

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var page = document.body.getAttribute('data-page') || '';

  /* ---------- helpers ---------- */
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function safeUrl(u) {
    u = String(u || '').trim();
    if (/^(https:\/\/|mailto:)/i.test(u)) return u;
    if (/^[\w./-]+(\?[\w=&.-]*)?$/.test(u) && u.indexOf('..') === -1) return u; // local path
    return '';
  }
  function getJSON(path) {
    return fetch(path, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error(path + ' ' + r.status);
      return r.json();
    });
  }
  function slugify(s) {
    return String(s || '').toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').slice(0, 60);
  }
  function paragraphs(text) {
    return String(text || '').split(/\n\s*\n/).map(function (p) {
      return '<p>' + esc(p.trim()).replace(/\n/g, '<br>') + '</p>';
    }).join('');
  }
  function readingTime(text) {
    var words = String(text || '').trim().split(/\s+/).length;
    return Math.max(1, Math.round(words / 220)) + ' min read';
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---------- header ---------- */
  var header = $('.site-header');
  if (header) {
    var onScroll = function () { header.classList.toggle('scrolled', window.scrollY > 8); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    var toggle = $('.menu-toggle', header);
    var setOpen = function (open) {
      header.classList.toggle('open', open);
      if (toggle) {
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        var label = $('.menu-label', toggle);
        if (label) label.textContent = open ? 'Close' : 'Menu';
      }
    };
    if (toggle) toggle.addEventListener('click', function (e) { e.stopPropagation(); setOpen(!header.classList.contains('open')); });
    document.addEventListener('click', function (e) { if (!header.contains(e.target)) setOpen(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
    $all('.nav-links a', header).forEach(function (a) { a.addEventListener('click', function () { setOpen(false); }); });
  }

  /* ---------- reveal on scroll ---------- */
  var io = null;
  if (!reduced && 'IntersectionObserver' in window) {
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.06, rootMargin: '0px 0px -5% 0px' });
  }
  function reveal(root) {
    $all('.reveal', root).forEach(function (el, i) {
      if (el.dataset.r) return;
      el.dataset.r = '1';
      el.style.setProperty('--d', Math.min((i % 4) * 70, 210) + 'ms');
      if (io) io.observe(el); else el.classList.add('in');
    });
  }
  reveal(document);
  // Safety net: never leave content hidden (for full-page screenshots, print, slow observers).
  window.addEventListener('load', function () {
    setTimeout(function () { $all('.reveal').forEach(function (el) { el.classList.add('in'); }); }, 2500);
  });
  window.addEventListener('beforeprint', function () { $all('.reveal').forEach(function (el) { el.classList.add('in'); }); });

  /* ---------- lightbox ---------- */
  function openLightbox(src, alt, caption) {
    var box = document.createElement('div');
    box.className = 'lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', alt || 'Image preview');
    box.innerHTML = '<button type="button" class="close" aria-label="Close preview">×</button><img alt=""><p></p>';
    $('img', box).src = src;
    $('img', box).alt = alt || '';
    $('p', box).textContent = caption || '';
    document.body.appendChild(box);
    document.body.classList.add('locked');
    var close = function () { box.remove(); document.body.classList.remove('locked'); document.removeEventListener('keydown', onKey); };
    var onKey = function (e) { if (e.key === 'Escape') close(); };
    box.addEventListener('click', function (e) { if (e.target === box || e.target.closest('.close')) close(); });
    document.addEventListener('keydown', onKey);
    $('.close', box).focus();
  }
  document.addEventListener('click', function (e) {
    var img = e.target.closest && e.target.closest('[data-zoom] img');
    if (img) {
      var fig = img.closest('figure');
      openLightbox(img.currentSrc || img.src, img.alt, fig ? (fig.querySelector('figcaption') || {}).textContent : '');
    }
  });

  /* ---------- home: hero figure tabs ---------- */
  var tabs = $all('[data-figure]');
  if (tabs.length) {
    var captions = {
      stack: ['Ferroelectric capacitor', 'Metal / P(VDF-TrFE) / metal thin-film stack'],
      loop: ['P–E hysteresis', 'How polarisation switches with applied field'],
      teng: ['Self-powered sensing', 'Perovskite/polymer film in a contact-separation TENG']
    };
    tabs.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-figure');
        tabs.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
        $all('.figure-stage svg').forEach(function (svg) {
          var show = svg.getAttribute('data-view') === key;
          if (show) svg.removeAttribute('hidden'); else svg.setAttribute('hidden', '');
          if (show) $all('.loop-path', svg).forEach(function (p) { p.style.animation = 'none'; void p.getBoundingClientRect(); p.style.animation = ''; });
        });
        var c = captions[key];
        if (c) { $('#figTitle').textContent = c[0]; $('#figSub').textContent = c[1]; }
      });
    });
  }

  /* ---------- shared renderers ---------- */
  function pubHTML(p, compact) {
    var url = safeUrl(p.link || (p.doi ? 'https://doi.org/' + p.doi : ''));
    var role = /first/i.test(p.role || '') ? '<span class="badge pub-role">' + esc(p.role) + '</span>' : '<span class="badge sand pub-role">' + esc(p.role || 'Co-author') + '</span>';
    var authors = p.authors ? '<div class="authors">' + esc(p.authors).replace(/S\. S\. Revankar/g, '<b>S. S. Revankar</b>') + '</div>' : '';
    var venue = '<div class="venue"><i>' + esc(p.journal) + '</i>' + (p.volume ? ', ' + esc(p.volume) : '') + (p.article ? ', ' + esc(p.article) : '') + ' (' + esc(p.year) + ')</div>';
    var tags = (!compact && Array.isArray(p.threads)) ? '<div class="tag-row">' + p.threads.map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</div>' : '';
    return '<article class="pub reveal">' +
      '<div class="pub-year">' + esc(p.year) + '</div>' +
      '<div><h3>' + esc(p.title) + '</h3>' + authors + venue + tags + '</div>' +
      '<div class="pub-actions">' + role + (url ? '<a class="text-link" href="' + esc(url) + '" target="_blank" rel="noopener">Read paper ↗</a>' : '') + '</div>' +
      '</article>';
  }

  function postType(p) {
    var raw = String(p.type || p.category || '').toLowerCase();
    if (raw.indexOf('talk') > -1 || raw.indexOf('lecture') > -1) return 'Talk notes';
    if (raw.indexOf('conference') > -1 || raw.indexOf('workshop') > -1) return 'Conferences';
    if (raw.indexOf('science') > -1) return 'Science explained';
    if (raw.indexOf('personal') > -1) return 'Personal notes';
    return 'Notes';
  }
  function postCard(p) {
    var slug = p.slug || slugify(p.title);
    var sub = p.subjectRelation ? ' · ' + esc(p.subjectRelation) : '';
    return '<button type="button" class="card post-card reveal" data-post="' + esc(slug) + '">' +
      '<div class="meta">' + esc(postType(p)) + sub + '</div>' +
      '<h3>' + esc(p.title) + '</h3>' +
      '<p>' + esc(p.excerpt || String(p.body || '').slice(0, 160) + '…') + '</p>' +
      '<div class="card-foot"><span>Read note <span class="arrow">→</span></span><span class="read">' + esc(readingTime(p.body)) + '</span></div>' +
      '</button>';
  }

  function setupReader(posts) {
    var reader = $('#reader');
    if (!reader) return;
    var bySlug = {};
    posts.forEach(function (p) { bySlug[p.slug || slugify(p.title)] = p; });
    var lastFocus = null;
    function open(slug, push) {
      var p = bySlug[slug];
      if (!p) return;
      lastFocus = document.activeElement;
      $('#rmeta').textContent = postType(p) + (p.event ? ' · ' + p.event : '') + ' · ' + readingTime(p.body);
      $('#rtitle').textContent = p.title;
      $('#rbody').innerHTML = paragraphs(p.body);
      reader.classList.add('open');
      document.body.classList.add('locked');
      reader.scrollTop = 0;
      $('.close', reader).focus();
      if (push !== false && history.replaceState) history.replaceState(null, '', '#' + slug);
    }
    function close() {
      reader.classList.remove('open');
      document.body.classList.remove('locked');
      if (history.replaceState) history.replaceState(null, '', location.pathname + location.search);
      if (lastFocus) lastFocus.focus();
    }
    document.addEventListener('click', function (e) {
      var card = e.target.closest && e.target.closest('[data-post]');
      if (card) { e.preventDefault(); open(card.getAttribute('data-post')); return; }
      if (e.target === reader || (e.target.closest && e.target.closest('#reader .close'))) close();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && reader.classList.contains('open')) close(); });
    if (location.hash.length > 1) open(decodeURIComponent(location.hash.slice(1)), false);
  }

  /* ---------- page: home ---------- */
  if (page === 'home') {
    getJSON('content/publications.json').then(function (pubs) {
      var host = $('#homePubs');
      if (host && Array.isArray(pubs)) { host.innerHTML = pubs.map(function (p) { return pubHTML(p, true); }).join(''); reveal(host); }
    }).catch(function () {});
    getJSON('content/blogs.json').then(function (posts) {
      var host = $('#homeWriting');
      if (!host || !Array.isArray(posts)) return;
      var picks = posts.filter(function (p) { return p.featured; });
      if (picks.length < 3) picks = picks.concat(posts.filter(function (p) { return !p.featured; })).slice(0, 3);
      host.innerHTML = picks.slice(0, 3).map(postCard).join('');
      reveal(host);
      setupReader(posts);
    }).catch(function () {});
  }

  /* ---------- page: projects ---------- */
  if (page === 'projects') {
    getJSON('content/projects.json').then(function (projects) {
      var host = $('#projectList');
      var groups = [
        { key: 'research', title: 'Research projects', note: 'Lab work from funded projects and my M.Sc. research' },
        { key: 'independent', title: 'Independent work', note: 'Self-directed projects, built in the open' },
        { key: 'earlier', title: 'Earlier work', note: 'Internship and undergraduate projects' }
      ];
      var n = 0;
      host.innerHTML = groups.map(function (g) {
        var list = projects.filter(function (p) { return (p.group || 'research') === g.key; });
        if (!list.length) return '';
        return '<div class="group-title reveal"><h2>' + esc(g.title) + '</h2><span>' + esc(g.note) + '</span></div>' +
          list.map(function (p) {
            n += 1;
            var badgeClass = /progress/i.test(p.status || '') ? 'badge green' : (/publish/i.test(p.status || '') ? 'badge' : 'badge sand');
            var meta = '';
            if (p.institution) meta += '<div><b>Where</b>' + esc(p.institution) + '</div>';
            if (p.role) meta += '<div><b>Role</b>' + esc(p.role) + '</div>';
            if (p.period || p.started) meta += '<div><b>When</b>' + esc(p.period || ('Started ' + p.started)) + '</div>';
            return '<a class="project-row reveal" href="project.html#' + encodeURIComponent(p.slug) + '">' +
              '<div class="num">' + String(n).padStart(2, '0') + '</div>' +
              '<div><span class="' + badgeClass + '">' + esc(p.status) + '</span><h3>' + esc(p.title) + '</h3><p>' + esc(p.summary) + '</p><span class="open">Open project <span class="arrow">→</span></span></div>' +
              '<div class="meta">' + meta + '</div></a>';
          }).join('');
      }).join('');
      reveal(host);
    }).catch(function () { var h = $('#projectList'); if (h) h.innerHTML = '<div class="empty">Projects could not be loaded.</div>'; });
  }

  /* ---------- page: project detail ---------- */
  if (page === 'project') {
    var slug = new URLSearchParams(location.search).get('slug') || decodeURIComponent(location.hash.slice(1));
    getJSON('content/projects.json').then(function (projects) {
      var p = projects.filter(function (x) { return x.slug === slug; })[0] || projects[0];
      document.title = p.title + ' | Simran Sainand Revankar';
      var facts = [
        ['Role', p.role], ['Where', p.institution], ['When', p.period || (p.started ? 'Started ' + p.started : '')],
        ['System', p.system], ['Data', p.dataset], ['Funding', p.funding]
      ].filter(function (f) { return f[1]; }).map(function (f) { return '<div><dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd></div>'; }).join('');

      var html = '<section class="page-hero"><div class="wrap">' +
        '<a class="crumb" href="projects.html">← All projects</a>' +
        '<div class="detail-hero"><div><div class="eyebrow">' + esc(p.kicker || 'Project') + '</div><h1>' + esc(p.title) + '</h1><p class="lead">' + esc(p.summary) + '</p>' +
        '<span class="' + (/progress/i.test(p.status || '') ? 'badge green' : 'badge') + '">' + esc(p.status) + '</span></div>' +
        '<aside class="facts reveal"><dl>' + facts + '</dl></aside></div>' +
        (p.question ? '<div class="question-band reveal"><div class="eyebrow">' + esc(p.questionLabel || 'Research question') + '</div><p>' + esc(p.question) + '</p></div>' : '') +
        '</div></section>';

      if (Array.isArray(p.workflow) && p.workflow.length) {
        html += '<section class="section-tight"><div class="wrap"><div class="section-head stack"><div class="eyebrow">How the work ran</div><h2>Workflow</h2></div><div class="steps">' +
          p.workflow.map(function (s, i) { return '<div class="step reveal"><span>' + esc(s.number || String(i + 1).padStart(2, '0')) + '</span><h3>' + esc(s.title) + '</h3><p>' + esc(s.text) + '</p></div>'; }).join('') +
          '</div></div></section>';
      }

      if (Array.isArray(p.reportMedia) && p.reportMedia.length) {
        html += '<section class="section-tight"><div class="wrap"><div class="section-head stack"><div class="eyebrow">From the work</div><h2>Figures</h2></div><div class="figure-grid">' +
          p.reportMedia.map(function (m) {
            var src = safeUrl(m.src);
            return src ? '<figure class="reveal" data-zoom><img src="' + esc(src) + '" alt="' + esc(m.alt || m.caption || '') + '" loading="lazy"><figcaption>' + esc(m.caption || '') + '</figcaption></figure>' : '';
          }).join('') + '</div></div></section>';
      }

      var panels = '';
      if (p.outcome) panels += '<div class="panel reveal"><div class="eyebrow">Outcome</div><h3>What came out of it</h3><p>' + esc(p.outcome) + '</p></div>';
      if (p.reflection) panels += '<div class="panel reveal"><div class="eyebrow">Reflection</div><h3>What I took from it</h3><p>' + esc(p.reflection) + '</p></div>';
      var skills = Array.isArray(p.skills) && p.skills.length ? '<div class="panel reveal" style="margin-top:20px"><div class="eyebrow">' + esc(p.skillsHeading || 'Skills used') + '</div><div class="tag-row">' + p.skills.map(function (s) { return '<span class="tag">' + esc(s) + '</span>'; }).join('') + '</div>' +
        (Array.isArray(p.plannedEvidence) ? '<p class="note" style="margin-top:18px">Planned outputs: ' + p.plannedEvidence.map(esc).join(' · ') + '</p>' : '') + '</div>' : '';
      if (panels || skills) html += '<section class="section-tight"><div class="wrap"><div class="two-col">' + panels + '</div>' + skills + '</div></section>';

      if (p.publication) {
        html += '<section class="section-tight"><div class="wrap"><div class="section-head stack"><div class="eyebrow">Published as</div></div><div class="pub-list">' + pubHTML(p.publication, true) + '</div></div></section>';
      }
      if (p.note) html += '<section class="section-tight" style="padding-top:0"><div class="wrap"><p class="note">' + esc(p.note) + '</p></div></section>';

      $('#projectDetail').innerHTML = html;
      reveal($('#projectDetail'));
    }).catch(function () { $('#projectDetail').innerHTML = '<div class="wrap page-hero"><div class="empty">This project could not be loaded. <a class="text-link" href="projects.html">See all projects</a></div></div>'; });
  }

  /* ---------- page: publications ---------- */
  if (page === 'publications' || page === 'projects') {
    getJSON('content/publications.json').then(function (pubs) {
      var host = $('#pubList');
      if (!host) return;
      host.innerHTML = pubs.map(function (p) { return pubHTML(p, false); }).join('');
      reveal(host);
      var c = $('#pubCount');
      if (c) c.textContent = pubs.length;
    }).catch(function () {});
  }

  /* ---------- page: writing ---------- */
  if (page === 'writing') {
    getJSON('content/blogs.json').then(function (posts) {
      var grid = $('#postGrid'), filters = $('#postFilters');
      var types = ['All'];
      posts.forEach(function (p) { var t = postType(p); if (types.indexOf(t) === -1) types.push(t); });
      var active = 'All';
      function render() {
        var list = active === 'All' ? posts : posts.filter(function (p) { return postType(p) === active; });
        grid.innerHTML = list.map(postCard).join('') || '<div class="empty">Nothing here yet.</div>';
        reveal(grid);
      }
      filters.innerHTML = types.map(function (t) {
        var n = t === 'All' ? posts.length : posts.filter(function (p) { return postType(p) === t; }).length;
        return '<button type="button" data-filter="' + esc(t) + '" aria-pressed="' + (t === active) + '">' + esc(t) + '<span class="n">' + n + '</span></button>';
      }).join('');
      filters.addEventListener('click', function (e) {
        var b = e.target.closest('[data-filter]');
        if (!b) return;
        active = b.getAttribute('data-filter');
        $all('[data-filter]', filters).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        render();
      });
      render();
      setupReader(posts);
    }).catch(function () {});
  }

  /* ---------- page: media ---------- */
  if (page === 'media') {
    getJSON('content/media-library.json').then(function (items) {
      var host = $('#gallery');
      var html = items.map(function (m) {
        var src = safeUrl(m.path || m.src);
        if (!src) return '';
        return '<figure class="reveal" data-zoom><img src="' + esc(src) + '" alt="' + esc(m.alt || m.title || '') + '" loading="lazy">' +
          '<figcaption><strong>' + esc(m.title) + '</strong><span>' + esc([m.caption, m.institution].filter(Boolean).join(' · ')) + '</span></figcaption></figure>';
      }).join('');
      host.innerHTML = html || '<div class="empty">Photos coming soon.</div>';
      reveal(host);
    }).catch(function () {});
  }
})();
