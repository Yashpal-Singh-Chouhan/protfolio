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

/* ---------- 7. Contact form → opens the visitor's email app ---------- */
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

/* ---------- 8. Footer year ---------- */
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();
