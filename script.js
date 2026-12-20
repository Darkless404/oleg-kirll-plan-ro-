:root{
  --navy:#00122b;        /* фон сторінки */
  --card:#c8daf5;        /* тіло картки */
  --card-edge:#2aa8ff;   /* блакитне світіння картки */
  --bar:#3d3a7c;         /* фіолетова смуга зірок */
  --btn-dark:rgba(88,78,165,.88);   /* кнопка у спокої */
  --btn-dark-text:#a79cff;
  --btn-light:rgba(111,196,226,.95);/* кнопка при наведенні */
  --btn-light-text:#5a4fd6;
  --heart:#5560e0;
  --heart-saved:#23233f;
  --star-off:#4ab4e6;
  --star-on:#c9bcff;
  --side:210px;
}
*{box-sizing:border-box;margin:0}
body{
  font-family:system-ui,sans-serif;color:#dfe9ff;
  background:var(--navy);min-height:100vh;
}
input.hid{position:absolute;opacity:0;pointer-events:none}
.bg{position:fixed;inset:0;width:100%;height:100%;z-index:-1}

/* ---------- Ліва смуга ---------- */
aside{
  position:fixed;top:0;bottom:0;left:0;width:var(--side);
  padding:24px 16px;display:flex;flex-direction:column;gap:14px;
  align-items:stretch;
}
.strip{position:absolute;inset:0;width:100%;height:100%;z-index:0}
aside::after{               /* світіння на краю смуги */
  content:"";position:absolute;top:0;bottom:0;right:-28px;width:28px;
  background:linear-gradient(90deg,#0b6f8c,rgba(0,18,43,0));
  pointer-events:none;
}
aside h1,aside .cat{position:relative;z-index:1}
aside h1{text-align:center;font-size:22px;margin-bottom:10px;color:#eaf2ff;
         text-shadow:0 0 12px rgba(0,18,43,.6)}

/* ---------- Кнопки: темні, світлі лише при наведенні ---------- */
.cat,#more{
  display:block;padding:12px 14px;cursor:pointer;text-align:center;
  font:600 13px/1.2 system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;
  color:var(--btn-dark-text);background:var(--btn-dark);
  border:1px solid rgba(160,180,255,.35);
  transition:background .2s,color .2s,box-shadow .2s,border-color .2s;
}
input.hid:checked + .cat{          /* активний розділ: темний, але з контуром */
  border-color:var(--card-edge);box-shadow:0 0 10px rgba(42,168,255,.55);
}
.cat:hover,#more:hover,
input.hid:focus-visible + .cat{    /* світла кнопка — тільки при наведенні */
  background:var(--btn-light);color:var(--btn-light-text);
}

/* ---------- Сітка ---------- */
main{
  margin-left:calc(var(--side) + 28px);padding:40px 50px;
  display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));
  gap:28px 24px;align-content:start;
}

/* ---------- Картка ---------- */
.card{
  position:relative;aspect-ratio:5/7;overflow:hidden;
  background:var(--card);
  box-shadow:0 0 0 2px var(--card-edge),0 0 14px rgba(42,168,255,.45);
  display:flex;flex-direction:column;
}
.card .img{flex:1;display:grid;place-items:center;font-size:42px;overflow:hidden}
.card .img img{width:100%;height:100%;object-fit:cover;display:block}
.card .title{
  position:absolute;left:0;right:0;bottom:36px;padding:3px 8px;
  font-size:11px;color:#1d2b55;background:rgba(200,218,245,.8);
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
}

/* ---------- Серце ---------- */
.heart{position:absolute;top:6px;right:8px;z-index:2;cursor:pointer;
       font-size:22px;line-height:1;color:var(--heart);transition:color .2s}
.heart::before{content:"♥"}
.heart:hover{color:#7b85ff}
input.save:checked ~ .heart{color:var(--heart-saved)}
input.save:focus-visible ~ .heart{outline:2px solid var(--card-edge)}

/* ---------- Зірки ---------- */
.stars{display:flex;flex-direction:row-reverse;justify-content:center;
       padding:6px 4px;background:var(--bar)}
.stars input{position:absolute;opacity:0}
.stars label{font-size:20px;line-height:1;cursor:pointer;padding:0 1px}
.stars label::before{content:"☆";color:var(--star-off);transition:color .15s}
.stars input:checked ~ label::before,
.stars label:hover::before,
.stars label:hover ~ label::before{content:"★";color:var(--star-on)}
.stars input:focus-visible + label{outline:2px solid var(--card-edge)}

/* ---------- Службові блоки ---------- */
.msg{grid-column:1/-1;text-align:center;opacity:.75;padding:40px 0}
#more{grid-column:1/-1;justify-self:center;padding:12px 28px}

@media (max-width:700px){
  aside{position:relative;width:100%;flex-direction:row;flex-wrap:wrap;align-items:center}
  aside h1{width:100%}
  aside::after{display:none}
  .cat{flex:1}
  main{margin-left:0;padding:24px 16px}
}

