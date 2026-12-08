(() => {
// Os dados ficam em data/*.csv, lidos a partir do próprio site.
const FALLBACK = __FALLBACK__;
const TERMS = __TERMS__;
const ACCENT = __ACCENT__;
const EXTRA = {
  'See all': { en: 'See all', pt: 'Ver todas as', es: 'Ver las' },
  'selection': { en: ['selection', 'selections'], pt: ['seleção', 'seleções'], es: ['selección', 'selecciones'] },
  'award': { en: ['award', 'awards'], pt: ['prêmio', 'prêmios'], es: ['premio', 'premios'] },
  'mention': { en: ['honorable mention', 'honorable mentions'], pt: ['menção honrosa', 'menções honrosas'], es: ['mención honorífica', 'menciones honoríficas'] },
  'Year:': { en: 'Year: ', pt: 'Ano: ', es: 'Año: ' },
  'Countries:': { en: 'Countries: ', pt: 'Países: ', es: 'Países: ' },
  'Runtime:': { en: 'Runtime: ', pt: 'Duração: ', es: 'Duración: ' },
  'Genre': { en: 'Genre', pt: 'Gênero', es: 'Género' },
  'Light theme': { en: 'Light theme', pt: 'Tema claro', es: 'Tema claro' },
  'Dark theme': { en: 'Dark theme', pt: 'Tema escuro', es: 'Tema oscuro' },
};
const LANG_TAG = { en: 'en', pt: 'pt-BR', es: 'es' };
// forma curta da tag Documentary, usada no catálogo só quando faltam tags visíveis
const DOC_SHORT = { en: 'Doc', pt: 'Doc', es: 'Docu' };
let lang = 'en';
let data = null;
let UI = {};
let TAG = {};

function parseCSV(text) {
  const rows = []; let row = []; let cur = ''; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; }
      else cur += c;
    } else {
      if (c === '"') q = true;
      else if (c === ',') { row.push(cur); cur = ''; }
      else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
      else if (c !== '\r') cur += c;
    }
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows;
}

async function loadSheet(name) {
  // Dados vêm de data/*.csv no próprio repositório (fonte da verdade).
  const r = await fetch(`data/${name}.csv`, { cache: 'no-store' });
  if (!r.ok) throw new Error('data ' + name);
  const rows = parseCSV(await r.text());
  // primeira linha = cabeçalho com as chaves; sem linha de rótulos
  const keys = rows[0].map(k => k.trim().split(' ')[0]);
  return rows.slice(1)
    .filter(rw => rw.some(c => c.trim() !== ''))
    .map(rw => Object.fromEntries(keys.map((k, i) => [k, (rw[i] || '').trim()])));
}

async function loadAll() {
  try {
    const [filmes, festivais, tags, textos] = await Promise.all(['filmes', 'festivais', 'tags', 'textos'].map(loadSheet));
    if (!filmes.length) throw new Error('empty');
    return { filmes, festivais, tags, textos, origem: 'planilha' };
  } catch (e) {
    console.warn('Usando dados de reserva:', e);
    return { ...FALLBACK, origem: 'reserva' };
  }
}

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Título com quebras controladas: artigo ou numeral inicial fica preso à palavra seguinte,
// e as duas últimas palavras ficam juntas, para não sobrar palavra viúva na linha.
function titleHTML(t) {
  const NB = '\u00a0';
  // título com vírgula: quebra depois da vírgula (ex.: "Las Vegas," / "Cuba")
  if (String(t ?? '').includes(',')) return String(t).trim().split(/,\s*/).map(esc).join(',<br>');
  const w = String(t ?? '').trim().split(/\s+/).filter(Boolean);
  if (w.length === 2 && /^(the|an?|el|la|los|las|o|os|um|uma|le|les|il|der|die|das|\d+)$/i.test(w[0])) w.splice(0, 2, w[0] + NB + w[1]);
  else if (w.length >= 3) { const n = w.length; w.splice(n - 2, 2, w[n - 2] + NB + w[n - 1]); }
  return w.map(esc).join(' ');
}
const splitList = s => (s ? String(s).split(',').map(x => x.trim()).filter(Boolean) : []);
const L = (o, f) => o[`${f}_${lang}`] || o[`${f}_en`] || '';
const imgSrc = v => (!v ? '' : /^https?:/.test(v) ? v : 'img/' + v);
function T(k) {
  const e = UI[k];
  if (e && e[lang]) return e[lang];
  if (EXTRA[k] && typeof EXTRA[k][lang] === 'string') return EXTRA[k][lang];
  return k;
}
function plural(key, n) {
  const e = EXTRA[key];
  return n === 1 ? e[lang][0] : e[lang][1];
}
function term(x) {
  if (lang === 'en') return x;
  return splitList(x).map(p => (TERMS[p] ? TERMS[p][lang] : p)).join(', ');
}
function tagName(en) {
  if (lang === 'en') return en;
  const t = TAG[en];
  return t ? (t['nome_' + lang] || en) : en;
}
function indexData() {
  UI = {};
  data.textos.forEach(t => { UI[t.chave] = { en: t.en, pt: t.pt, es: t.es }; });
  TAG = {};
  data.tags.forEach(t => { TAG[t.nome_en] = t; });
}

function prepFilms() {
  return data.filmes
    .filter(f => String(f.visivel).toUpperCase() === 'TRUE')
    .sort((a, b) => Number(a.ordem) - Number(b.ordem));
}

function prepFestivals(filmId) {
  const rows = data.festivais
    .filter(x => x.filme_id === filmId)
    .sort((a, b) => Number(a.ordem) - Number(b.ordem));
  const out = [];
  for (const r of rows) {
    const prem = (r.premio_en || r.premio_pt || r.premio_es)
      ? { en: r.premio_en, pt: r.premio_pt, es: r.premio_es } : null;
    const last = out[out.length - 1];
    if (last && last.festival === r.festival) {
      if (prem) last.premios.push(prem);
      splitList(r.tags).forEach(t => { if (!last.tags.includes(t)) last.tags.push(t); });
      if (r.destaque === 'SIM') last.destaque = true;
    } else {
      out.push({ festival: r.festival, pais: r.pais, destaque: r.destaque === 'SIM', tags: splitList(r.tags), premios: prem ? [prem] : [] });
    }
  }
  return out;
}

function countText(entries) {
  const sel = entries.length;
  let aw = 0, men = 0;
  entries.forEach(e => e.premios.forEach(p => { if ((p.en || '').startsWith('☆')) men++; else aw++; }));
  let s = `${sel} ${plural('selection', sel)}`;
  if (aw) s += ` · ${aw} ${plural('award', aw)}`;
  if (men) s += ` · ${men} ${plural('mention', men)}`;
  return s;
}

const ICON_GLOBE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9S14.500 18.500 12 21c-2.500-2.500-3.800-5.500-3.800-9S9.500 5.500 12 3Z"/></svg>';
const ICON_CLOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>';

function itemHTML(e, extra) {
  const tags = e.tags.map(t => {
    const premiere = TAG[t] && TAG[t].estilo === 'destaque';
    return `<span class="tag${premiere ? ' premiere' : ''}">${esc(tagName(t))}</span>`;
  }).join('');
  const prem = e.premios.map(p => {
    const txt = p[lang] || p.en;
    const cls = (p.en || '').startsWith('☆') ? 'award mention' : 'award';
    return `<p class="${cls}">${esc(txt)}</p>`;
  }).join('');
  return `<li${extra ? ' class="xtra"' : ''}><div class="row"><span class="fname">${esc(e.festival)}</span><span class="country">${esc(term(e.pais))}</span></div>${tags ? `<div class=tags>${tags}</div>` : ''}${prem}</li>`;
}

function panelHTML(entries) {
  if (!entries.length) return '';
  // uma lista só, na ordem de sempre: os destaques ficam na mesma posição, aberta ou fechada.
  // Fechada, as seleções que não são destaque ficam ocultas (classe xtra); aberta, aparecem todas.
  const hl = entries.filter(e => e.destaque);
  const collapsible = hl.length && hl.length < entries.length;
  const more = collapsible
    ? `<details><summary><span class="more">${esc(T('See all'))} ${entries.length} ${plural('selection', entries.length)}</span><span class="less">${esc(T('Show highlights only'))}</span><span class="chev" aria-hidden="true"></span></summary></details>`
    : '';
  return `<div class="panel"><div class="phead"><h3 class="ptitle">${esc(T('Festival Selections & Awards'))}</h3><span class="count">${esc(countText(entries))}</span></div><ol class="preview${collapsible ? ' has-more' : ''}" aria-label="Highlights">${entries.map(e => itemHTML(e, collapsible && !e.destaque)).join('')}</ol>${more}</div>`;
}

function filmHTML(f, entries) {
  const title = L(f, 'titulo');
  const genres = splitList(f.generos).map(g => `<li>${esc(tagName(g))}</li>`).join('');
  const countries = splitList(f.paises).map(p => tagName(p)).join(', ');
  const yr = f.ano ? `<li class="yr"><span class="sr">${esc(T('Year:'))}</span>${esc(f.ano)}</li>` : '';
  const ctry = countries ? `<li class="countries">${ICON_GLOBE}<span class="sr">${esc(T('Countries:'))}</span><span class="list">${splitList(f.paises).map(p => `<span>${esc(tagName(p))}</span>`).join('')}</span></li>` : '';
  const time = f.duracao ? `<li class="time">${ICON_CLOCK}<span class="sr">${esc(T('Runtime:'))}</span>${esc(f.duracao)}</li>` : '';
  // botão do trailer: só aparece quando trailer_url está preenchido em filmes.csv.
  // Com link numérico do Vimeo (vimeo.com/ID), o trailer toca no próprio cartaz; sem ID, abre o link.
  const tm = String(f.trailer_url || '').match(/vimeo\.com\/(?:manage\/)?(?:videos?\/)?(\d+)(?:\/([\da-f]+))?/i);
  const trailer = !f.trailer_url ? '' : tm
    ? `<button type="button" class="trailer-btn" data-trailer="${esc(tm[1])}"${tm[2] ? ` data-h="${esc(tm[2])}"` : ''}><span class="tri" aria-hidden="true"></span>${esc(T('Trailer'))}</button>`
    : `<a class="trailer-btn" href="${esc(f.trailer_url)}" target="_blank" rel="noopener"><span class="tri" aria-hidden="true"></span>${esc(T('Trailer'))}</a>`;
  const watch = f.video_id ? `<details class="watch"><summary><span class="play" aria-hidden="true"></span>${esc(T('Click to Watch'))}<span class="chev" aria-hidden="true"></span></summary><div class="screener"><div class="player"><iframe data-src="https://player.vimeo.com/video/${esc(f.video_id)}?title=0&amp;byline=0&amp;portrait=0&amp;dnt=1" title="${esc(title)} – Vimeo player" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div><a href="${esc(f.video_url)}" target="_blank" rel="noopener">${esc(f.video_url)}</a><span class="pw">${esc(T('Password:'))} <code>${esc(f.video_senha)}</code> <button type="button" data-copy="${esc(f.video_senha)}">${esc(T('Copy'))}</button></span></div></details>` : '';
  const people = [];
  if (f.diretor) people.push(`<div><dt>${esc(T('Director'))}</dt><dd>${splitList(f.diretor).map(n => `<span>${esc(n)}</span>`).join('')}</dd></div>`);
  if (f.roteiro) people.push(`<div><dt>${esc(T('Screenwriter'))}</dt><dd>${splitList(f.roteiro).map(n => `<span>${esc(n)}</span>`).join('')}</dd></div>`);
  const comps = [];
  if (f.produtoras) comps.push(`<div><dt>${esc(T('Production Companies'))}</dt><dd>${splitList(f.produtoras).map(n => `<span>${esc(n)}</span>`).join('')}</dd></div>`);
  if (f.distribuidora) comps.push(`<div><dt>${esc(T('Distribution Company'))}</dt><dd>${splitList(f.distribuidora).map(n => `<span>${esc(n)}</span>`).join('')}</dd></div>`);
  const grid = [];
  if (f.som) grid.push(`<div><dt>${esc(T('Sound'))}</dt><dd>${esc(term(f.som))}</dd></div>`);
  if (f.idioma) grid.push(`<div><dt>${esc(T('Language'))}</dt><dd>${esc(term(f.idioma))}</dd></div>`);
  if (f.legendas) grid.push(`<div><dt>${esc(T('Subtitles'))}</dt><dd>${esc(term(f.legendas))}</dd></div>`);
  if (f.orcamento) grid.push(`<div><dt>${esc(T('Budget'))}</dt><dd>${esc(f.orcamento)}</dd></div>`);
  let wip = '';
  if (f.wip === 'SIM') {
    const st = [];
    if (L(f, 'status')) st.push(`<div><dt>${esc(T('Status'))}</dt><dd>${esc(L(f, 'status'))}</dd></div>`);
    if (L(f, 'etapa')) st.push(`<div><dt>${esc(T('Stage'))}</dt><dd>${esc(L(f, 'etapa'))}</dd></div>`);
    if (L(f, 'previsao')) st.push(`<div><dt>${esc(T('Delivery Date'))}</dt><dd>${esc(L(f, 'previsao'))}</dd></div>`);
    wip = `<p class="wiphead">${esc(T('Work in Progress'))}</p>` + (st.length ? `<dl class="status">${st.join('')}</dl>` : '');
  }
  const kicker = f.wip === 'SIM' ? `<p class="kicker">${esc(T('Work in Progress'))}</p>` : '';
  const school = L(f, 'escola') ? `<p class="school">${esc(L(f, 'escola'))}</p>` : '';
  return `<section class="slide film" id="${esc(f.id)}" style="--accent:${ACCENT[f.id] || '#e43b3e'}" aria-label="${esc(title)}">
 <div class="band" aria-hidden="true"></div>
 <div class="wrap">
  <header class="hero">
   <div class="titles">
    ${kicker}
    <h2 class="short" data-title="${esc(title)}">${titleHTML(title)}</h2>
    <div class="specs"><ul class="genres" aria-label="${esc(T('Genre'))}">${genres}</ul><ul class="info">${yr}${ctry}${time}</ul></div>
    ${trailer}
   </div>
   <figure><div class="poster"><img src="${esc(imgSrc(f.imagem))}" alt=""><div class="stage" hidden></div></div></figure>
  </header>
  <div class="body">
   <div class="story">
    <h3 class="lab">${esc(T('Synopsis'))}</h3>
    <p class="logline">${esc(L(f, 'logline'))}</p>
    <h3 class="lab">${esc(T('About the film'))}</h3>
    <p class="about">${esc(L(f, 'sobre'))}</p>
    ${watch}
   </div>
   <div class="tech">
    <div class="ficha">${school}${people.length ? `<dl class="people">${people.join('')}</dl>` : ''}${comps.length ? `<dl class="comps">${comps.join('')}</dl>` : ''}${grid.length ? `<dl class="grid2">${grid.join('')}</dl>` : ''}${wip}</div>
   </div>
  </div>
  ${panelHTML(entries)}
 </div>
</section>`;
}

function catalogHTML(films) {
  return films.map(f => {
    const badge = f.wip === 'SIM'
      ? `<b class="wip" title="${esc(T('Work in Progress'))}">WIP</b>`
      : (f.ano ? `<b class="year" title="${esc(T('Release year'))}">${esc(f.ano)}</b>` : '');
    const genres = splitList(f.generos).map(g => g === 'Documentary'
      ? `<i data-doc="1" data-full="${esc(tagName(g))}">${esc(tagName(g))}</i>`
      : `<i>${esc(tagName(g))}</i>`).join('');
    return `<li><a href="#${esc(f.id)}" style="--accent:${ACCENT[f.id] || '#e43b3e'}"><img src="${esc(imgSrc(f.imagem))}" alt=""><div class="head"><span><span class="tt" data-short="${esc(f['titulo_curto_' + lang] || '')}">${esc(L(f, 'titulo'))}</span> ${badge}</span><small>${genres}</small></div></a></li>`;
  }).join('');
}

function applyStatic() {
  document.documentElement.lang = LANG_TAG[lang];
  document.querySelectorAll('[data-t]').forEach(el => { el.textContent = T(el.dataset.t); });
  document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  document.getElementById('prev').setAttribute('aria-label', T('Previous'));
  document.getElementById('next').setAttribute('aria-label', T('Next'));
  document.getElementById('jump').setAttribute('aria-label', T('Go to section'));
}

function render(keepId) {
  const films = prepFilms();
  const fest = {};
  films.forEach(f => { fest[f.id] = prepFestivals(f.id); });
  document.getElementById('catalog-grid').innerHTML = catalogHTML(films);
  document.getElementById('film-sections').innerHTML = films.map(f => filmHTML(f, fest[f.id])).join('');
  const jump = document.getElementById('jump');
  const opts = [['cover', T('Cover')], ['films', T('Films')]]
    .concat(films.map(f => [f.id, L(f, 'titulo')]))
    .concat([['contact', T('Contact')]]);
  jump.innerHTML = opts.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('');
  applyStatic();
  if (keepId && document.getElementById(keepId)) jump.value = keepId;
  fitTitles();
  sync();
  if (keepId && document.getElementById(keepId)) document.getElementById(keepId).scrollIntoView({ behavior: 'auto' });
}

const slides = () => [...document.querySelectorAll('.slide')];
let cur = 0;
function sync() {
  const bar = document.querySelector('nav');
  bar.classList.toggle('off', scrollY < 80);
  let i = 0;
  slides().forEach((s, n) => { if (s.getBoundingClientRect().top <= innerHeight * 0.4) i = n; });
  cur = i;
  const sl = slides();
  if (sl[i]) document.getElementById('jump').value = sl[i].id;
}
function go(i) {
  const sl = slides();
  cur = Math.max(0, Math.min(sl.length - 1, i));
  sl[cur].scrollIntoView();
  document.getElementById('jump').value = sl[cur].id;
}
function fitTitles() {
  // regra: título em no máximo 2 linhas, sem palavra viúva.
  // Tenta a versão com as quebras controladas (titleHTML); se ela reduzir muito a fonte, usa o texto puro.
  document.querySelectorAll('.film h2').forEach(h => {
    const raw = h.dataset.title || h.textContent;
    const fit = html => {
      h.innerHTML = html;
      h.style.fontSize = '';
      const cs = getComputedStyle(h);
      let s = parseFloat(cs.fontSize);
      // a altura da linha muda com a fonte: mede a linha atual a cada passo
      const lines = () => Math.round(h.getBoundingClientRect().height / (parseFloat(getComputedStyle(h).lineHeight) || parseFloat(getComputedStyle(h).fontSize) * 0.95));
      while ((h.scrollWidth > h.clientWidth || lines() > 2) && s > 28) { s -= 1; h.style.fontSize = s + 'px'; }
      return s;
    };
    // artigo ou numeral + palavra (2 palavras) e títulos com vírgula ficam sempre como estão
    if (/,/.test(raw) || /^(the|an?|el|la|los|las|o|os|um|uma|le|les|il|der|die|das|\d+)\s+\S+$/i.test(raw.trim())) { fit(titleHTML(raw)); return; }
    const sJoined = fit(titleHTML(raw));
    const sPlain = fit(esc(raw));
    if (sJoined >= sPlain * 0.85) fit(titleHTML(raw));
  });
  // linha da escola: sempre em caixa alta e numa linha só; reduz a fonte se preciso
  document.querySelectorAll('.film .school').forEach(p => {
    p.style.fontSize = '';
    let s = parseFloat(getComputedStyle(p).fontSize);
    while (p.scrollWidth > p.clientWidth && s > 7) { s -= 0.5; p.style.fontSize = s + 'px'; }
  });
  fitTags();
}

function fitCatalogTitles() {
  // regra: o título inteiro aparece quando cabe no card (com pelo menos um gênero ao lado);
  // se não couber, usa a versão curta cadastrada (ex.: 4 minutos).
  document.querySelectorAll('#catalog-grid .tt').forEach(t => {
    const full = t.textContent;
    const short = t.dataset.short;
    if (!short) return;
    const head = t.closest('.head');
    head.querySelectorAll('small i').forEach(i => { i.hidden = false; if (i.dataset.doc) i.textContent = i.dataset.full; });
    t.textContent = full;
    const first = head.querySelector('small i');
    const need = t.parentElement.getBoundingClientRect().width + (first ? first.getBoundingClientRect().width + 10 : 0);
    if (need > head.getBoundingClientRect().width) t.textContent = short;
  });
}

function fitTags() {
  fitCatalogTitles();
  // regra: cada card do catálogo tem uma linha só, sem quebra.
  // 1) se faltar espaço, Documentary vira a forma curta (Doc / Docu);
  // 2) se ainda não couber, os gêneros saem do fim da lista até caber, com no mínimo um.
  const fits = s => {
    const box = s.getBoundingClientRect();
    return [...s.querySelectorAll('i:not([hidden])')].every(t => {
      const r = t.getBoundingClientRect();
      return r.left >= box.left - 1 && r.right <= box.right + 1;
    });
  };
  document.querySelectorAll('#catalog-grid small').forEach(s => {
    const items = [...s.querySelectorAll('i')];
    items.forEach(t => { t.hidden = false; if (t.dataset.doc) t.textContent = t.dataset.full; });
    if (fits(s)) return;
    items.filter(t => t.dataset.doc).forEach(t => { t.textContent = DOC_SHORT[lang]; });
    for (let k = items.length - 1; k >= 1 && !fits(s); k--) items[k].hidden = true;
  });
}

function setLang(l) {
  const current = slides()[cur] ? slides()[cur].id : 'cover';
  lang = l;
  render(current);
}

document.addEventListener('DOMContentLoaded', async () => {
  document.getElementById('catalog-grid').innerHTML = '';
  document.querySelectorAll('.lang button').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));
  document.getElementById('prev').onclick = () => go(cur - 1);
  document.getElementById('next').onclick = () => go(cur + 1);
  document.getElementById('jump').onchange = e => { const sl = slides(); const i = sl.findIndex(s => s.id === e.target.value); if (i >= 0) go(i); };
  addEventListener('keydown', e => {
    if (e.target.tagName === 'SELECT' || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
  });
  addEventListener('scroll', sync, { passive: true });
  addEventListener('resize', fitTitles);
  // as fontes carregam depois do primeiro desenho: reajusta quando estiverem prontas
  if (document.fonts) document.fonts.ready.then(fitTitles);
  addEventListener('load', fitTitles);
  setTimeout(fitTitles, 500);
  // títulos são medidos com a seção visível: reajusta com uma pausa após rolagem
  let fitTimer; addEventListener('scroll', () => { clearTimeout(fitTimer); fitTimer = setTimeout(fitTitles, 200); }, { passive: true });
  // tema: claro ou escuro só nas cartelas dos filmes; catálogo, barra de idiomas, capa e contato ficam escuros
  document.querySelectorAll('.theme button').forEach(b => b.addEventListener('click', () => {
    const light = b.dataset.theme === 'light';
    document.getElementById('film-sections').classList.toggle('theme-light', light);
    document.querySelectorAll('.theme button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  }));
  // trailer: o player toma o lugar do cartaz; quando o trailer termina (evento finish do Vimeo), volta a imagem
  document.addEventListener('click', e => {
    const b = e.target.closest('.trailer-btn[data-trailer]');
    if (!b) return;
    const poster = b.closest('.film').querySelector('.poster');
    const stage = poster.querySelector('.stage');
    const h = b.dataset.h ? `h=${encodeURIComponent(b.dataset.h)}&` : '';
    const src = `https://player.vimeo.com/video/${encodeURIComponent(b.dataset.trailer)}?${h}api=1&autoplay=1&title=0&byline=0&portrait=0&dnt=1`;
    stage.innerHTML = `<iframe src="${src}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="${esc(T('Trailer'))}"></iframe>`;
    const frame = stage.querySelector('iframe');
    frame.addEventListener('load', () => frame.contentWindow.postMessage(JSON.stringify({ method: 'addEventListener', value: 'finish' }), 'https://player.vimeo.com'));
    stage.hidden = false;
    poster.classList.add('playing');
  });
  addEventListener('message', e => {
    if (e.origin !== 'https://player.vimeo.com') return;
    let d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
    if (!d || d.event !== 'finish') return;
    document.querySelectorAll('.poster.playing').forEach(p => {
      if (p.querySelector('iframe')?.contentWindow !== e.source) return;
      const stage = p.querySelector('.stage');
      stage.innerHTML = '';
      stage.hidden = true;
      p.classList.remove('playing');
    });
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-copy]');
    if (!b) return;
    const done = t => { b.textContent = t; setTimeout(() => { b.textContent = T('Copy'); }, 1600); };
    navigator.clipboard.writeText(b.dataset.copy).then(() => done(T('Copied')), () => done(T('Select to copy')));
  });
  document.addEventListener('toggle', e => {
    const d = e.target;
    if (!(d instanceof HTMLDetailsElement) || !d.classList.contains('watch')) return;
    const f = d.querySelector('iframe');
    if (!f) return;
    if (d.open) { if (!f.hasAttribute('src')) f.src = f.dataset.src; }
    else f.removeAttribute('src');
  }, true);
  data = await loadAll();
  indexData();
  render();
});
})();
