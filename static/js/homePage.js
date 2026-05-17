// homePage.js — 渲染电影列表并在每张海报右下注入收藏按钮（localStorage 持久化）
// 负责：加载 JSON -> 渲染分页列表 -> 注入收藏按钮（并处理收藏开关）

// 配置
const CONFIG = {
  MOVIES_PER_PAGE: 12,
  JSON_PATH: window.MOVIES_JSON_URL || '../static/moviesData/douban_movies.json'
};

// 全局
let allMovies = [];
let filteredMovies = [];
let currentPage = 1;

// DOM 元素（脚本在页面底部引入，能正确获取）
const elements = {
  moviesContainer: document.getElementById('movies-container'),
  moviesCount: document.getElementById('movies-count'),
  pagination: document.getElementById('pagination'),
  searchInput: document.getElementById('search-input'),
  yearFilter: document.getElementById('year-filter'),
  ratingFilter: document.getElementById('rating-filter')
};

// 初始化
document.addEventListener('DOMContentLoaded', init);

async function init() {
  try {
    await loadMoviesData();
    setupEventListeners();
    renderMovies();
  } catch (err) {
    console.error('初始化失败：', err);
    showError('加载电影数据失败，请刷新页面重试');
  }
}

// 工具：从豆瓣 URL 提取 id（若存在）
function getDoubanId(url) {
  if (!url) return '';
  const m = url.match(/subject\/(\d+)/);
  return m ? m[1] : '';
}

// 加载数据
async function loadMoviesData() {
  const res = await fetch(CONFIG.JSON_PATH);
  if (!res.ok) throw new Error('网络响应失败');
  allMovies = await res.json();

  allMovies.forEach(m => {
    m.id = getDoubanId(m.url) || m.id || (m.title ? (m.title + '|' + (m.release_date || '')) : '');
    m.year = (m.release_date || m.release_data || '').match(/\d{4}/)?.[0] || (m.year || '未知');
    m.cast = (m.actors || '').split(' / ').map(s => s.trim());
    m.genre = m.genre || '';
    m.runtime = m.runtime || '';
    m.summary = m.summary || '';
    m.country = m.country || '';
    m.language = m.language || '';
    m.top = m.top || '';
    m.rating = m.rating || 0;
    m.rating_count = m.rating_count || 0;
  });

  filteredMovies = [...allMovies];
  populateYearFilter();
  updateMoviesCount();
}

// 填充年份下拉
function populateYearFilter() {
  const years = [...new Set(allMovies.map(m => m.year))].filter(Boolean).sort((a,b)=> b - a);
  years.forEach(y => {
    const opt = document.createElement('option');
    opt.value = y;
    opt.textContent = `${y}年`;
    elements.yearFilter.appendChild(opt);
  });
}

// 事件绑定
function setupEventListeners() {
  elements.searchInput.addEventListener('input', debounce(handleSearch, 300));
  elements.yearFilter.addEventListener('change', handleFilter);
  elements.ratingFilter.addEventListener('change', handleFilter);

  // 父页面可能在 collection 页面请求 iframe 刷新（通过 postMessage），响应刷新按钮状态
  window.addEventListener('message', (e) => {
    if (e && e.data && e.data.type === 'favorites-refresh') {
      // Re-inject buttons to update their favorited state
      injectButtonsOnce();
    }
  });
}

function debounce(fn, delay) { let t; return (...args) => { clearTimeout(t); t = setTimeout(()=>fn(...args), delay); }; }
function handleSearch() { currentPage = 1; applyFilters(); }
function handleFilter() { currentPage = 1; applyFilters(); }

function applyFilters() {
  const kw = elements.searchInput.value.trim().toLowerCase();
  const y = elements.yearFilter.value;
  const r = elements.ratingFilter.value;

  filteredMovies = allMovies.filter(m => {
    const matchKw = !kw ||
      (m.title && m.title.toLowerCase().includes(kw)) ||
      (m.director && m.director.toLowerCase().includes(kw)) ||
      (m.cast && m.cast.some(c => c.toLowerCase().includes(kw))) ||
      (m.summary && m.summary.toLowerCase().includes(kw));
    const matchY = !y || m.year == y;
    const matchR = !r || (m.rating && m.rating >= parseFloat(r));
    return matchKw && matchY && matchR;
  });
  updateMoviesCount();
  renderMovies();
}

function updateMoviesCount() {
  elements.moviesCount.textContent = `共找到 ${filteredMovies.length} 部电影`;
}

function renderMovies() {
  const start = (currentPage - 1) * CONFIG.MOVIES_PER_PAGE;
  const end = start + CONFIG.MOVIES_PER_PAGE;
  const slice = filteredMovies.slice(start, end);

  if (!slice.length) {
    elements.moviesContainer.innerHTML = '<div class="loading">没有找到符合条件的电影</div>';
    elements.pagination.innerHTML = '';
    return;
  }

  elements.moviesContainer.innerHTML = slice.map(m => `
    <div class="movie-card" data-id="${m.id || ''}" onclick="openMovieDetail('${m.url}')">
      <div class="movie-top">${m.top || ''}</div>
      <img src="../static/img/posters/${m.id}.jpg" class="movie-poster-small"
           onerror="this.src='https://img9.doubanio.com/view/photo/s_ratio_poster/public/p2887732158.jpg'">
      <div class="movie-info">
        <div class="movie-title">${m.title}</div>
        <div class="movie-meta-info">
          <div class="movie-details">
            <span class="movie-rating">⭐ ${m.rating}</span>
            <span class="movie-rating-count">${formatRatingCount(m.rating_count)}</span>
            <span class="movie-year">${m.year}</span>
          </div>
          <div class="movie-basic-info">
            <span class="movie-genre">${m.genre || '未知类型'}</span>
            <span class="movie-runtime">${m.runtime || '未知片长'}</span>
          </div>
          <div class="movie-country-lang">
            <span class="movie-country">${m.country || '未知'}</span>
            <span class="movie-language">${m.language || '未知'}</span>
          </div>
        </div>
        <div class="movie-director">导演: ${m.director || '未知'}</div>
        <div class="movie-cast">主演: ${m.cast.slice(0,3).join(' / ')}</div>
        <div class="movie-summary-container">
          <div class="movie-summary">${truncateSummary(m.summary) || '暂无简介'}</div>
        </div>
      </div>
    </div>
  `).join('');

  renderPagination();

  // 注：渲染完 DOM 后注入收藏按钮
  injectButtonsOnce();
}

// 分页相关
function formatRatingCount(count) {
  if (!count) return '👤 0人评价';
  if (count >= 10000) return `👤 ${(count / 10000).toFixed(1)}万人评价`;
  if (count >= 1000) return `👤 ${(count / 1000).toFixed(1)}千人评价`;
  return `👤 ${count}人评价`;
}
function truncateSummary(summary, maxLength = 120) {
  if (!summary) return '';
  if (summary.length <= maxLength) return summary;
  return summary.substring(0, maxLength) + '...';
}
function renderPagination() {
  const total = Math.ceil(filteredMovies.length / CONFIG.MOVIES_PER_PAGE);
  if (total <= 1) { elements.pagination.innerHTML = ''; return; }

  let html = `<button class="page-btn" ${currentPage===1?'disabled':''} onclick="changePage(${currentPage-1})">上一页</button>`;
  for (let i = Math.max(1,currentPage-2); i <= Math.min(total,currentPage+2); i++) {
    html += `<button class="page-btn ${i===currentPage?'active':''}" onclick="changePage(${i})">${i}</button>`;
  }
  html += `<button class="page-btn" ${currentPage===total?'disabled':''} onclick="changePage(${currentPage+1})">下一页</button>`;
  elements.pagination.innerHTML = html;
}
function changePage(p) { currentPage = p; renderMovies(); window.scrollTo({top:0, behavior:'smooth'}); }
function openMovieDetail(url) { window.open(url, '_blank'); }
function showError(msg) { elements.moviesContainer.innerHTML = `<div class="loading">${msg}</div>`; }

// 暴露
window.changePage = changePage;
window.openMovieDetail = openMovieDetail;

/* ================= 收藏注入部分（合并到本文件） ================= */

const FAV_STORAGE_KEY = 'douban_top250_favs';
const INJECT_SELECTORS = ['.movie-card', '.poster-wrap', '.movie-item', 'li[data-id]', '.poster', '.card', 'article'];
const RETRY_INTERVAL = 400;
const MAX_RETRIES = 12;

function loadFavs() {
  try { return JSON.parse(localStorage.getItem(FAV_STORAGE_KEY) || '{}'); }
  catch (e) { return {}; }
}
function saveFavs(map) {
  try { localStorage.setItem(FAV_STORAGE_KEY, JSON.stringify(map)); } catch (e) { console.error(e); }
}

function createFavBtn(isFav) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'fav-btn' + (isFav ? ' favorited' : '');
  btn.setAttribute('aria-pressed', isFav ? 'true' : 'false');
  btn.title = isFav ? '取消收藏' : '收藏';
  btn.innerHTML = isFav
    ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .587l3.668 7.431L23 9.748l-5.5 5.363L18.335 24 12 19.897 5.665 24 7.5 15.111 2 9.748l7.332-1.73z"/></svg>'
    : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M12 .587l3.668 7.431L23 9.748l-5.5 5.363L18.335 24 12 19.897 5.665 24 7.5 15.111 2 9.748l7.332-1.73z"/></svg>';
  return btn;
}

function extractInfoFromContainer(container) {
  const img = container.querySelector('img');
  const titleNode = container.querySelector('.movie-title, h3, h4, .title, .name');
  const yearNode = container.querySelector('.movie-year, .year');

  const title = titleNode ? titleNode.textContent.trim() : (img ? (img.alt || '') : '');
  const poster = img ? img.src : '';
  const year = yearNode ? yearNode.textContent.trim() : '';
  const id = container.dataset.id || container.getAttribute('data-id') || (title + '|' + year);
  return { id, title, poster, year };
}

function toggleFavoriteFor(item, btn) {
  const favs = loadFavs();
  if (favs[item.id]) {
    delete favs[item.id];
    btn.classList.remove('favorited');
    btn.setAttribute('aria-pressed', 'false');
    btn.title = '收藏';
    btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 .587l3.668 7.431L23 9.748l-5.5 5.363L18.335 24 12 19.897 5.665 24 7.5 15.111 2 9.748l7.332-1.73z"/></svg>';
  } else {
    favs[item.id] = { id: item.id, title: item.title, poster: item.poster, year: item.year, addedAt: Date.now() };
    btn.classList.add('favorited');
    btn.setAttribute('aria-pressed', 'true');
    btn.title = '取消收藏';
    btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .587l3.668 7.431L23 9.748l-5.5 5.363L18.335 24 12 19.897 5.665 24 7.5 15.111 2 9.748l7.332-1.73z"/></svg>';
  }
  saveFavs(favs);
  // 通知父窗口（父页可以监听 message 并刷新 collection 区）
  try { window.parent.postMessage({ type: 'favorites-updated' }, '*'); } catch (e) {}
}

function injectButtonsOnce() {
  const candidates = new Set();
  INJECT_SELECTORS.forEach(sel => document.querySelectorAll(sel).forEach(el => candidates.add(el)));
  document.querySelectorAll('#movie-list li, ul.movie-list li').forEach(el => candidates.add(el));

  if (!candidates.size) return 0;

  const favs = loadFavs();
  let added = 0;

  candidates.forEach(container => {
    if (!(container instanceof HTMLElement)) return;
    if (container.querySelector('.fav-btn')) return;

    // ensure relative positioning
    const cs = getComputedStyle(container);
    if (cs.position === 'static') container.style.position = 'relative';

    const info = extractInfoFromContainer(container);
    if (!info.id || (!info.title && !info.poster)) return;

    if (!container.dataset.id) container.dataset.id = info.id;

    const btn = createFavBtn(!!favs[info.id]);
    btn.addEventListener('click', function (ev) {
      ev.stopPropagation(); // prevent opening detail
      toggleFavoriteFor(info, btn);
    });

    container.appendChild(btn);
    added++;
  });

  return added;
}

function installInjectionObserver() {
  // Try injection repeatedly (for async rendering)
  let attempts = 0;
  const interval = setInterval(() => {
    attempts++;
    try { injectButtonsOnce(); } catch (e) { console.error(e); }
    if (attempts >= MAX_RETRIES) clearInterval(interval);
  }, RETRY_INTERVAL);

  // Observe DOM for future added nodes
  const mo = new MutationObserver(muts => {
    let foundNew = false;
    for (const m of muts) {
      if (m.addedNodes && m.addedNodes.length) { foundNew = true; break; }
    }
    if (foundNew) injectButtonsOnce();
  });
  mo.observe(document.body, { childList:true, subtree:true });

  // Listen to direct refresh requests from parent
  window.addEventListener('message', (e) => {
    if (e && e.data && e.data.type === 'favorites-refresh') {
      injectButtonsOnce();
    }
  });
}

// start injection when DOM ready (and after initial render)
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(installInjectionObserver, 120);
  });
} else {
  setTimeout(installInjectionObserver, 120);
}