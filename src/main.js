const html = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const canAnimate = 'IntersectionObserver' in window && !reduceMotion.matches;

// Only hide reveals once this module is actually running. If the script fails
// to load, the content stays visible instead of being stuck at opacity 0.
if (canAnimate) html.classList.add('has-motion');

/* --------------------------------------------------------------------------
   Phone UI scaling — mockups are authored at 390 × 844 and scaled to fit.
   -------------------------------------------------------------------------- */
function fitPhones() {
  document.querySelectorAll('[data-phone]').forEach((phone) => {
    const screen = phone.querySelector('.phone__screen');
    if (!screen) return;
    const scale = screen.clientWidth / 390;
    if (scale > 0) phone.style.setProperty('--scale', scale.toFixed(4));
  });
}

fitPhones();
window.addEventListener('resize', fitPhones, { passive: true });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitPhones).catch(() => {});
window.addEventListener('load', fitPhones, { once: true });

if ('ResizeObserver' in window) {
  const resizeObserver = new ResizeObserver(fitPhones);
  document.querySelectorAll('[data-phone] .phone__screen').forEach((screen) => resizeObserver.observe(screen));
}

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
   Navigation state
   -------------------------------------------------------------------------- */
const localnav = document.querySelector('.localnav');
let scrollQueued = false;

function onScroll() {
  scrollQueued = false;
  if (localnav) localnav.classList.toggle('is-scrolled', window.scrollY > 6);
}

window.addEventListener('scroll', () => {
  if (scrollQueued) return;
  scrollQueued = true;
  requestAnimationFrame(onScroll);
}, { passive: true });

/* --------------------------------------------------------------------------
   Reveals
   -------------------------------------------------------------------------- */
const revealables = Array.from(document.querySelectorAll('.reveal'));

if (!canAnimate) {
  revealables.forEach((element) => element.classList.add('is-in'));
} else {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  revealables.forEach((element) => observer.observe(element));
}

/* --------------------------------------------------------------------------
   Hero: pointer tilt on the device
   -------------------------------------------------------------------------- */
const tiltPhone = document.querySelector('[data-tilt]');
const heroDevice = tiltPhone ? tiltPhone.closest('.hero__device') : null;

if (tiltPhone && heroDevice && finePointer.matches && !reduceMotion.matches) {
  heroDevice.addEventListener('pointermove', (event) => {
    const rect = heroDevice.getBoundingClientRect();
    const x = (event.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const y = (event.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    tiltPhone.style.setProperty('--ry', `${(x * 11).toFixed(2)}deg`);
    tiltPhone.style.setProperty('--rx', `${(-y * 7).toFixed(2)}deg`);
  });
  heroDevice.addEventListener('pointerleave', () => {
    tiltPhone.style.setProperty('--ry', '0deg');
    tiltPhone.style.setProperty('--rx', '0deg');
  });
}

/* --------------------------------------------------------------------------
   Showcase: scroll drives the app on screen and the 3D angle
   -------------------------------------------------------------------------- */
const showcase = document.querySelector('[data-showcase]');

if (showcase) {
  const phone = showcase.querySelector('[data-stage-phone]');
  const slides = Array.from(showcase.querySelectorAll('[data-slide]'));
  const screens = Array.from(showcase.querySelectorAll('.phone__ui .ui'));
  const dots = Array.from(showcase.querySelectorAll('[data-dot]'));
  const count = showcase.querySelector('[data-count]');
  const bar = showcase.querySelector('[data-showbar]');
  const total = slides.length;
  const rotations = [
    [-16, 2, -1],
    [9, 3, 1],
    [-7, 2, -1],
    [15, 3, 1],
    [-11, 2, 0],
    [7, 2, 1]
  ];
  let active = -1;
  let queued = false;

  function setActive(index) {
    if (index === active) return;
    active = index;

    slides.forEach((slide, i) => {
      const on = i === index;
      slide.classList.toggle('is-active', on);
      slide.inert = !on;
    });
    screens.forEach((screen, i) => screen.classList.toggle('is-active', i === index));
    dots.forEach((dot, i) => dot.setAttribute('aria-current', i === index ? 'true' : 'false'));

    if (count) count.textContent = `${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;

    if (phone) {
      const [ry, rx, rz] = rotations[index] || [0, 0, 0];
      phone.style.setProperty('--ry', `${ry}deg`);
      phone.style.setProperty('--rx', `${rx}deg`);
      phone.style.setProperty('--rz', `${rz}deg`);
    }
  }

  function update() {
    queued = false;
    const rect = showcase.getBoundingClientRect();
    const scrollable = Math.max(1, showcase.offsetHeight - window.innerHeight);
    const raw = clamp(-rect.top / scrollable, 0, 1);
    const progress = clamp((raw - 0.012) / 0.976, 0, 1);
    const index = Math.min(total - 1, Math.floor(progress * total));
    setActive(index);

    if (bar) bar.style.transform = `scaleX(${raw.toFixed(4)})`;
  }

  function queueUpdate() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  }

  window.addEventListener('scroll', queueUpdate, { passive: true });
  window.addEventListener('resize', queueUpdate);
  window.addEventListener('load', queueUpdate, { once: true });

  dots.forEach((dot, index) => {
    dot.addEventListener('click', () => {
      const rect = showcase.getBoundingClientRect();
      const top = rect.top + window.scrollY;
      const span = Math.max(1, showcase.offsetHeight - window.innerHeight);
      const target = top + ((index + 0.5) / total) * span;
      window.scrollTo({ top: target, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    });
  });

  setActive(0);
  update();
}

/* --------------------------------------------------------------------------
   Design: flip the device
   -------------------------------------------------------------------------- */
const flipDevice = document.querySelector('[data-flip-device]');

if (flipDevice) {
  const sideButtons = Array.from(flipDevice.querySelectorAll('[data-side-btn]'));
  sideButtons.forEach((button) => {
    button.addEventListener('click', () => {
      flipDevice.dataset.side = button.dataset.sideBtn;
      sideButtons.forEach((other) => {
        other.setAttribute('aria-pressed', String(other === button));
      });
    });
  });
}

onScroll();
