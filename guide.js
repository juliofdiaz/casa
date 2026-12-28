const library = document.getElementById('library');
document.getElementById('browse').onclick = () => library.showModal();
document.getElementById('print').onclick = () => window.print();
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
}

const notice = document.getElementById('notice');
let timer;
function notify(message) {
  clearTimeout(timer);
  notice.textContent = message;
  timer = setTimeout(() => { notice.textContent = ''; }, 2600);
}

const shareDialog = document.getElementById('permalink');
const urlInput = document.getElementById('url');
urlInput.value = document.querySelector('link[rel=canonical]').href;
urlInput.onclick = () => urlInput.select();
document.getElementById('share').onclick = async () => {
  if (navigator.share) {
    try {
      await navigator.share({title: document.title, url: urlInput.value});
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  shareDialog.showModal();
  urlInput.select();
};

document.getElementById('copy-link').onclick = async event => {
  const button = event.currentTarget;
  try {
    await navigator.clipboard.writeText(urlInput.value);
    shareDialog.close();
    notify('Link copied');
  } catch {
    urlInput.select();
    button.textContent = 'Copy selected text';
  }
};

document.getElementById('copy-ufi')?.addEventListener('click', async () => {
  const code = document.getElementById('ufi');
  try {
    await navigator.clipboard.writeText(code.textContent);
    notify('UFI copied');
  } catch {
    window.getSelection().selectAllChildren(code);
    notify('Copy the selected UFI');
  }
});

// One product heading, from the full illustration to the pinned reading view.
// Measure both ends when layout changes, never in the scroll handler.
const identity = document.querySelector('.identity');
const line = identity.querySelector('.product-line');
const mast = document.querySelector('.mast');
// Only pin the artwork when the scroll behaviour is active.
if (mast.querySelector('.house-mark')) mast.setAttribute('data-pin', '');
const expandLink = line.querySelector('.expand-product');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
let start, expanded, compact, lastCut, lastFold, frame;

for (const link of document.querySelectorAll('a[href="#top"]')) {
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.scrollTo({top:0, behavior:reduced.matches ? 'instant' : 'smooth'});
    mast.querySelector('.brand').focus({preventScroll:true});
  });
}

function paintRibbon() {
  frame = 0;
  const scroll = Math.max(0, window.scrollY);
  // A pinned mark needs space before the product reaches the top edge.
  // Use the same frame in both directions, including a restored scroll position.
  if (mast.hasAttribute('data-pin')) {
    const t = Math.min(1, scroll / Math.max(start, 1));
    const fold = reduced.matches ? Number(t >= .5) : t * t * (3 - 2 * t);
    if (fold !== lastFold) {
      lastFold = fold;
      mast.style.setProperty('--fold', fold);
      identity.style.setProperty('--fold', fold);
    }
  }
  const range = Math.max(0, expanded - compact);
  const cut = Math.min(range, Math.max(0, scroll - start));
  if (cut === lastCut) return;
  lastCut = cut;
  if (cut <= 0) {
    identity.removeAttribute('data-ribbon');
    return;
  }
  const fraction = cut / range;
  const open = reduced.matches ? 0 : 1 - fraction;
  const state = cut === range || (reduced.matches && mast.hasAttribute('data-pin')) ? 'compact' : 'moving';
  if (identity.dataset.ribbon !== state) identity.dataset.ribbon = state;
  if (expandLink.inert !== (state === 'moving')) expandLink.inert = state === 'moving';
  identity.style.setProperty('--open', open);
  identity.style.setProperty('--visible', (expanded - cut) + 'px');
}

// Measure each part relative to the product heading. A pinned logo narrows
// the space available for text, so even the number of lines can change.
function ribbonBoxes() {
  const origin = line.getBoundingClientRect();
  return [...line.querySelectorAll('.drawing, .kind, h1, .summary')].map(el => {
    const rect = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    const leading = parseFloat(style.lineHeight);
    return {el, x:rect.x - origin.x, y:rect.y - origin.y, width:rect.width,
      size:parseFloat(style.fontSize), leading, rows:Math.round(rect.height / leading)};
  });
}

function setRibbonMotion(from, to) {
  for (const [i, first] of from.entries()) {
    const last = to[i];
    const el = first.el;
    const scale = el.matches('.drawing') ? last.width / first.width
      : el.matches('.kind') ? 0 : last.size / first.size;
    el.style.setProperty('--start-x', first.x+'px');
    el.style.setProperty('--start-y', first.y+'px');
    el.style.setProperty('--end-x', last.x+'px');
    el.style.setProperty('--end-y', last.y+'px');
    el.style.setProperty('--start-width', first.width+'px');
    el.style.setProperty('--end-scale', scale);
    if (el.matches('h1, .summary') && first.rows !== last.rows) {
      el.dataset.reflow = el.textContent;
      el.style.setProperty('--end-width', (last.width / scale + 1)+'px');
    } else {
      delete el.dataset.reflow;
    }
    if (el.matches('h1')) {
      const rows = first.rows - last.rows;
      line.style.setProperty('--extra-start', (rows * first.leading / 2)+'px');
      line.style.setProperty('--extra-end', (rows * last.leading / 2)+'px');
    }
  }
}

function measureRibbon() {
  identity.removeAttribute('data-ribbon');
  identity.style.removeProperty('--visible');
  start = mast.getBoundingClientRect().bottom + window.scrollY;
  expanded = line.getBoundingClientRect().height;
  identity.style.setProperty('--reserve', expanded + 'px');
  identity.style.setProperty('--details', line.querySelector('.kind').getBoundingClientRect().height + 'px');
  const animate = mast.hasAttribute('data-pin') && !reduced.matches;
  if (animate) identity.style.setProperty('--fold', 1);
  const from = animate && ribbonBoxes();
  identity.style.setProperty('--open', 0);
  identity.dataset.ribbon = 'compact';
  compact = Math.ceil(line.getBoundingClientRect().height);
  if (animate) setRibbonMotion(from, ribbonBoxes());
  if (mast.hasAttribute('data-pin')) mast.style.setProperty('--compact-height', compact+'px');
  document.documentElement.style.setProperty('--pinned', compact + 'px');
  // Give the shortest guides enough scroll to reach the same reading position.
  document.documentElement.style.setProperty('--travel', Math.ceil(start + expanded - compact) + 'px');
  lastCut = null;
  lastFold = null;
  paintRibbon();
}

measureRibbon();
window.addEventListener('scroll', () => {
  if (!frame) frame = requestAnimationFrame(paintRibbon);
}, {passive:true});
const ribbonObserver = new ResizeObserver(measureRibbon);
ribbonObserver.observe(mast);
document.fonts.ready.then(measureRibbon);
document.fonts.addEventListener('loadingdone', measureRibbon);
reduced.addEventListener('change', measureRibbon);
window.addEventListener('pageshow', measureRibbon);
window.addEventListener('afterprint', measureRibbon);
