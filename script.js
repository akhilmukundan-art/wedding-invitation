// Enter the supplied URLs when available. An embed URL must point to the same
// location as its click-through URL. No location is assumed in the meantime.
const maps = {
  ceremony: {
    embedUrl: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d31423.78459330411!2d76.24008536338805!3d10.101289638925081!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3b080e2c5e2d4df5%3A0x50a774760e877f98!2sSt.%20Antony's%20Roman%20Catholic%20Church!5e0!3m2!1sen!2sin!4v1796581568507!5m2!1sen!2sin",
    linkUrl: 'https://maps.app.goo.gl/XaTmiNgNRA3HieEy7',
  },
  reception: {
    embedUrl: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3927.4385796477263!2d76.2203079768881!3d10.144959589968094!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3b08117cde2d6a37%3A0x14a453adfae76325!2sREVERIE!5e0!3m2!1sen!2sin!4v1796581762536!5m2!1sen!2sin',
    linkUrl: 'https://www.google.com/maps?cid=1487405783643022117',
  },
};

const weddingDateTime = '2026-12-30T15:00:00+05:30';
const weddingTimestamp = Date.parse(weddingDateTime);

const images = {
  hero: 'assets/images/wedding/hero-artwork.svg',
  'couple-names': 'assets/images/wedding/couple-names.svg',
  portrait: 'assets/images/wedding/couple-portrait.png',
  date: 'assets/images/wedding/ceremony-date.svg',
  'ceremony-wide': 'assets/images/wedding/ceremony-wide.png',
  reception: 'assets/images/wedding/reception-image.png',
  footer: 'assets/images/wedding/footer-artwork.svg',
};

// PDF coordinates use the top-left of a 390 × 3640 page.
function applyPdfCoordinates() {
  for (const element of document.querySelectorAll('[style*="--x"]')) {
    const section = element.closest('.section');
    const sectionTop = Number.parseFloat(getComputedStyle(section).top);
    const values = element.style;
    const x = Number(values.getPropertyValue('--x'));
    const y = Number(values.getPropertyValue('--y'));
    const width = Number(values.getPropertyValue('--w'));
    const height = Number(values.getPropertyValue('--h'));
    const baseline = Number(values.getPropertyValue('--baseline'));
    const size = Number(values.getPropertyValue('--size'));
    element.style.left = `${x}px`;
    element.style.top = `${(baseline || y) - sectionTop - (baseline ? size * 0.82 : 0)}px`;
    if (width) element.style.width = `${width}px`;
    if (height) element.style.height = `${height}px`;
    if (size) element.style.fontSize = `${size}px`;
  }
}

let sectionLayout;
let heroLayout;
let mobileViewportWidth;
let mobileViewportHeight;
let mobileHeroHeight;
let provisionalHeroHeight = false;

function rememberLayout() {
  const sections = [...document.querySelectorAll('.section')];
  sectionLayout = sections.map(section => ({
    section,
    top: Number.parseFloat(getComputedStyle(section).top),
    height: Number.parseFloat(getComputedStyle(section).height),
    items: [...section.children].filter(element => element.style.top || element.classList.contains('countdown')).map(element => ({
      element,
      top: Number.parseFloat(getComputedStyle(element).top),
      height: baselineHeight(element),
    })),
  }));
  heroLayout = [...document.querySelector('.hero-group').children].map(element => ({
    element,
    top: Number.parseFloat(getComputedStyle(element).top),
    height: baselineHeight(element),
  }));
}

// The approved line boxes have explicit line heights. Measure those boxes from
// the authored breaks, so a late font swap cannot change the layout baseline.
function baselineHeight(element) {
  if (!element.classList.contains('line')) return element.offsetHeight;
  const lineHeight = parseFloat(getComputedStyle(element).lineHeight);
  if (!Number.isFinite(lineHeight)) return element.offsetHeight;
  const lines = element.querySelectorAll('br').length + 1;
  const extra = element.classList.contains('scripture')
    ? parseFloat(getComputedStyle(element.querySelector('span')).marginTop) : 0;
  return Math.ceil(lineHeight * lines + (Number.isFinite(extra) ? extra : 0));
}

function reflowItems(items) {
  let addedHeight = 0;
  for (const item of items) {
    const precedingGrowth = items.reduce((total, earlier) => {
      if (earlier === item || !earlier.element.classList.contains('line')) return total;
      return earlier.top + earlier.height <= item.top ? total + Math.max(0, earlier.element.offsetHeight - earlier.height) : total;
    }, 0);
    item.element.style.top = `${item.top + precedingGrowth}px`;
    if (item.element.classList.contains('line')) addedHeight += Math.max(0, item.element.offsetHeight - item.height);
  }
  return addedHeight;
}

function resizeInvitation() {
  const viewportWidth = window.innerWidth || document.documentElement.clientWidth;
  if (!Number.isFinite(viewportWidth) || viewportWidth <= 0) return;
  const scale = Math.min(viewportWidth / 390, 1);
  const viewport = document.querySelector('.invitation-viewport');
  const invitation = document.querySelector('.invitation');
  const hero = document.querySelector('.hero');
  const heroGroup = document.querySelector('.hero-group');
  const mobile = window.matchMedia('(max-width: 767px), (max-height: 500px) and (pointer: coarse)').matches;
  const visualHeight = window.visualViewport?.height;
  const fallbackHeight = window.innerHeight || document.documentElement.clientHeight;
  const heights = [visualHeight, fallbackHeight, window.screen?.height]
    .filter(height => Number.isFinite(height) && height >= 320);
  const visibleHeight = heights.length ? Math.min(...heights) : undefined;
  // Browser toolbar motion changes visualViewport.height during scrolling.
  // Keep the hero and the following ribbon anchored until the layout width changes.
  if (mobile && (mobileViewportWidth !== viewportWidth || provisionalHeroHeight)) {
    mobileViewportWidth = viewportWidth;
    mobileViewportHeight = visibleHeight;
    provisionalHeroHeight = !Number.isFinite(visibleHeight) || visibleHeight < 320;
    mobileHeroHeight = provisionalHeroHeight ? 620 : Math.max(320, visibleHeight / scale - 60);
  }
  const heroHeight = mobile ? mobileHeroHeight : 620;
  for (const { section, top, height, items } of sectionLayout) {
    section.style.top = `${top}px`;
    section.style.height = `${height}px`;
    for (const item of items) item.element.style.top = `${item.top}px`;
  }
  for (const item of heroLayout) item.element.style.top = `${item.top}px`;
  for (const line of document.querySelectorAll('.line')) {
    const baseSize = Number(line.style.getPropertyValue('--size'));
    const excluded = line.classList.contains('ceremony-time') || line.classList.contains('reception-name');
    const enlargedSize = baseSize <= 8 ? 12 : baseSize <= 10 ? 15 : 17;
    const refinedSize = baseSize + (enlargedSize - baseSize) * 0.6;
    const originalLineHeight = line.classList.contains('reception-address') ? 14.4 : baseSize <= 8 ? 10 : 15;
    const enlargedLineHeight = Math.max(enlargedSize * 1.25, 19);
    const refinedLineHeight = originalLineHeight + (enlargedLineHeight - originalLineHeight) * 0.6;
    const size = excluded ? baseSize : refinedSize * 0.95 / scale;
    line.style.fontSize = `${size}px`;
    line.style.lineHeight = excluded ? '' : `${refinedLineHeight / scale}px`;
  }
  const ribbonText = document.querySelector('.ribbon-track');
  ribbonText.style.fontSize = `${9.88 / scale}px`;
  const countdown = document.querySelector('.countdown');
  countdown.style.gap = `${7 + Math.min(1, Math.max(0, (viewportWidth - 280) / 110))}px`;
  const countdownNumberSize = Math.min(32, 28.5 * scale / (280 / 390));
  for (const number of document.querySelectorAll('.countdown strong')) {
    number.style.fontSize = `${countdownNumberSize / scale}px`;
    number.style.lineHeight = `${(countdownNumberSize + 1) / scale}px`;
  }
  for (const caption of document.querySelectorAll('.countdown span')) {
    caption.style.fontSize = `${9.12 / scale}px`;
    caption.style.lineHeight = `${11.6 / scale}px`;
  }
  reflowItems(heroLayout);
  hero.style.height = `${heroHeight}px`;
  const heroStart = Math.min(...heroLayout.map(item => item.element.offsetTop));
  const heroEnd = Math.max(...heroLayout.map(item => item.element.offsetTop + item.element.offsetHeight));
  const groupScale = mobile ? Math.min(1, Math.max(heroHeight, 0) / (heroEnd - heroStart)) : 1;
  heroGroup.style.top = `${mobile ? heroHeight / 2 - ((heroStart + heroEnd) / 2) * groupScale : 0}px`;
  heroGroup.style.left = `${mobile ? (390 - 390 * groupScale) / 2 : 0}px`;
  heroGroup.style.transform = groupScale < 1 ? `scale(${groupScale})` : 'none';
  heroGroup.style.transformOrigin = 'top left';
  let nextTop = heroHeight;
  for (const record of sectionLayout.slice(1)) {
    const { section, height, items } = record;
    section.style.top = `${nextTop}px`;
    const growth = reflowItems(items);
    section.style.height = `${height + growth}px`;
    nextTop += height + growth;
  }
  invitation.style.height = `${nextTop}px`;
  if (Number.isFinite(nextTop) && nextTop > 0) {
    viewport.style.setProperty('--scale', scale);
    viewport.style.height = `${nextTop * scale}px`;
  }
}

const animatedGradients = [];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let gradientFrame;
let gradientStart;

function setGradientMotion() {
  window.cancelAnimationFrame(gradientFrame);
  gradientFrame = undefined;
  gradientStart = undefined;
  for (const item of animatedGradients) {
    item.gradient.setAttribute('gradientTransform', 'translate(0 0)');
    for (const shape of item.shapes) {
      shape.setAttribute('fill', `url(#${reducedMotion.matches ? item.staticId : item.animatedId})`);
    }
  }
  if (!reducedMotion.matches && !document.hidden && animatedGradients.length) {
    gradientFrame = window.requestAnimationFrame(animateGradients);
  }
}

function animateGradients(time) {
  if (document.hidden) {
    gradientFrame = undefined;
    return;
  }
  if (gradientStart === undefined) gradientStart = time;
  for (const item of animatedGradients) {
    const phase = ((time - gradientStart) % item.duration) / item.duration;
    item.gradient.setAttribute('gradientTransform', `translate(${item.x * phase} ${item.y * phase})`);
  }
  gradientFrame = window.requestAnimationFrame(animateGradients);
}

async function inlineAnimatedSvg(slot, src) {
  try {
    const response = await fetch(src);
    if (!response.ok) throw new Error('SVG unavailable');
    const source = new DOMParser().parseFromString(await response.text(), 'image/svg+xml');
    if (source.querySelector('parsererror')) throw new Error('Invalid SVG');
    const svg = document.importNode(source.documentElement, true);
    const gradient = svg.querySelector('#hero-metallic-gold');
    const staticGradient = svg.querySelector('#hero-static-gold');
    const motion = gradient?.querySelector('animateTransform');
    if (!gradient || !staticGradient || !motion) return;
    const [x, y] = motion.getAttribute('to').trim().split(/\s+/).map(Number);
    const duration = Number.parseFloat(motion.getAttribute('dur')) * 1000;
    if (![x, y, duration].every(Number.isFinite) || duration <= 0) return;
    const animatedId = `${slot.dataset.image}-metallic-gold`;
    const staticId = `${slot.dataset.image}-static-gold`;
    gradient.id = animatedId;
    staticGradient.id = staticId;
    motion.remove();
    // The asset's class rule uses a shared ID; local fills avoid cross-SVG collisions.
    svg.querySelector('defs style')?.remove();
    const shapes = [...svg.querySelectorAll('.cls-1')];
    for (const shape of shapes) shape.setAttribute('fill', `url(#${reducedMotion.matches ? staticId : animatedId})`);
    svg.setAttribute('aria-hidden', 'true');
    slot.replaceChildren(svg);
    slot.dataset.inlineGradient = '';
    animatedGradients.push({ gradient, shapes, animatedId, staticId, x, y, duration });
    if (!reducedMotion.matches && gradientFrame === undefined) {
      gradientFrame = window.requestAnimationFrame(animateGradients);
    }
  } catch {
    // Keep the image already in the HTML when the animation enhancement fails.
  }
}

reducedMotion.addEventListener?.('change', setGradientMotion);
if (!reducedMotion.addEventListener) reducedMotion.addListener(setGradientMotion);
document.addEventListener('visibilitychange', setGradientMotion);

function configureImages() {
  for (const img of document.querySelectorAll('.image-slot img')) {
    let retries = 0;
    const retry = () => {
      if (retries >= (img.closest('[data-image="footer"]') ? 3 : 1)) return;
      retries += 1;
      const url = new URL(img.src, document.baseURI);
      url.searchParams.set('retry', String(retries));
      window.setTimeout(() => { img.src = url.href; }, retries * 500);
    };
    img.addEventListener('error', retry);
    if (img.complete && !img.naturalWidth) retry();
  }
  const svgObserver = 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        svgObserver.unobserve(entry.target);
        inlineAnimatedSvg(entry.target, images[entry.target.dataset.image]);
      }
    }, { rootMargin: '200px' })
    : null;
  for (const slot of document.querySelectorAll('[data-image]')) {
    const src = images[slot.dataset.image];
    if (!src) continue;
    if (src.endsWith('.svg') && slot.dataset.image !== 'footer' && slot.querySelector('img')) {
      // Fetch once for inline gradient animation, only when the slot nears view.
      if (slot.dataset.image === 'hero' || !svgObserver) inlineAnimatedSvg(slot, src);
      else svgObserver.observe(slot);
    }
  }
}

function configureMaps() {
  const observer = 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.dataset.mapVisible = 'true';
        observer.unobserve(entry.target);
        mountMap(entry.target);
      }
    }, { rootMargin: '200px' })
    : null;
  for (const slot of document.querySelectorAll('[data-map]')) {
    const map = maps[slot.dataset.map];
    if (!map?.embedUrl || !map?.linkUrl) continue;
    const link = document.createElement('a');
    link.href = map.linkUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label', `Open ${slot.dataset.map} location in Google Maps`);
    slot.replaceChildren(link);
    if (observer) observer.observe(slot);
    else mountMap(slot);
  }
}

function mountMap(slot) {
  const iframe = document.createElement('iframe');
  iframe.src = maps[slot.dataset.map].embedUrl;
  iframe.title = `${slot.dataset.map} location on Google Maps`;
  iframe.loading = 'lazy';
  iframe.referrerPolicy = 'no-referrer-when-downgrade';
  iframe.setAttribute('allowfullscreen', '');
  slot.prepend(iframe);
}

function updateCountdown() {
  const remaining = Math.max(0, Math.ceil((weddingTimestamp - Date.now()) / 1000));
  if (!Number.isFinite(remaining)) return;
  const values = [
    Math.floor(remaining / 86400),
    Math.floor(remaining / 3600) % 24,
    Math.floor(remaining / 60) % 60,
    remaining % 60,
  ];
  document.querySelectorAll('.countdown strong').forEach((number, index) => {
    number.textContent = String(values[index]).padStart(2, '0');
  });
  return remaining;
}

window.addEventListener('resize', resizeInvitation);
window.visualViewport?.addEventListener('resize', resizeInvitation);
window.addEventListener('load', resizeInvitation, { once: true });
applyPdfCoordinates();
rememberLayout();
resizeInvitation();
document.fonts?.ready.then(resizeInvitation);
document.fonts?.addEventListener?.('loadingdone', resizeInvitation);
configureImages();
configureMaps();
let countdownInterval;
function startCountdown() {
  window.clearInterval(countdownInterval);
  if (updateCountdown() === 0) return;
  countdownInterval = window.setInterval(() => {
    if (updateCountdown() === 0) {
      window.clearInterval(countdownInterval);
      countdownInterval = undefined;
    }
  }, 1000);
}
startCountdown();
window.addEventListener('pagehide', () => window.clearInterval(countdownInterval));
window.addEventListener('pageshow', event => {
  resizeInvitation();
  if (event.persisted) startCountdown();
});
