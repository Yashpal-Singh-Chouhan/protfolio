/* =============================================
   YASHPAL SINGH CHOUHAN — PORTFOLIO SCRIPT
   ============================================= */
'use strict';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const NAV_OFFSET = 34 + 64 + 12; // ticker + nav + breathing room

/* ---------- 1. Navbar: background on scroll, active section ---------- */
const nav = document.getElementById('nav');
const navLinks = [...document.querySelectorAll('.nav-links a')];
const sections = navLinks.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);

function onScroll() {
  nav.classList.toggle('scrolled', window.scrollY > 20);
  const pos = window.scrollY + NAV_OFFSET + window.innerHeight * 0.25;
  let current = sections[0];
  sections.forEach(s => { if (s.offsetTop <= pos) current = s; });
  navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + current.id));
}
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* ---------- 2. Mobile menu ---------- */
const menuBtn = document.getElementById('menuBtn');
const navList = document.getElementById('navLinks');

function setMenu(open) {
  navList.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
menuBtn.addEventListener('click', () => setMenu(!navList.classList.contains('open')));
navLinks.forEach(a => a.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

/* ---------- 3. Scroll reveal ---------- */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('in');
    revealObserver.unobserve(entry.target);
  });
}, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

document.querySelectorAll('.reveal').forEach((el) => {
  // Stagger siblings that reveal together (e.g. hero lines, trophy list)
  const siblings = [...el.parentElement.children].filter(c => c.classList.contains('reveal'));
  el.style.transitionDelay = `${Math.min(siblings.indexOf(el), 5) * 80}ms`;
  revealObserver.observe(el);
});

/* ---------- 4. Cricket field draws itself on load ---------- */
const field = document.querySelector('.field');
if (field) {
  field.querySelectorAll('.draw:not(.dashed)').forEach(shape => {
    shape.style.setProperty('--len', Math.ceil(shape.getTotalLength()));
  });
  requestAnimationFrame(() => requestAnimationFrame(() => field.classList.add('drawn')));
}

/* ---------- 5. Scoreboard counters ---------- */
function formatCount(el, value) {
  const decimals = parseInt(el.dataset.decimals || '0', 10);
  return (el.dataset.prefix || '') + value.toFixed(decimals) + (el.dataset.suffix || '');
}

function runCounter(el) {
  const target = parseFloat(el.dataset.count);
  const duration = 1400;
  const start = performance.now();
  const tick = (now) => {
    const t = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = formatCount(el, target * eased);
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

if (!reduceMotion) {
  const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.querySelectorAll('[data-count]').forEach(runCounter);
      counterObserver.unobserve(entry.target);
    });
  }, { threshold: 0.4 });
  document.querySelectorAll('.scoreboard').forEach(sb => {
    sb.querySelectorAll('[data-count]').forEach(el => { el.textContent = formatCount(el, 0); });
    counterObserver.observe(sb);
  });
}

/* ---------- 6. Wagon wheel (skills) ---------- */
const SVG_NS = 'http://www.w3.org/2000/svg';
const shotsLayer = document.getElementById('wheelShots');
const tabs = [...document.querySelectorAll('#shotList [role="tab"]')];
const panels = [...document.querySelectorAll('.skill-group')];

if (shotsLayer && tabs.length) {
  const counts = Object.fromEntries(panels.map(p => [p.dataset.cat, p.querySelectorAll('li').length]));
  const maxCount = Math.max(...Object.values(counts));
  const ORIGIN = { x: 0, y: -18 };          // batter's crease
  const MIN_LEN = 70, MAX_LEN = 178;

  const shots = tabs.map(tab => {
    const cat = tab.dataset.cat;
    const angle = (parseFloat(tab.dataset.angle) * Math.PI) / 180;
    const len = MIN_LEN + (counts[cat] / maxCount) * (MAX_LEN - MIN_LEN);
    const x = ORIGIN.x + Math.sin(angle) * len;
    const y = ORIGIN.y - Math.cos(angle) * len;

    const g = document.createElementNS(SVG_NS, 'g');
    g.classList.add('shot');
    g.dataset.cat = cat;

    const hit = document.createElementNS(SVG_NS, 'line');
    const line = document.createElementNS(SVG_NS, 'line');
    [hit, line].forEach(l => {
      l.setAttribute('x1', ORIGIN.x); l.setAttribute('y1', ORIGIN.y);
      l.setAttribute('x2', x); l.setAttribute('y2', y);
    });
    hit.classList.add('hit');

    const dot = document.createElementNS(SVG_NS, 'circle');
    dot.setAttribute('cx', x); dot.setAttribute('cy', y); dot.setAttribute('r', 4.5);

    const label = document.createElementNS(SVG_NS, 'text');
    const lx = ORIGIN.x + Math.sin(angle) * (len + 16);
    const ly = ORIGIN.y - Math.cos(angle) * (len + 16);
    label.setAttribute('x', lx); label.setAttribute('y', ly + 4);
    label.setAttribute('text-anchor', Math.abs(lx) < 12 ? 'middle' : lx > 0 ? 'start' : 'end');
    label.textContent = `${tab.dataset.short} ${counts[cat]}`;

    g.append(hit, line, dot, label);
    g.addEventListener('click', () => select(cat));
    shotsLayer.appendChild(g);

    // Lines are "played" from the crease when the wheel scrolls into view
    const lineLen = len;
    line.style.strokeDasharray = lineLen;
    line.style.strokeDashoffset = reduceMotion ? 0 : lineLen;
    return { g, line, dot, label };
  });

  function select(cat, focus = false) {
    tabs.forEach(t => {
      const on = t.dataset.cat === cat;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    });
    panels.forEach(p => p.classList.toggle('active', p.dataset.cat === cat));
    shots.forEach(s => s.g.classList.toggle('active', s.g.dataset.cat === cat));
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab.dataset.cat));
    tab.addEventListener('keydown', e => {
      const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!dir) return;
      e.preventDefault();
      select(tabs[(i + dir + tabs.length) % tabs.length].dataset.cat, true);
    });
  });

  select(tabs[0].dataset.cat);

  if (!reduceMotion) {
    shots.forEach(s => { s.dot.style.opacity = 0; s.label.style.opacity = 0; });
    const wheelObserver = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) return;
      shots.forEach((s, i) => {
        const delay = 250 + i * 140;
        s.line.style.transition = `stroke-dashoffset 0.9s cubic-bezier(.22,.61,.36,1) ${delay}ms, stroke .3s, stroke-width .3s`;
        s.line.style.strokeDashoffset = 0;
        [s.dot, s.label].forEach(el => {
          el.style.transition = `opacity 0.4s ease ${delay + 700}ms, fill .3s`;
          el.style.opacity = 1;
        });
      });
      wheelObserver.disconnect();
    }, { threshold: 0.35 });
    wheelObserver.observe(document.getElementById('wheel'));
  }
}

/* ---------- 7. Project walk-throughs ---------- */
// Each scenario returns: states { stageId: text | [className, text] } and log [text | ['key', text]]
const DEMOS = {
  rag: {
    stages: [
      { id: 'q', name: 'Question', sub: 'chat UI' },
      { id: 'rw', name: 'Rewrite', sub: 'chat-aware' },
      { id: 'ret', name: 'Retrieve', sub: 'ChromaDB · top-4' },
      { id: 'pr', name: 'Prompt', sub: 'context-only' },
      { id: 'llm', name: 'Model', sub: 'Gemini' },
      { id: 'ans', name: 'Answer', sub: 'streamed' },
    ],
    toggle: 'Primary model is rate-limited',
    scenarios: [
      {
        label: 'A new question',
        run: (limited) => ({
          states: { q: 'received', rw: ['skip', 'not needed'], ret: '4 of 532', pr: 'pages only', llm: limited ? ['key', 'fallback'] : 'primary', ans: ['key', 'cited'] },
          log: [
            'A question arrives about something covered in the handbook.',
            'It is embedded, and ChromaDB returns the 4 closest chunks out of 532.',
            'The prompt holds only those chunks, so the model answers from the handbook, not from memory.',
            ...(limited ? [['key', 'The primary model is rate-limited, so the request falls back to another model instead of failing.']] : []),
            ['key', 'The answer streams back with page-level citations and a confidence score.'],
          ],
        }),
      },
      {
        label: 'A follow-up question',
        run: (limited) => ({
          states: { q: 'follow-up', rw: ['key', 'standalone'], ret: '4 of 532', pr: 'pages only', llm: limited ? ['key', 'fallback'] : 'primary', ans: 'cited' },
          log: [
            'A follow-up like “and the dosage?” only makes sense alongside the earlier chat.',
            ['key', 'Chat-aware query rewriting turns it into a standalone question before retrieval.'],
            'ChromaDB retrieves the 4 closest chunks for the rewritten question.',
            ...(limited ? [['key', 'The primary model is rate-limited, so the request falls back to another model.']] : []),
            'The answer comes back with page-level citations, like any other question.',
          ],
        }),
      },
    ],
  },

  coach: {
    stages: [
      { id: 'as', name: 'Assessment', sub: '24 questions' },
      { id: 'pf', name: 'Profile', sub: 'learner level' },
      { id: 'rm', name: 'Roadmap', sub: 'basic → advanced' },
      { id: 'pr', name: 'Practice', sub: '3 levels' },
      { id: 'mt', name: 'Mentor', sub: 'Socratic' },
      { id: 'ms', name: 'Mastery', sub: 'per topic' },
    ],
    scenarios: [
      {
        label: 'A new learner',
        run: () => ({
          states: { as: ['key', 'taken'], pf: 'built', rm: ['key', 'personalized'] },
          log: [
            'A new learner signs up and takes the 24-question assessment.',
            'Their answers build a profile of where they stand.',
            ['key', 'Gemini generates a personalized roadmap from basic to advanced DSA.'],
          ],
        }),
      },
      {
        label: 'Daily practice',
        run: () => ({
          states: { rm: 'next topic', pr: ['key', 'level set'], ms: 'updated' },
          log: [
            'The roadmap picks the next topic to work on.',
            ['key', 'Practice adapts to per-topic mastery across 3 difficulty levels, with Gemini-generated problems.'],
            'Earlier topics return for spaced revision, so they stick.',
          ],
        }),
      },
      {
        label: 'Stuck on a problem',
        run: () => ({
          states: { pr: 'in progress', mt: ['key', 'hint only'], ms: 'tracked' },
          log: [
            'The learner runs their code in the browser, in Python or JavaScript.',
            'Still stuck, they ask the Socratic mentor for help.',
            ['key', 'The mentor replies with a guiding hint, not the solution, so the learner still solves it.'],
          ],
        }),
      },
    ],
  },

  news: {
    stages: [
      { id: 'sc', name: 'Scrape', sub: 'every 6 h' },
      { id: 'st', name: 'Store', sub: 'SQLite' },
      { id: 'an', name: 'Analyse', sub: 'VADER · TextBlob · spaCy' },
      { id: 'db', name: 'Dashboard', sub: 'heatmaps' },
      { id: 'rt', name: 'Retrieve', sub: 'FAISS · top-5' },
      { id: 'ex', name: 'Explain', sub: 'LLaMA 3.3' },
    ],
    scenarios: [
      {
        label: 'Scheduled run',
        run: () => ({
          states: { sc: ['key', 'new articles'], st: 'saved', an: 'scored', db: ['key', 'refreshed'] },
          log: [
            'Every 6 hours, newspaper3k scrapes fresh articles from 4 Indian outlets.',
            'They are stored in SQLite.',
            'VADER scores sentiment, TextBlob scores subjectivity and spaCy picks out named entities.',
            ['key', 'The Streamlit dashboard refreshes its per-source bias heatmaps.'],
          ],
        }),
      },
      {
        label: 'Ask why a source leans',
        run: () => ({
          states: { st: ['skip', 'already stored'], an: ['skip', 'already scored'], db: 'heatmap', rt: ['key', 'top-5'], ex: ['key', 'grounded'] },
          log: [
            'A reader spots an outlet leaning on a topic in the heatmap and asks why.',
            'FAISS retrieves the 5 most relevant articles.',
            ['key', 'LLaMA 3.3 explains the lean using those articles as context.'],
          ],
        }),
      },
    ],
  },
};

document.querySelectorAll('.demo').forEach(root => {
  const spec = DEMOS[root.dataset.demo];
  if (!spec) return;
  const scenWrap = root.querySelector('.demo-scenarios');
  const stagesEl = root.querySelector('.demo-stages');
  const logEl = root.querySelector('.demo-log');
  const toggleLabel = root.querySelector('.demo-toggle');
  const toggle = toggleLabel && toggleLabel.querySelector('input');
  let current = 0;
  let timers = [];

  stagesEl.innerHTML = spec.stages.map(s => `<li data-id="${s.id}"><b>${s.name}</b><small>${s.sub}</small><em></em></li>`).join('');
  const stageEls = Object.fromEntries([...stagesEl.children].map(li => [li.dataset.id, li]));

  if (toggle && spec.toggle) {
    toggleLabel.classList.add('on');
    toggleLabel.querySelector('span').textContent = spec.toggle;
    toggle.addEventListener('change', () => play(current));
  }

  const buttons = spec.scenarios.map((sc, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = sc.label;
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => play(i));
    scenWrap.appendChild(b);
    return b;
  });

  function play(i) {
    current = i;
    timers.forEach(clearTimeout); timers = [];
    buttons.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
    const { states, log } = spec.scenarios[i].run(toggle ? toggle.checked : false);

    Object.values(stageEls).forEach(li => { li.className = ''; li.querySelector('em').textContent = ''; });
    logEl.innerHTML = '';

    const step = reduceMotion ? 0 : 180;
    spec.stages.forEach((s, k) => {
      const v = states[s.id];
      if (v === undefined) return;
      const [cls, text] = Array.isArray(v) ? v : ['', v];
      timers.push(setTimeout(() => {
        const li = stageEls[s.id];
        li.classList.add(cls === 'skip' ? 'skip' : 'lit');
        if (cls === 'key') li.classList.add('key');
        li.querySelector('em').textContent = text;
      }, k * step));
    });
    log.forEach((line, k) => {
      const [cls, text] = Array.isArray(line) ? line : ['', line];
      timers.push(setTimeout(() => {
        const li = document.createElement('li');
        if (cls) li.className = cls;
        li.textContent = text;
        logEl.appendChild(li);
      }, (reduceMotion ? 0 : 200) + k * (reduceMotion ? 0 : 320)));
    });
  }

  // Start each walk-through the first time it scrolls into view
  const once = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) { play(0); once.disconnect(); }
  }, { threshold: 0.3 });
  once.observe(root);
});

/* ---------- 8. Journey: ball rolls down the pitch as you scroll ---------- */
const pitch = document.getElementById('pitchTimeline');
if (pitch) {
  const milestones = [...pitch.querySelectorAll('.milestone')];
  let ticking = false;
  const update = () => {
    ticking = false;
    const r = pitch.getBoundingClientRect();
    const mark = window.innerHeight * 0.55;
    const p = Math.min(Math.max((mark - r.top) / r.height, 0), 1);
    pitch.style.setProperty('--progress', (p * 100).toFixed(2) + '%');
    pitch.style.setProperty('--spin', (p * 900).toFixed(0) + 'deg');
    milestones.forEach(m => m.classList.toggle('passed', m.getBoundingClientRect().top + 24 < mark));
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  window.addEventListener('resize', update);
  update();
}

/* ---------- 9. Contact form → opens the visitor's email app ---------- */
const form = document.getElementById('contactForm');
if (form) {
  form.addEventListener('submit', e => {
    e.preventDefault();
    const name = form.name.value.trim();
    const email = form.email.value.trim();
    const message = form.message.value.trim();
    const subject = `Portfolio enquiry from ${name}`;
    const body = `${message}\n\n— ${name} (${email})`;
    window.location.href = `mailto:yashbana85@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
}

/* ---------- 10. Footer year ---------- */
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();
