/**
 * Hero slider with inline poster SVGs.
 * Attempts to fetch each poster SVG; if that fails or is blocked,
 * it builds an identical inline <svg> element with the webp image.
 * The inline SVG is positioned above all backdrop/overlay layers.
 */

const SLIDE_COUNT = 5;
const SLIDE_INTERVAL = 3000; // 3 seconds
const posters = [
  {
    id: 1,
    viewBox: '0 0 1280 1920',
    url: 'https://codeaibc.commandercity.org/uploads/109/13bc4464cb686a149509.webp'
  },
  {
    id: 2,
    viewBox: '0 0 1280 1920',
    url: 'https://codeaibc.commandercity.org/uploads/109/e18f7c7bc4b076dc90d0.webp'
  },
  {
    id: 3,
    viewBox: '0 0 1280 1920',
    url: 'https://codeaibc.commandercity.org/uploads/109/432ead09fb6332b5e8c3.webp'
  },
  {
    id: 4,
    viewBox: '0 0 1280 1808',
    url: 'https://codeaibc.commandercity.org/uploads/109/a304502ec8f4c24cdf18.webp'
  },
  {
    id: 5,
    viewBox: '0 0 1200 1776',
    url: 'https://codeaibc.commandercity.org/uploads/109/79a252442aecf18cdaab.webp'
  }
];

/**
 * Builds an inline <svg> element that mimics the structure
 * of the original poster file. This is used when the fetch
 * of the external .svg fails (or is blocked by CSP).
 */
function buildInlinePoster(poster) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('xmlns', NS);
  svg.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  svg.setAttribute('viewBox', poster.viewBox);
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  svg.setAttribute('width', '100%');
  svg.setAttribute('height', '100%');
  svg.setAttribute('class', 'ps-poster');
  svg.setAttribute('data-poster-src', `assets/poster-${poster.id}.svg`);
  svg.style.cssText =
    'position:relative;z-index:10;opacity:1;width:100%;height:100%;display:block';
  const img = document.createElementNS(NS, 'image');
  img.setAttribute('width', poster.viewBox.split(' ')[2]);
  img.setAttribute('height', poster.viewBox.split(' ')[3]);
  img.setAttribute('href', poster.url);
  img.setAttribute('xlink:href', poster.url);
  img.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  svg.appendChild(img);
  return svg;
}

/**
 * Loads an SVG from a given URL as text, parses it,
 * and returns an inline <svg> element.
 * On error it returns the result of buildInlinePoster.
 */
async function loadPoster(url, poster) {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(text, 'image/svg+xml');
    const svg = doc.documentElement;
    // Ensure it has the required attributes and styling
    svg.setAttribute('class', 'ps-poster');
    svg.setAttribute('data-poster-src', url);
    svg.style.cssText =
      'position:relative;z-index:10;opacity:1;width:100%;height:100%;display:block';
    return svg;
  } catch (e) {
    console.warn(`Failed to load poster ${url}:`, e);
    return buildInlinePoster(poster);
  }
}

/**
 * Mounts a poster into a slide element.
 * The slide is expected to contain an empty <div class="slide-content">.
 */
async function mountPoster(slide, posterIdx) {
  const poster = posters[posterIdx];
  const container = slide.querySelector('.slide-content');
  if (!container) return;
  // Remove any existing poster (placeholder or previous)
  container.innerHTML = '';
  const svg = await loadPoster(`assets/poster-${poster.id}.svg`, poster);
  container.appendChild(svg);
}

/**
 * Slider logic: creates slides, handles navigation, autoplay, swipe.
 */
document.addEventListener('DOMContentLoaded', async () => {
  const slider = document.querySelector('.hero-slider');
  if (!slider) return;

  // Create slides
  for (let i = 0; i < SLIDE_COUNT; i++) {
    const slide = document.createElement('div');
    slide.className = `slide${i === 0 ? ' active' : ''}`;
    slide.dataset.index = i;
    slide.innerHTML = `
      <div class="slide-content"></div>
      <div class="slide-caption">Caption ${i + 1}</div>
    `;
    slider.appendChild(slide);
    await mountPoster(slide, i);
  }

  let currentIndex = 0;
  let timer = setInterval(nextSlide, SLIDE_INTERVAL);

  function nextSlide() {
    const slides = slider.querySelectorAll('.slide');
    slides[currentIndex].classList.remove('active');
    currentIndex = (currentIndex + 1) % SLIDE_COUNT;
    slides[currentIndex].classList.add('active');
  }

  // Arrow navigation
  const arrows = slider.querySelectorAll('.arrow');
  arrows.forEach((arrow, idx) => {
    arrow.addEventListener('click', () => {
      clearInterval(timer);
      if (idx === 0) {
        // Prev
        slides[currentIndex].classList.remove('active');
        currentIndex = (currentIndex - 1 + SLIDE_COUNT) % SLIDE_COUNT;
      } else {
        // Next
        slides[currentIndex].classList.remove('active');
        currentIndex = (currentIndex + 1) % SLIDE_COUNT;
      }
      slides[currentIndex].classList.add('active');
      timer = setInterval(nextSlide, SLIDE_INTERVAL);
    });
  });

  // Swipe handling (mobile)
  let startX = 0;
  slider.addEventListener('touchstart', e => {
    startX = e.touches[0].clientX;
  });
  slider.addEventListener('touchend', e => {
    const deltaX = e.changedTouches[0].clientX - startX;
    if (Math.abs(deltaX) > 50) {
      clearInterval(timer);
      if (deltaX > 0) {
        // Swipe right -> previous
        slides[currentIndex].classList.remove('active');
        currentIndex = (currentIndex - 1 + SLIDE_COUNT) % SLIDE_COUNT;
      } else {
        // Swipe left -> next
        slides[currentIndex].classList.remove('active');
        currentIndex = (currentIndex + 1) % SLIDE_COUNT;
      }
      slides[currentIndex].classList.add('active');
      timer = setInterval(nextSlide, SLIDE_INTERVAL);
    }
  });
});