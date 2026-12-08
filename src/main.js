const html = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/* --------------------------------------------------------------------------
   Ready state
   -------------------------------------------------------------------------- */
let readyDone = false;
function revealPage() {
  if (readyDone) return;
  readyDone = true;
  html.classList.add('is-ready');
}
requestAnimationFrame(() => window.setTimeout(revealPage, 450));
window.addEventListener('load', () => window.setTimeout(revealPage, 80), { once: true });

/* --------------------------------------------------------------------------
   Clock — Europe/Zurich
   -------------------------------------------------------------------------- */
(function clocks() {
  const nodes = Array.from(document.querySelectorAll('[data-clock]'));
  if (!nodes.length) return;

  const formatter = new Intl.DateTimeFormat('de-CH', {
    timeZone: 'Europe/Zurich',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  });

  const tick = () => {
    const value = formatter.format(new Date());
    nodes.forEach((node) => { node.textContent = value; });
  };

  tick();
  window.setInterval(tick, 20000);
})();

/* --------------------------------------------------------------------------
   Scroll state: nav colour, progress bar
   -------------------------------------------------------------------------- */
const nav = document.getElementById('nav');
const progressBar = document.querySelector('.progress span');
const contactSection = document.getElementById('contact');
const navLinks = Array.from(document.querySelectorAll('.nav-menu a'));
let navIsDark = false;
let scrollQueued = false;

function onScroll() {
  scrollQueued = false;
  const y = window.scrollY;
  nav?.classList.toggle('is-scrolled', y > 8);

  if (contactSection) {
    const dark = contactSection.getBoundingClientRect().top <= 92;
    if (dark !== navIsDark) {
      navIsDark = dark;
      nav?.classList.toggle('is-dark', dark);
    }
  }

  const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  if (progressBar) progressBar.style.transform = `scaleX(${clamp(y / max, 0, 1).toFixed(4)})`;
  updateStatement();
}

function queueScroll() {
  if (scrollQueued) return;
  scrollQueued = true;
  requestAnimationFrame(onScroll);
}

window.addEventListener('scroll', queueScroll, { passive: true });

/* --------------------------------------------------------------------------
   Active section
   -------------------------------------------------------------------------- */
const sections = Array.from(document.querySelectorAll('main section[id]'));
if ('IntersectionObserver' in window) {
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((link) => {
        const active = link.getAttribute('href') === `#${entry.target.id}`;
        if (active) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-42% 0px -52% 0px', threshold: 0 });

  sections.forEach((section) => sectionObserver.observe(section));
}

/* --------------------------------------------------------------------------
   Reveals
   -------------------------------------------------------------------------- */
const revealables = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window && !reduceMotion.matches) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -9% 0px', threshold: 0.08 });

  revealables.forEach((element) => observer.observe(element));
} else {
  revealables.forEach((element) => element.classList.add('is-in'));
}

/* --------------------------------------------------------------------------
   Statement: word-by-word reveal on scroll
   -------------------------------------------------------------------------- */
const statement = document.querySelector('[data-words]');
let statementWords = [];

function splitStatement(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);

  nodes.forEach((node) => {
    const parts = node.textContent.split(/(\s+)/);
    if (!parts.some((part) => part.trim())) return;

    const fragment = document.createDocumentFragment();
    parts.forEach((part) => {
      if (!part) return;
      if (/^\s+$/.test(part)) {
        fragment.appendChild(document.createTextNode(part));
      } else {
        const span = document.createElement('span');
        span.className = 'word';
        span.textContent = part;
        fragment.appendChild(span);
      }
    });
    node.parentNode.replaceChild(fragment, node);
  });

  statementWords = Array.from(root.querySelectorAll('.word'));
}

function updateStatement() {
  if (!statement || !statementWords.length || reduceMotion.matches) return;
  const rect = statement.getBoundingClientRect();
  const vh = window.innerHeight;
  const start = vh * 0.86;
  const end = -rect.height * 0.2;
  const progress = clamp((start - rect.top) / Math.max(1, start - end), 0, 1);
  const front = progress * (statementWords.length + 3) - 1;

  statementWords.forEach((word, index) => {
    word.style.opacity = index < front ? '1' : '0.16';
  });
}

if (statement) {
  splitStatement(statement);
  updateStatement();
}

/* --------------------------------------------------------------------------
   Work rail: 3D perspective, drag, buttons
   -------------------------------------------------------------------------- */
const rail = document.querySelector('[data-rail]');
const railProgress = document.querySelector('[data-rail-progress]');
const railPrev = document.querySelector('[data-rail-prev]');
const railNext = document.querySelector('[data-rail-next]');
const railCards = rail ? Array.from(rail.querySelectorAll('.work-card')) : [];
let railQueued = false;
let railDragging = false;
let railMoved = 0;
let suppressRailClick = false;
let momentumFrame = 0;

function layoutRail() {
  railQueued = false;
  if (!rail || !railCards.length) return;

  const width = rail.clientWidth || 1;
  const center = width / 2;
  railCards.forEach((card) => {
    const cardCenter = card.offsetLeft + card.offsetWidth / 2 - rail.scrollLeft;
    const norm = clamp((cardCenter - center) / (width * 0.62), -1, 1);
    card.style.setProperty('--ry', `${(norm * 9).toFixed(2)}deg`);
    card.style.setProperty('--tz', `${(-Math.abs(norm) * 44).toFixed(1)}px`);
    card.style.setProperty('--sc', (1 - Math.abs(norm) * 0.032).toFixed(3));
  });

  const max = Math.max(0, rail.scrollWidth - width);
  if (railProgress) {
    const fraction = max ? clamp(rail.scrollLeft / max, 0, 1) : 1;
    railProgress.style.transform = `scaleX(${(0.08 + fraction * 0.92).toFixed(4)})`;
  }
}

function queueRail() {
  if (railQueued) return;
  railQueued = true;
  requestAnimationFrame(layoutRail);
}

if (rail) {
  rail.addEventListener('scroll', queueRail, { passive: true });
  window.addEventListener('resize', queueRail);

  const cardStep = () => {
    const card = railCards[0];
    return card ? card.offsetWidth + 20 : 360;
  };

  const stopMomentum = () => {
    if (momentumFrame) cancelAnimationFrame(momentumFrame);
    momentumFrame = 0;
  };

  const scrollRail = (direction) => {
    stopMomentum();
    rail.scrollBy({ left: direction * cardStep(), behavior: reduceMotion.matches ? 'auto' : 'smooth' });
  };

  railPrev?.addEventListener('click', () => scrollRail(-1));
  railNext?.addEventListener('click', () => scrollRail(1));

  rail.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      scrollRail(1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      scrollRail(-1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      stopMomentum();
      rail.scrollTo({ left: 0, behavior: 'smooth' });
    } else if (event.key === 'End') {
      event.preventDefault();
      stopMomentum();
      rail.scrollTo({ left: rail.scrollWidth, behavior: 'smooth' });
    }
  });

  rail.addEventListener('pointerdown', (event) => {
    if (!finePointer.matches || event.button !== 0) return;
    stopMomentum();
    railDragging = true;
    railMoved = 0;
    suppressRailClick = false;
    const startX = event.clientX;
    const startScroll = rail.scrollLeft;
    let lastX = event.clientX;
    let lastTime = performance.now();
    let velocity = 0;

    rail.classList.add('is-dragging');
    rail.setPointerCapture?.(event.pointerId);

    const move = (moveEvent) => {
      if (!railDragging) return;
      const dx = moveEvent.clientX - startX;
      railMoved = Math.max(railMoved, Math.abs(dx));
      rail.scrollLeft = startScroll - dx;
      const now = performance.now();
      velocity = (moveEvent.clientX - lastX) / Math.max(1, now - lastTime);
      lastX = moveEvent.clientX;
      lastTime = now;
    };

    const up = () => {
      if (!railDragging) return;
      railDragging = false;
      rail.classList.remove('is-dragging');
      rail.removeEventListener('pointermove', move);
      rail.removeEventListener('pointerup', up);
      rail.removeEventListener('pointercancel', up);
      if (railMoved > 8) suppressRailClick = true;

      let v = clamp(velocity, -3, 3);
      if (Math.abs(v) > 0.05) {
        const step = () => {
          v *= 0.94;
          if (Math.abs(v) < 0.04) return;
          rail.scrollLeft -= v * 16;
          momentumFrame = requestAnimationFrame(step);
        };
        momentumFrame = requestAnimationFrame(step);
      }
    };

    rail.addEventListener('pointermove', move);
    rail.addEventListener('pointerup', up);
    rail.addEventListener('pointercancel', up);
  });

  rail.addEventListener('click', (event) => {
    if (!suppressRailClick) return;
    event.preventDefault();
    event.stopPropagation();
    suppressRailClick = false;
  }, true);
}

window.addEventListener('load', queueRail, { once: true });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(queueRail).catch(() => {});
layoutRail();

if (rail && finePointer.matches && !reduceMotion.matches) {
  railCards.forEach((card) => {
    card.addEventListener('pointermove', (event) => {
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / Math.max(1, rect.width);
      const y = (event.clientY - rect.top) / Math.max(1, rect.height);
      card.style.setProperty('--hy', `${((x - 0.5) * 5).toFixed(2)}deg`);
      card.style.setProperty('--hx', `${((0.5 - y) * 4).toFixed(2)}deg`);
      card.style.setProperty('--gx', `${(x * 100).toFixed(1)}%`);
      card.style.setProperty('--gy', `${(y * 100).toFixed(1)}%`);
    });
    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--hy', '0deg');
      card.style.setProperty('--hx', '0deg');
      card.style.setProperty('--gx', '50%');
      card.style.setProperty('--gy', '50%');
    });
  });
}

/* --------------------------------------------------------------------------
   Pointer tilt (stages, ID card)
   -------------------------------------------------------------------------- */
function attachStageTilt(element, max = 4) {
  if (!element || !finePointer.matches || reduceMotion.matches) return;
  element.addEventListener('pointermove', (event) => {
    const rect = element.getBoundingClientRect();
    const x = (event.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const y = (event.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    element.style.setProperty('--tilt-y', `${(x * max).toFixed(2)}deg`);
    element.style.setProperty('--tilt-x', `${(-y * max).toFixed(2)}deg`);
  });
  element.addEventListener('pointerleave', () => {
    element.style.setProperty('--tilt-y', '0deg');
    element.style.setProperty('--tilt-x', '0deg');
  });
}

const monogramStage = document.querySelector('[data-stage="monogram"]');
attachStageTilt(monogramStage, 3.5);

const idCard = document.querySelector('[data-tilt]');
if (idCard && finePointer.matches && !reduceMotion.matches) {
  idCard.addEventListener('pointermove', (event) => {
    const rect = idCard.getBoundingClientRect();
    const x = (event.clientX - rect.left) / Math.max(1, rect.width);
    const y = (event.clientY - rect.top) / Math.max(1, rect.height);
    idCard.style.setProperty('--ry', `${((x - 0.5) * 10).toFixed(2)}deg`);
    idCard.style.setProperty('--rx', `${((0.5 - y) * 8).toFixed(2)}deg`);
    idCard.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
    idCard.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
  });
  idCard.addEventListener('pointerleave', () => {
    idCard.style.setProperty('--ry', '0deg');
    idCard.style.setProperty('--rx', '0deg');
    idCard.style.setProperty('--mx', '50%');
    idCard.style.setProperty('--my', '50%');
  });
}

/* --------------------------------------------------------------------------
   Magnetic buttons
   -------------------------------------------------------------------------- */
if (finePointer.matches && !reduceMotion.matches) {
  document.querySelectorAll('[data-magnetic]').forEach((element) => {
    element.addEventListener('pointermove', (event) => {
      const rect = element.getBoundingClientRect();
      const x = event.clientX - (rect.left + rect.width / 2);
      const y = event.clientY - (rect.top + rect.height / 2);
      element.style.transform = `translate(${clamp(x * 0.14, -6, 6).toFixed(2)}px, ${clamp(y * 0.22, -5, 5).toFixed(2)}px)`;
    });
    element.addEventListener('pointerleave', () => {
      element.style.transform = '';
    });
  });
}

/* --------------------------------------------------------------------------
   Custom cursor
   -------------------------------------------------------------------------- */
const cursor = document.querySelector('.cursor');
if (cursor && finePointer.matches && !reduceMotion.matches) {
  const dot = cursor.querySelector('.cursor-dot');
  const ring = cursor.querySelector('.cursor-ring');
  const label = cursor.querySelector('.cursor-label');
  let targetX = window.innerWidth / 2;
  let targetY = window.innerHeight / 2;
  let ringX = targetX;
  let ringY = targetY;
  let labelX = targetX;
  let labelY = targetY;

  const draw = () => {
    ringX += (targetX - ringX) * 0.16;
    ringY += (targetY - ringY) * 0.16;
    labelX += (targetX - labelX) * 0.22;
    labelY += (targetY - labelY) * 0.22;
    dot.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;
    ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
    label.style.transform = `translate3d(${labelX + 22}px, ${labelY + 18}px, 0)`;
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);

  window.addEventListener('pointermove', (event) => {
    targetX = event.clientX;
    targetY = event.clientY;
  }, { passive: true });

  document.addEventListener('pointerover', (event) => {
    const trigger = event.target.closest?.('[data-cursor], a, button');
    if (!trigger) {
      cursor.classList.remove('is-view', 'is-link');
      return;
    }
    const custom = trigger.closest('[data-cursor]');
    if (custom) {
      cursor.classList.add('is-view');
      cursor.classList.remove('is-link');
      label.textContent = custom.getAttribute('data-cursor-label') || 'Ansehen';
    } else {
      cursor.classList.remove('is-view');
      cursor.classList.add('is-link');
    }
  });

  document.addEventListener('pointerout', (event) => {
    if (event.relatedTarget) return;
    cursor.classList.remove('is-view', 'is-link');
  });
}

/* --------------------------------------------------------------------------
   Mobile menu
   -------------------------------------------------------------------------- */
const menuButton = document.querySelector('.menu-toggle');
const mobileMenu = document.getElementById('mobile-menu');
const pageMain = document.getElementById('main');
const pageFooter = document.querySelector('.footer');
const navBrand = document.querySelector('.brand');
const navCta = document.querySelector('.nav-cta');
let menuOpen = false;
let menuReturnFocus = null;

if (mobileMenu) mobileMenu.inert = true;

function menuFocusables() {
  return [navBrand, menuButton, ...mobileMenu.querySelectorAll('a[href], button')]
    .filter((element) => element && !element.hasAttribute('disabled'));
}

function setMenu(open, restoreFocus = false) {
  if (!mobileMenu || !menuButton) return;
  if (open === menuOpen) return;
  menuOpen = open;

  document.body.classList.toggle('menu-open', open);
  mobileMenu.setAttribute('aria-hidden', String(!open));
  mobileMenu.inert = !open;
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Menü schliessen' : 'Menü öffnen');
  if (pageMain) pageMain.inert = open;
  if (pageFooter) pageFooter.inert = open;
  if (navCta) navCta.tabIndex = open ? -1 : 0;

  if (open) {
    menuReturnFocus = document.activeElement;
    navBrand?.setAttribute('tabindex', '0');
    window.setTimeout(() => mobileMenu.querySelector('a[href]')?.focus(), 120);
  } else if (restoreFocus) {
    const target = menuReturnFocus instanceof HTMLElement ? menuReturnFocus : menuButton;
    target?.focus?.();
  }
}

menuButton?.addEventListener('click', () => setMenu(!menuOpen));

mobileMenu?.querySelectorAll('a[href]').forEach((link) => {
  link.addEventListener('click', () => setMenu(false));
});

document.addEventListener('keydown', (event) => {
  if (!menuOpen) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    setMenu(false, true);
    return;
  }
  if (event.key !== 'Tab') return;
  const focusables = menuFocusables();
  if (!focusables.length) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});

const desktopQuery = window.matchMedia('(min-width: 981px)');
desktopQuery.addEventListener('change', (event) => {
  if (event.matches && menuOpen) setMenu(false);
});

/* --------------------------------------------------------------------------
   3D stages, loaded after the hero copy has painted
   -------------------------------------------------------------------------- */
let stageModule = null;
let heroMounted = false;
let orbMounted = false;

function getStageModule() {
  if (!stageModule) stageModule = import('./stage.js');
  return stageModule;
}

function mountStage(element, kind) {
  if (!element) return;
  getStageModule()
    .then(({ mountStage: mount }) => mount(element, kind))
    .catch((error) => console.warn('3D stage failed:', error));
}

function mountHero() {
  if (heroMounted) return;
  const element = document.querySelector('[data-stage="monogram"]');
  if (!element) return;
  heroMounted = true;
  mountStage(element, 'monogram');
}

function mountOrb() {
  if (orbMounted) return;
  const element = document.querySelector('[data-stage="orb"]');
  if (!element) return;
  orbMounted = true;
  mountStage(element, 'orb');
}

const orb = document.querySelector('[data-stage="orb"]');
if (orb && 'IntersectionObserver' in window) {
  const orbObserver = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      mountOrb();
      orbObserver.disconnect();
    }
  }, { rootMargin: '480px 0px' });
  orbObserver.observe(orb);
} else {
  mountOrb();
}

function scheduleHeroStage() {
  if (heroMounted) return;
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(mountHero, { timeout: 1500 });
  } else {
    window.setTimeout(mountHero, 800);
  }
}

window.addEventListener('load', scheduleHeroStage, { once: true });
window.setTimeout(scheduleHeroStage, 2200);

/* --------------------------------------------------------------------------
   Final scroll state + measure
   -------------------------------------------------------------------------- */
window.addEventListener('load', () => {
  onScroll();
  queueRail();
}, { once: true });

onScroll();
