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
    const values = element.style;
    const x = Number(values.getPropertyValue('--x'));
    const y = Number(values.getPropertyValue('--y'));
    const width = Number(values.getPropertyValue('--w'));
    const height = Number(values.getPropertyValue('--h'));
    const baseline = Number(values.getPropertyValue('--baseline'));
    const size = Number(values.getPropertyValue('--size'));
    element.style.left = `${x}px`;
    element.style.top = `${(baseline || y) - section.offsetTop - (baseline ? size * 0.82 : 0)}px`;
    if (width) element.style.width = `${width}px`;
    if (height) element.style.height = `${height}px`;
    if (size) element.style.fontSize = `${size}px`;
  }
}

function resizeInvitation() {
  const scale = Math.min(window.innerWidth / 390, 1);
  const viewport = document.querySelector('.invitation-viewport');
  const invitation = document.querySelector('.invitation');
  const hero = document.querySelector('.hero');
  const heroGroup = document.querySelector('.hero-group');
  const mobile = window.matchMedia('(max-width: 767px), (max-height: 500px) and (pointer: coarse)').matches;
  const visibleHeight = window.visualViewport?.height ?? window.innerHeight;
  const heroHeight = mobile ? visibleHeight / scale - 60 : 620;
  const shift = heroHeight - 620;
  hero.style.height = `${heroHeight}px`;
  const groupScale = mobile ? Math.min(1, Math.max(heroHeight, 0) / 405) : 1;
  heroGroup.style.top = `${mobile ? heroHeight / 2 - 308.5 * groupScale : 0}px`;
  heroGroup.style.left = `${mobile ? (390 - 390 * groupScale) / 2 : 0}px`;
  heroGroup.style.transform = groupScale < 1 ? `scale(${groupScale})` : 'none';
  heroGroup.style.transformOrigin = 'top left';
  const sectionTops = [620, 680, 1625, 2625, 3480];
  invitation.querySelectorAll('.section:not(.hero)').forEach((section, index) => {
    section.style.top = `${sectionTops[index] + shift}px`;
  });
  invitation.style.height = `${3640 + shift}px`;
  viewport.style.setProperty('--scale', scale);
  viewport.style.setProperty('--scaled-height', `${(3640 + shift) * scale}px`);
}

function configureImages() {
  for (const slot of document.querySelectorAll('[data-image]')) {
    const src = images[slot.dataset.image];
    if (!src) continue;
    const image = document.createElement('img');
    image.src = src;
    image.alt = '';
    slot.replaceChildren(image);
  }
}

function configureMaps() {
  for (const slot of document.querySelectorAll('[data-map]')) {
    const map = maps[slot.dataset.map];
    if (!map?.embedUrl || !map?.linkUrl) continue;
    const iframe = document.createElement('iframe');
    iframe.src = map.embedUrl;
    iframe.title = `${slot.dataset.map} location on Google Maps`;
    iframe.loading = 'lazy';
    iframe.referrerPolicy = 'no-referrer-when-downgrade';
    iframe.setAttribute('allowfullscreen', '');
    const link = document.createElement('a');
    link.href = map.linkUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label', `Open ${slot.dataset.map} location in Google Maps`);
    slot.replaceChildren(iframe, link);
  }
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
applyPdfCoordinates();
resizeInvitation();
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
  if (event.persisted) startCountdown();
});
