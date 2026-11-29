const API = 'https://justmeme.wtf/api/v1';
const PAGE_SIZE = 32;
const fallback = [
  {id:'demo-1',title:'Коли дедлайн завтра',description:'Той самий погляд на список справ',year:2026,category:'Життя',rating:5,art:'УСЕ ПІД КОНТРОЛЕМ'},
  {id:'demo-2',title:'Понеділок знову тут',description:'Настрій на початку тижня',year:2026,category:'Настрій',rating:5,art:'ЩЕ 5 ХВИЛИН'},
  {id:'demo-3',title:'Геній в останню хвилину',description:'Ідея прийшла вчасно',year:2025,category:'Навчання',rating:4,art:'О, ТАК!'},
  {id:'demo-4',title:'Плани на вихідні',description:'Очікування і реальність',year:2025,category:'Життя',rating:5,art:'ПЛАН Б: ВІДПОЧИТИ'},
  {id:'demo-5',title:'Коли працює Wi-Fi',description:'Маленька перемога дня',year:2024,category:'Технології',rating:4,art:'НАРЕШТІ!'},
  {id:'demo-6',title:'Друзі в чаті',description:'Реакція без слів',year:2024,category:'Друзі',rating:5,art:'ЦЕ МИ'},
  {id:'demo-7',title:'Ранкова мотивація',description:'Початок великого дня',year:2023,category:'Настрій',rating:4,art:'ПОЇХАЛИ'},
  {id:'demo-8',title:'Класика інтернету',description:'Завжди актуально',year:2022,category:'Класика',rating:5,art:'ЛЕГЕНДА'},
  {id:'demo-9',title:'Після контрольної',description:'Коли можна нарешті видихнути',year:2026,category:'Навчання',rating:5,art:'Я ВІЛЬНИЙ'},
  {id:'demo-10',title:'Повідомлення о другій ночі',description:'Друг знову надсилає меми',year:2026,category:'Друзі',rating:4,art:'ТИ НЕ СПИШ?'},
  {id:'demo-11',title:'Плани проти погоди',description:'Дощ знає про твої вихідні',year:2025,category:'Життя',rating:5,art:'НУ ЗВІСНО'},
  {id:'demo-12',title:'Коли код запрацював',description:'Після сотні спроб',year:2025,category:'Технології',rating:5,art:'ЦЕ ПРАЦЮЄ!'},
  {id:'demo-13',title:'Знайшов зарядку',description:'Коли залишився 1%',year:2024,category:'Технології',rating:4,art:'ВРЯТОВАНО'},
  {id:'demo-14',title:'Я після канікул',description:'Повернення до розкладу',year:2024,category:'Навчання',rating:5,art:'ЯКИЙ СЬОГОДНІ ДЕНЬ?'},
  {id:'demo-15',title:'Останній шматок піци',description:'Тихе змагання друзів',year:2023,category:'Друзі',rating:4,art:'ЦЕ МОЄ'},
  {id:'demo-16',title:'Коли всі онлайн',description:'Ідеальний час для розмови',year:2022,category:'Друзі',rating:5,art:'УСІ ТУТ'}
];
const $ = id => document.getElementById(id);
const q = selector => document.querySelector(selector);
const grid = $('memeGrid');
const fallbackCategories = [...new Set(fallback.map(item => item.category))].map(name => ({slug:name,name}));
const state = {items:fallback,filter:'all',query:'',newest:true,active:null,remote:false,page:0,hasMore:false,loading:false,trending:null,categories:[],datasetCategory:null,requestId:0};
let favorites;
let favoriteItems;
try { favorites = new Set(JSON.parse(localStorage.getItem('memerate-favorites') || '[]')); } catch { favorites = new Set(); }
try { favoriteItems = new Map(JSON.parse(localStorage.getItem('memerate-favorite-items') || '[]')); } catch { favoriteItems = new Map(); }

function escapeHtml(value){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function normalize(raw,index){
  if(!raw || typeof raw !== 'object') return null;
  const image=['image','image_url','imageUrl','url','thumbnail','thumbnail_url','preview','src'].map(key=>raw[key]).find(value=>typeof value==='string'&&/^https?:\/\//.test(value));
  const title=String(raw.name||raw.title||raw.caption||raw.text||`Мем ${index+1}`).slice(0,90);
  const categories=Array.isArray(raw.categories)?raw.categories.map(value=>String(value?.slug||value?.name||value)):[];
  const category=String(raw.category?.name||raw.category||categories[0]||'Мем');
  const year=Number(raw.year||(raw.created_at&&String(raw.created_at).slice(0,4))||0)||null;
  const rating=raw.rating==null&&raw.score==null?null:Math.max(1,Math.min(5,Number(raw.rating??raw.score)));
  return {id:String(raw.id||raw.slug||`remote-${index}`),title,description:String(raw.description||'Шаблон із колекції JustMeme').slice(0,130),year,category,categorySlugs:categories.length?categories:[category],rating,image,art:title.toUpperCase()};
}
function findArray(data){if(Array.isArray(data))return data;for(const key of ['templates','trending','data','memes','items','results']){if(Array.isArray(data?.[key]))return data[key];if(Array.isArray(data?.[key]?.items))return data[key].items;}return [];}
function labelForCategory(category){const translations={reaction:'Реакції',comparison:'Порівняння',animal:'Тварини',animals:'Тварини',gaming:'Ігри',classic:'Класика',sports:'Спорт',movie:'Кіно',movies:'Кіно',school:'Навчання',technology:'Технології'};return translations[category.slug]||category.name||category.slug;}
function renderCategories(){
  const categories=state.categories;
  $('categoryNav').innerHTML=categories.map(category=>`<button class="nav-item" data-filter="category:${escapeHtml(category.slug)}">${escapeHtml(labelForCategory(category))}</button>`).join('');
  $('categoryChips').innerHTML=categories.slice(0,10).map(category=>`<button class="chip" data-chip="category:${escapeHtml(category.slug)}">${escapeHtml(labelForCategory(category))}</button>`).join('');
  updateActive();
}
async function loadCategories(){
  try{
    const response=await fetch(`${API}/categories`,{signal:AbortSignal.timeout(7000)});
    if(!response.ok)throw new Error(String(response.status));
    const data=await response.json();
    const categories=Array.isArray(data.categories)?data.categories:[];
    if(!categories.length)throw new Error('Немає категорій');
    state.categories=state.remote||state.loading?categories.map(item=>({slug:String(item.slug||item.name),name:String(item.name||item.slug)})):fallbackCategories;
  }catch{state.categories=fallbackCategories;}
  renderCategories();
}
function saveFavorites(){try{localStorage.setItem('memerate-favorites',JSON.stringify([...favorites]));localStorage.setItem('memerate-favorite-items',JSON.stringify([...favoriteItems]));}catch{}}
function activeCategory(){return state.filter.startsWith('category:')?state.filter.slice(9):null;}
function filtered(){
  let list;
  if(state.filter==='favorites')list=[...favoriteItems.values(),...state.items.filter(item=>favorites.has(item.id)&&!favoriteItems.has(item.id))];
  else if(state.filter==='popular')list=state.trending?[...state.trending]:state.remote?[...state.items]:state.items.filter(item=>(item.rating||0)>=4.5);
  else if(activeCategory())list=state.remote&&state.datasetCategory===activeCategory()?[...state.items]:fallback.filter(item=>(item.categorySlugs||[item.category]).includes(activeCategory()));
  else list=[...state.items];
  if(state.query){const search=state.query.toLocaleLowerCase('uk');list=list.filter(item=>`${item.title} ${item.description} ${item.category}`.toLocaleLowerCase('uk').includes(search));}
  if(!state.newest)list.reverse();
  return list;
}
function artMarkup(item,index){return item.image?`<img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" loading="lazy" referrerpolicy="no-referrer">`:`<div class="demo-art tone-${Math.max(0,index)%6}">${escapeHtml(item.art||item.title)}</div>`;}
function updateActive(){document.querySelectorAll('[data-filter]').forEach(element=>element.classList.toggle('active',element.dataset.filter===state.filter));document.querySelectorAll('[data-chip]').forEach(element=>element.classList.toggle('selected',element.dataset.chip===state.filter));}
function updateMore(){const browse=state.filter==='all'||activeCategory();$('moreRow').hidden=!(state.remote&&state.hasMore&&browse&&state.datasetCategory===activeCategory()&&!state.query);$('loadMoreButton').disabled=state.loading;$('loadMoreButton').textContent=state.loading?'Завантаження…':'Показати ще меми ↓';}
function render(){
  const items=filtered();
  $('resultCount').textContent=items.length;
  $('emptyState').hidden=items.length>0||state.loading;
  grid.innerHTML=items.map((item,index)=>`<article class="meme-card"><div class="card-media ${item.image?'has-image':''}">${artMarkup(item,index)}<span class="media-tag">${escapeHtml(item.category)}</span><button class="favorite-button ${favorites.has(item.id)?'saved':''}" data-favorite="${escapeHtml(item.id)}" aria-label="${favorites.has(item.id)?'Видалити з улюблених':'Додати до улюблених'}">${favorites.has(item.id)?'♥':'♡'}</button></div><div class="card-body"><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.year||'Шаблон')} · ${escapeHtml(item.description)}</p><div class="card-foot"><span class="rating" aria-label="${item.rating?'Рейтинг '+item.rating+' із 5':'Шаблон мема'}">${item.rating?'★'.repeat(Math.round(item.rating)):'✦ MemeRate'}</span><button class="open-button" data-open="${escapeHtml(item.id)}">Переглянути ↗</button></div></div></article>`).join('');
  updateActive();updateMore();
}
async function loadPage(page,category=activeCategory()){
  if(page>1&&state.loading)return;
  const requestId=++state.requestId;
  state.loading=true;
  if(page===1){state.hasMore=false;state.items=[];state.datasetCategory=category;}
  $('status').textContent='Завантаження мемів…';render();
  try{
    const params=new URLSearchParams({page:String(page),limit:String(PAGE_SIZE)});
    if(category)params.set('category',category);
    const response=await fetch(`${API}/templates?${params}`,{signal:AbortSignal.timeout(7000)});
    if(!response.ok)throw new Error(String(response.status));
    const data=await response.json();
    if(requestId!==state.requestId)return;
    const list=findArray(data).map((item,index)=>normalize(item,(page-1)*PAGE_SIZE+index)).filter(Boolean);
    const seen=new Set(state.items.map(item=>item.id));
    state.items=page===1?list:[...state.items,...list.filter(item=>!seen.has(item.id))];
    state.page=page;state.remote=true;state.datasetCategory=category;
    state.hasMore=data.total!=null?page*PAGE_SIZE<Number(data.total):list.length===PAGE_SIZE;
    $('status').textContent=`Показано ${state.items.length}${data.total!=null?` із ${data.total}`:''} шаблонів JustMeme`;
  }catch{
    if(requestId!==state.requestId)return;
    if(page===1){state.items=fallback;state.remote=false;state.hasMore=false;state.datasetCategory=null;state.categories=fallbackCategories;renderCategories();}
    $('status').textContent=page===1?'Демонстраційна колекція · API зараз недоступний':'Не вдалося завантажити наступні меми. Спробуй ще раз.';
  }finally{if(requestId===state.requestId){state.loading=false;render();}}
}
async function loadTrending(){
  if(state.trending)return;
  try{const response=await fetch(`${API}/trending`,{signal:AbortSignal.timeout(7000)});if(!response.ok)throw new Error(String(response.status));state.trending=findArray(await response.json()).map(normalize).filter(Boolean);if(state.filter==='popular')render();}catch{$('status').textContent='Популярні меми зараз недоступні. Показано поточну колекцію.';}
}
function setFilter(value){
  const previousCategory=activeCategory();
  state.filter=value;state.query='';$('searchInput').value='';
  const category=activeCategory();
  if(state.remote&&((category&&category!==state.datasetCategory)||(value==='all'&&state.datasetCategory!==null)))loadPage(1,category);
  else render();
  if(value==='popular'&&state.remote)loadTrending();
  if(innerWidth<851&&q('.sidebar').classList.contains('open'))$('menuButton').click();
}
function findItem(id){return [state.active,...state.items,...fallback,...(state.trending||[]),...favoriteItems.values()].find(item=>item?.id===id);}
function toggleFavorite(id){const item=findItem(id);if(!item)return;if(favorites.has(id)){favorites.delete(id);favoriteItems.delete(id);}else{favorites.add(id);favoriteItems.set(id,item);}saveFavorites();render();if(state.active?.id===id)updateDialogFavorite();}
function updateDialogFavorite(){$('dialogFavorite').textContent=favorites.has(state.active.id)?'♥ Збережено':'♡ Зберегти';}
function openMeme(item){state.active=item;$('dialogTitle').textContent=item.title;$('dialogDescription').textContent=`${item.year||'Шаблон'} · ${item.category} · ${item.description}`;$('dialogVisual').innerHTML=artMarkup(item,state.items.indexOf(item));updateDialogFavorite();$('memeDialog').showModal();}

document.addEventListener('click',event=>{
  const filter=event.target.closest('[data-filter]');if(filter)setFilter(filter.dataset.filter);
  const chip=event.target.closest('[data-chip]');if(chip)setFilter(chip.dataset.chip);
  const favorite=event.target.closest('[data-favorite]');if(favorite)toggleFavorite(favorite.dataset.favorite);
  const open=event.target.closest('[data-open]');if(open){const item=findItem(open.dataset.open);if(item)openMeme(item);}
});
$('searchInput').addEventListener('input',event=>{state.query=event.target.value.trim();render();});
$('sortButton').textContent='За порядком ⌄';
$('sortButton').addEventListener('click',()=>{state.newest=!state.newest;$('sortButton').textContent=state.newest?'За порядком ⌄':'Зворотний порядок ⌃';render();});
$('resetButton').addEventListener('click',()=>setFilter('all'));
$('menuButton').addEventListener('click',()=>{const open=q('.sidebar').classList.toggle('open');$('menuButton').setAttribute('aria-expanded',String(open));});
$('closeDialog').addEventListener('click',()=>$('memeDialog').close());
$('memeDialog').addEventListener('click',event=>{if(event.target===$('memeDialog'))$('memeDialog').close();});
$('dialogFavorite').addEventListener('click',()=>state.active&&toggleFavorite(state.active.id));
$('dialogShare').addEventListener('click',async()=>{if(!state.active)return;const shareUrl=location.href.split('#')[0]+'#meme='+encodeURIComponent(state.active.id);try{if(navigator.share)await navigator.share({title:state.active.title,url:shareUrl});else{await navigator.clipboard.writeText(shareUrl);$('dialogShare').textContent='Посилання скопійовано ✓';setTimeout(()=>$('dialogShare').textContent='Поділитися ↗',2200);}}catch{}});
$('randomButton').addEventListener('click',async()=>{try{const response=await fetch(`${API}/random`,{signal:AbortSignal.timeout(5000)});if(response.ok){const data=await response.json();const item=normalize(data.data||data.template||data,0);if(item){openMeme(item);return;}}}catch{}openMeme(state.items[Math.floor(Math.random()*state.items.length)]||fallback[0]);});
q('.avatar').addEventListener('click',()=>setFilter('all'));
$('loadMoreButton').addEventListener('click',()=>loadPage(state.page+1));
render();loadCategories();loadPage(1,null);
