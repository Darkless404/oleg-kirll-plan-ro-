const API = 'https://meme-api.com/gimme';
const KEY = 'memerate:v1';
const grid = document.getElementById('memes');
const status = document.getElementById('status');
const heading = document.getElementById('heading');
const refresh = document.getElementById('refresh');
const buttons = Object.fromEntries(['all', 'saved', 'random'].map(name => [name, document.getElementById(name)]));

function readStore() {
  try {
    const value = JSON.parse(localStorage.getItem(KEY));
    if (value && typeof value === 'object') return value;
  } catch { /* Start with an empty collection when browser storage is unavailable. */ }
  return { saved: {}, ratings: {} };
}
const store = readStore();
store.saved ??= {};
store.ratings ??= {};
let allMemes = [];
let randomMeme = null;
let view = 'all';
let requestId = 0;

function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(store)); }
  catch { status.textContent = 'Не вдалося зберегти зміни в цьому браузері.'; }
}

function normalize(item) {
  if (!item || item.nsfw || item.spoiler || typeof item.url !== 'string' ||
      typeof item.postLink !== 'string' || !/^https:\/\//.test(item.url) ||
      !/^https:\/\/redd\.it\//.test(item.postLink)) return null;
  return { id: item.postLink, url: item.url, title: String(item.title || 'Мем'), postLink: item.postLink };
}

async function fetchMemes(count) {
  const response = await fetch(count === 1 ? API : `${API}/${count}`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = await response.json();
  const items = count === 1 ? [data] : data.memes;
  if (!Array.isArray(items)) throw new Error('Некоректна відповідь API');
  const seen = new Set();
  return items.map(normalize).filter(item => {
    if (!item || seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

function setView(next) {
  view = next;
  requestId++;
  for (const [name, button] of Object.entries(buttons)) {
    const active = name === next;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  }
  heading.textContent = { all: 'Усі меми', saved: 'Збережене', random: 'Рандом мем' }[next];
  refresh.hidden = next === 'saved';
  status.textContent = '';
  render();
}

function render() {
  const items = view === 'all' ? allMemes : view === 'saved' ? Object.values(store.saved) : randomMeme ? [randomMeme] : [];
  grid.replaceChildren(...items.map(createCard));
  if (view === 'saved' && !items.length) status.textContent = 'Ще немає збережених мемів.';
}

function createCard(meme) {
  const card = document.createElement('article');
  card.className = 'card';
  const wrap = document.createElement('div');
  wrap.className = 'image-wrap';
  const image = document.createElement('img');
  image.src = meme.url;
  image.alt = meme.title;
  image.loading = 'lazy';
  image.onerror = () => { image.alt = 'Зображення недоступне'; };
  wrap.append(image);

  const heart = document.createElement('button');
  heart.type = 'button';
  heart.className = 'heart';
  const updateHeart = () => {
    const saved = Boolean(store.saved[meme.id]);
    heart.setAttribute('aria-pressed', String(saved));
    heart.setAttribute('aria-label', saved ? 'Прибрати зі збереженого' : 'Зберегти мем');
    heart.textContent = saved ? '♥' : '♡';
  };
  heart.addEventListener('click', () => {
    if (store.saved[meme.id]) delete store.saved[meme.id];
    else store.saved[meme.id] = meme;
    persist();
    if (view === 'saved') render(); else updateHeart();
  });
  updateHeart();
  wrap.append(heart);

  const body = document.createElement('div');
  body.className = 'card-body';
  const title = document.createElement('h3');
  title.className = 'card-title';
  title.textContent = meme.title;
  const source = document.createElement('a');
  source.className = 'source';
  source.href = meme.postLink;
  source.target = '_blank';
  source.rel = 'noopener noreferrer';
  source.textContent = 'Джерело';
  body.append(title, source);

  const stars = document.createElement('div');
  stars.className = 'stars';
  stars.setAttribute('role', 'group');
  stars.setAttribute('aria-label', `Оцінка мему: ${meme.title}`);
  const updateStars = () => {
    for (const star of stars.children) {
      const value = Number(star.dataset.value);
      const rating = Number(store.ratings[meme.id] || 0);
      star.classList.toggle('selected', value <= rating);
      star.setAttribute('aria-pressed', String(value === rating));
    }
  };
  for (let value = 5; value >= 1; value--) {
    const star = document.createElement('button');
    star.type = 'button';
    star.className = 'star';
    star.dataset.value = String(value);
    star.textContent = '★';
    star.setAttribute('aria-label', `${value} з 5`);
    star.addEventListener('click', () => {
      store.ratings[meme.id] = value;
      persist();
      updateStars();
    });
    stars.append(star);
  }
  updateStars();
  body.append(stars);
  card.append(wrap, body);
  return card;
}

async function loadAll(force = false) {
  if (!force && allMemes.length) return;
  const id = ++requestId;
  status.textContent = 'Завантаження мемів…';
  refresh.disabled = true;
  try {
    const memes = await fetchMemes(20);
    if (id !== requestId) return;
    if (!memes.length) throw new Error('Немає доступних мемів');
    allMemes = memes;
    status.textContent = '';
    render();
  } catch {
    if (id === requestId) status.textContent = 'Не вдалося завантажити меми. Натисніть «Оновити», щоб спробувати ще раз.';
  } finally { refresh.disabled = false; }
}

async function loadRandom() {
  const id = ++requestId;
  status.textContent = 'Шукаємо випадковий мем…';
  refresh.disabled = true;
  try {
    let meme = null;
    for (let attempt = 0; attempt < 2 && !meme; attempt++) {
      const [candidate] = await fetchMemes(1);
      if (candidate && candidate.id !== randomMeme?.id) meme = candidate;
    }
    if (id !== requestId) return;
    if (!meme) throw new Error('Немає доступного мему');
    randomMeme = meme;
    status.textContent = '';
    render();
  } catch {
    if (id === requestId) status.textContent = 'Не вдалося завантажити мем. Натисніть «Оновити», щоб спробувати ще раз.';
  } finally { refresh.disabled = false; }
}

buttons.all.addEventListener('click', () => { setView('all'); loadAll(); });
buttons.saved.addEventListener('click', () => setView('saved'));
buttons.random.addEventListener('click', () => { setView('random'); loadRandom(); });
refresh.addEventListener('click', () => view === 'random' ? loadRandom() : loadAll(true));
setView('all');
loadAll();
