const html = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const mobileQuery = window.matchMedia('(max-width: 900px), (pointer: coarse)');
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const lerp = (a, b, t) => a + (b - a) * t;

/* --------------------------------------------------------------------------
   Ready state (loader out, hero entrance in)
   -------------------------------------------------------------------------- */
let readyDone = false;
function revealPage() {
  if (readyDone) return;
  readyDone = true;
  html.classList.add('is-ready');
}
requestAnimationFrame(() => window.setTimeout(revealPage, 420));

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
   WebGL
   -------------------------------------------------------------------------- */
const canvas = document.getElementById('gl');
let scene = null;

// Build the 3D only after the web fonts have loaded and the hero copy has
// had time to finish its entrance, so Three.js and createScene() cannot
// delay the largest contentful paint. A hard timeout covers old browsers.
function startScene() {
  import('./scene.js')
    .then(({ createScene }) => {
      try {
        scene = createScene(canvas);
      } catch (error) {
        console.warn('Scene failed:', error);
      }
      if (!scene) html.classList.add('no-webgl');
    })
    .catch((error) => {
      console.warn('Scene module failed:', error);
      html.classList.add('no-webgl');
    });
}

let sceneQueued = false;
function queueScene() {
  if (sceneQueued) return;
  sceneQueued = true;
  window.setTimeout(startScene, 220);
}

const SCENE_DELAY = 2600;
function startWhenReady() {
  const wait = Math.max(600, SCENE_DELAY - performance.now());
  window.setTimeout(queueScene, wait);
}

if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(startWhenReady).catch(startWhenReady);
} else {
  window.setTimeout(queueScene, SCENE_DELAY);
}
window.setTimeout(queueScene, 4000);

/* --------------------------------------------------------------------------
   Statement words
   -------------------------------------------------------------------------- */
function splitWords(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const textNodes = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode);

  textNodes.forEach((node) => {
    const fragment = document.createDocumentFragment();
    node.textContent.split(/(\s+)/).forEach((part) => {
      if (!part) return;
      if (/^\s+$/.test(part)) {
        fragment.appendChild(document.createTextNode(part));
      } else {
        const span = document.createElement('span');
        span.className = 'w';
        span.textContent = part;
        fragment.appendChild(span);
      }
    });
    node.parentNode.replaceChild(fragment, node);
  });

  return Array.from(root.querySelectorAll('.w'));
}

const statement = document.querySelector('[data-words]');
const words = statement ? splitWords(statement) : [];
if (reduceMotion.matches) {
  words.forEach((word) => { word.style.opacity = '1'; });
}

/* --------------------------------------------------------------------------
   Elements, measurements
   -------------------------------------------------------------------------- */
const nav = document.getElementById('nav');
const progressBar = document.querySelector('.progress span');
const heroCopy = document.querySelector('.hero-copy');
const resetHeroCopy = () => {
  if (!heroCopy || !reduceMotion.matches) return;
  heroCopy.style.transform = '';
  heroCopy.style.opacity = '';
};
reduceMotion.addEventListener('change', resetHeroCopy);
resetHeroCopy();
const steps = document.querySelector('[data-steps]');
const stepsFill = steps ? steps.querySelector('.steps-fill') : null;
const contactSection = document.getElementById('contact');

const layout = {
  vh: window.innerHeight,
  maxScroll: 1,
  statementTop: 0,
  statementHeight: 0,
  stepsTop: 0,
  stepsHeight: 0,
  contactTop: 0
};

let measureQueued = false;
function measure() {
  measureQueued = false;
  layout.vh = window.innerHeight;
  layout.maxScroll = Math.max(1, document.documentElement.scrollHeight - layout.vh);

  if (statement) {
    const rect = statement.getBoundingClientRect();
    layout.statementTop = rect.top + window.scrollY;
    layout.statementHeight = rect.height;
  }
  if (steps) {
    const rect = steps.getBoundingClientRect();
    layout.stepsTop = rect.top + window.scrollY;
    layout.stepsHeight = steps.offsetHeight;
  }
  if (contactSection) {
    layout.contactTop = contactSection.getBoundingClientRect().top + window.scrollY;
  }
}
function queueMeasure() {
  if (measureQueued) return;
  measureQueued = true;
  requestAnimationFrame(measure);
}

measure();
window.addEventListener('resize', () => {
  measure();
  scene?.resize();
});
window.addEventListener('load', queueMeasure);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(queueMeasure).catch(() => {});
if ('ResizeObserver' in window) new ResizeObserver(queueMeasure).observe(document.body);

/* --------------------------------------------------------------------------
   Reveals
   -------------------------------------------------------------------------- */
const revealables = document.querySelectorAll('.reveal, .project-wrap');
if ('IntersectionObserver' in window && !reduceMotion.matches) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -9% 0px', threshold: 0.1 });

  revealables.forEach((element) => observer.observe(element));
} else {
  revealables.forEach((element) => element.classList.add('is-in'));
}

/* --------------------------------------------------------------------------
   Nav state + active section
   -------------------------------------------------------------------------- */
const navLinks = Array.from(document.querySelectorAll('.nav-menu a'));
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
   Mobile menu
   -------------------------------------------------------------------------- */
const menuButton = document.querySelector('.menu-toggle');
const mobileMenu = document.getElementById('mobile-menu');
const pageMain = document.getElementById('main');
const pageFooter = document.querySelector('.footer');
const navBrand = nav?.querySelector('.brand');
const navMenu = nav?.querySelector('.nav-menu');
const navCta = nav?.querySelector('.nav-cta');
let menuReturnFocus = null;

if (mobileMenu) mobileMenu.inert = true;

function setMenu(open, restoreFocus = false) {
  const isOpen = document.body.classList.contains('menu-open');
  if (open === isOpen) return;

  if (open) menuReturnFocus = document.activeElement;
  document.body.classList.toggle('menu-open', open);
  if (menuButton) {
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Menü schliessen' : 'Menü öffnen');
  }
  if (mobileMenu) {
    mobileMenu.setAttribute('aria-hidden', String(!open));
    mobileMenu.inert = !open;
  }
  if (pageMain) pageMain.inert = open;
  if (pageFooter) pageFooter.inert = open;
  [navBrand, navMenu, navCta].forEach((el) => { if (el) el.inert = open; });

  if (open) {
    window.setTimeout(() => {
      if (!document.body.classList.contains('menu-open')) return;
      const first = mobileMenu?.querySelector('a[href]');
      if (first) first.focus({ preventScroll: true });
    }, 160);
  } else if (restoreFocus) {
    const target = menuReturnFocus instanceof HTMLElement ? menuReturnFocus : menuButton;
    if (target) target.focus();
  }
}

menuButton?.addEventListener('click', () => {
  setMenu(!document.body.classList.contains('menu-open'));
});
mobileMenu?.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    setMenu(false);
    const href = link.getAttribute('href');
    if (!href || !href.startsWith('#')) return;
    const target = document.querySelector(href);
    if (!target) return;
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });
});
document.addEventListener('keydown', (event) => {
  if (!document.body.classList.contains('menu-open')) return;

  if (event.key === 'Escape') {
    event.preventDefault();
    setMenu(false, true);
    return;
  }

  if (event.key !== 'Tab' || !mobileMenu) return;
  const focusables = Array.from(mobileMenu.querySelectorAll('a[href]'));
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
window.matchMedia('(min-width: 1025px)').addEventListener('change', (event) => {
  if (event.matches) setMenu(false);
});

/* --------------------------------------------------------------------------
   Project hover preview
   -------------------------------------------------------------------------- */
const preview = document.querySelector('.preview');
const previewImage = preview ? preview.querySelector('img') : null;
const projectLinks = Array.from(document.querySelectorAll('[data-preview]'));

let previewVisible = false;
let previewX = 0;
let previewY = 0;
let pointerX = window.innerWidth / 2;
let pointerY = window.innerHeight / 2;

if (preview && previewImage && finePointer.matches) {
  projectLinks.forEach((link) => {
    link.addEventListener('pointerenter', (event) => {
      if (event.pointerType === 'touch') return;
      const src = link.getAttribute('data-preview');
      if (!src) return;
      if (previewImage.getAttribute('src') !== src) previewImage.setAttribute('src', src);
      previewVisible = true;
      preview.classList.add('is-visible');
      previewX = event.clientX;
      previewY = event.clientY;
    });
    link.addEventListener('pointerleave', () => {
      previewVisible = false;
      preview.classList.remove('is-visible');
    });
  });

  window.addEventListener('load', () => {
    window.setTimeout(() => {
      projectLinks.forEach((link) => {
        const image = new Image();
        image.src = link.getAttribute('data-preview');
      });
    }, 700);
  }, { once: true });
} else if (preview) {
  preview.remove();
}

/* --------------------------------------------------------------------------
   Cursor + magnetic elements
   -------------------------------------------------------------------------- */
const cursor = document.querySelector('.cursor');
const cursorRing = cursor ? cursor.querySelector('.cursor-ring') : null;
const cursorDot = cursor ? cursor.querySelector('.cursor-dot') : null;
const cursorLabel = cursor ? cursor.querySelector('.cursor-label') : null;

const cursorState = {
  enabled: finePointer.matches && !reduceMotion.matches,
  dotX: pointerX,
  dotY: pointerY,
  ringX: pointerX,
  ringY: pointerY,
  mode: ''
};

if (cursor && cursorState.enabled) {
  html.classList.add('has-cursor');

  const setMode = (target) => {
    if (!(target instanceof Element)) return;
    const view = target.closest('[data-cursor="view"]');
    const interactive = target.closest('a, button');
    let mode = '';
    if (view) mode = 'view';
    else if (interactive) mode = 'hover';
    if (mode === cursorState.mode) return;
    cursorState.mode = mode;
    cursor.classList.toggle('is-view', mode === 'view');
    cursor.classList.toggle('is-hover', mode === 'hover');
    if (cursorLabel) {
      cursorLabel.textContent = view?.getAttribute('data-cursor-label') || 'Ansehen';
    }
  };

  document.addEventListener('pointerover', (event) => setMode(event.target));
  document.addEventListener('pointerdown', () => cursor.classList.add('is-pressed'));
  document.addEventListener('pointerup', () => cursor.classList.remove('is-pressed'));
  document.addEventListener('mouseleave', () => { cursor.style.opacity = '0'; });
  document.addEventListener('mouseenter', () => { cursor.style.opacity = '1'; });

  const magnetic = Array.from(document.querySelectorAll('[data-magnetic]'));
  magnetic.forEach((element) => {
    element.addEventListener('pointermove', (event) => {
      const rect = element.getBoundingClientRect();
      const x = (event.clientX - rect.left - rect.width / 2) * 0.16;
      const y = (event.clientY - rect.top - rect.height / 2) * 0.26;
      element.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
    });
    element.addEventListener('pointerleave', () => {
      element.style.transform = '';
    });
  });
} else if (cursor) {
  cursor.remove();
}

/* --------------------------------------------------------------------------
   ID card tilt
   -------------------------------------------------------------------------- */
const tiltCard = document.querySelector('[data-tilt]');
if (tiltCard && cursorState.enabled) {
  tiltCard.addEventListener('pointermove', (event) => {
    const rect = tiltCard.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    tiltCard.style.transform = `perspective(900px) rotateX(${(-py * 7).toFixed(2)}deg) rotateY(${(px * 9).toFixed(2)}deg) translateZ(0)`;
  });
  tiltCard.addEventListener('pointerleave', () => {
    tiltCard.style.transform = '';
  });
}

/* --------------------------------------------------------------------------
   Pointer tracking
   -------------------------------------------------------------------------- */
window.addEventListener('pointermove', (event) => {
  pointerX = event.clientX;
  pointerY = event.clientY;
}, { passive: true });

/* --------------------------------------------------------------------------
   Main loop
   -------------------------------------------------------------------------- */
const pointer = { x: 0, y: 0 };
let lastTime = performance.now();
let lastScroll = window.scrollY;
let scrollVelocity = 0;
let canvasOpacity = 0;

function frame(now) {
  const delta = Math.min(0.08, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;

  const scrollY = window.scrollY;
  const progress = clamp(scrollY / layout.maxScroll, 0, 1);
  const rawVelocity = scrollY - lastScroll;
  scrollVelocity = lerp(scrollVelocity, rawVelocity, 0.16);
  lastScroll = scrollY;

  nav?.classList.toggle('is-scrolled', scrollY > 24);
  if (progressBar) progressBar.style.transform = `scaleX(${progress.toFixed(4)})`;

  if (heroCopy && !reduceMotion.matches) {
    const heroProgress = clamp(scrollY / Math.max(1, layout.vh), 0, 1.4);
    heroCopy.style.transform = `translate3d(0, ${(heroProgress * (layout.vh < 900 ? 48 : 92)).toFixed(1)}px, 0)`;
    heroCopy.style.opacity = String(clamp(1 - heroProgress * 1.35, 0, 1).toFixed(3));
  }

  if (statement && words.length) {
    const top = layout.statementTop - scrollY;
    const height = layout.statementHeight || 1;
    const start = layout.vh * 0.84;
    const end = -height * 0.4;
    const local = clamp((start - top) / Math.max(1, start - end), 0, 1);
    const total = words.length;

    for (let i = 0; i < total; i++) {
      const word = words[i];
      const threshold = (i / total) * 0.58;
      const t = reduceMotion.matches ? 1 : clamp((local - threshold) / 0.42, 0, 1);
      const opacity = (0.16 + 0.84 * t).toFixed(3);
      if (word.dataset.opacity !== opacity) {
        word.style.opacity = opacity;
        word.dataset.opacity = opacity;
        word.style.transform = t >= 0.999 ? '' : `translateY(${((1 - t) * 7).toFixed(1)}px)`;
      }
    }
  }

  if (stepsFill && steps) {
    const top = layout.stepsTop - scrollY;
    const height = layout.stepsHeight || 1;
    const t = reduceMotion.matches
      ? 1
      : clamp((layout.vh * 0.82 - top) / Math.max(1, height + layout.vh * 0.15), 0, 1);
    stepsFill.style.transform = `scaleX(${t.toFixed(3)})`;
  }

  if (canvas) {
    const narrowScreen = mobileQuery.matches;
    const heroFade = clamp(1 - (scrollY - layout.vh * 0.08) / (layout.vh * 0.5), 0, 1);
    let targetOpacity = narrowScreen ? Math.max(heroFade, 0.55) : heroFade;

    if (!narrowScreen && layout.contactTop) {
      const distance = layout.contactTop - scrollY;
      const contactFade = clamp((layout.vh * 1.05 - distance) / (layout.vh * 0.45), 0, 1);
      targetOpacity = Math.max(targetOpacity, contactFade);
    }

    canvasOpacity += (targetOpacity - canvasOpacity) * (1 - Math.exp(-7 * delta));
    canvas.style.opacity = canvasOpacity.toFixed(3);
  }

  if (scene) {
    pointer.x = (pointerX / Math.max(1, window.innerWidth)) * 2 - 1;
    pointer.y = -((pointerY / Math.max(1, window.innerHeight)) * 2 - 1);
    scene.render(now / 1000, progress, pointer, delta, reduceMotion.matches, canvasOpacity > 0.02, scrollVelocity);
  }

  if (cursor && cursorState.enabled) {
    cursorState.dotX = pointerX;
    cursorState.dotY = pointerY;
    const follow = 1 - Math.exp(-16 * delta);
    cursorState.ringX += (pointerX - cursorState.ringX) * follow;
    cursorState.ringY += (pointerY - cursorState.ringY) * follow;

    if (cursorDot) {
      cursorDot.style.transform = `translate(${cursorState.dotX.toFixed(2)}px, ${cursorState.dotY.toFixed(2)}px) translate(-50%, -50%)`;
    }
    if (cursorRing) {
      cursorRing.style.transform = `translate(${cursorState.ringX.toFixed(2)}px, ${cursorState.ringY.toFixed(2)}px) translate(-50%, -50%)`;
    }
    if (cursorLabel) {
      cursorLabel.style.transform = `translate(${cursorState.ringX.toFixed(2)}px, ${cursorState.ringY.toFixed(2)}px) translate(-50%, -50%)`;
    }
  }

  if (preview && previewVisible) {
    const follow = 1 - Math.exp(-14 * delta);
    previewX += (pointerX - previewX) * follow;
    previewY += (pointerY - previewY) * follow;
    const tilt = clamp((pointerX - previewX) * 0.05, -5, 5);
    const scale = 1 - Math.min(0.045, Math.abs(scrollVelocity) * 0.0025);
    preview.style.transform = `translate3d(${previewX.toFixed(2)}px, ${previewY.toFixed(2)}px, 0) translate(-50%, -50%) rotate(${tilt.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
  }

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
