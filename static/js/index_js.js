// 主脚本：导航/iframe 控制 + 词云触发调用 + 收藏功能（localStorage）
// 请确保本文件放在 static/js/index_js.js，并在模板中通过 url_for 引入。

// ---------------------- 基础元素 ----------------------
const funcItems = document.querySelectorAll('.func-item');
const sections  = document.querySelectorAll('.page-section');

const iframeLoader = document.getElementById('iframe-loader');
const mainIframe   = document.getElementById('main-iframe');

const dataIframeLoader = document.getElementById('data-iframe-loader');
const dataIframe       = document.getElementById('data-iframe');

const cloudPanel = document.querySelector('.wordcloud-wrapper');

// ---------------------- iframe 事件处理 ----------------------
function onIframeLoad() {
    console.log('iframe 加载完成（首页）');
    setTimeout(() => {
        iframeLoader.style.display = 'none';
        mainIframe.style.opacity   = '1';
        mainIframe.style.transform = 'scale(1)';
    }, 400);
}
function onIframeError() {
    console.error('iframe 加载失败（首页）');
    iframeLoader.innerHTML = `
        <div style="text-align: center; color: #fff;">
            <div style="font-size: 3rem; margin-bottom: 10px;">❌</div>
            <p>页面加载失败，请检查网络连接</p>
            <button onclick="reloadIframe()" style="margin-top:15px;padding:8px 16px;background:#00b26a;color:#fff;border:none;border-radius:5px;cursor:pointer;">
                重新加载
            </button>
        </div>`;
}
function reloadIframe() {
    iframeLoader.style.display = 'block';
    iframeLoader.innerHTML = `<div class="loading-spinner"></div><p style="margin-top:20px;color:white;">正在重新加载...</p>`;
    mainIframe.style.opacity   = '0';
    mainIframe.style.transform = 'scale(0.98)';
    mainIframe.src = mainIframe.src;
}

function onDataIframeLoad() {
    console.log('dataPage iframe 加载完成');
    if (dataIframeLoader) dataIframeLoader.style.display = 'none';
    dataIframe.style.opacity = '1';
}
function onDataIframeError() {
    console.error('dataPage iframe 加载失败');
    if (dataIframeLoader) {
        dataIframeLoader.innerHTML = `<div style="text-align:center;color:#333;"><div style="font-size:2.2rem;margin-bottom:6px;">❌</div><p>数据详情加载失败</p></div>`;
    }
}
function reloadDataIframe() {
    if (!dataIframeLoader || !dataIframe) return;
    dataIframeLoader.style.display = 'block';
    dataIframe.src = dataIframe.src;
}

// 暴露给模板 onload/onerror 使用
window.onIframeLoad = onIframeLoad;
window.onIframeError = onIframeError;
window.onDataIframeLoad = onDataIframeLoad;
window.onDataIframeError = onDataIframeError;
window.reloadIframe = reloadIframe;
window.reloadDataIframe = reloadDataIframe;

// ---------------------- 导航切换逻辑 ----------------------
funcItems.forEach(item => {
    item.addEventListener('click', e => {
        e.preventDefault();

        funcItems.forEach(i => i.classList.remove('active'));
        item.classList.add('active');

        const targetId = item.dataset.page;
        sections.forEach(sec => sec.classList.remove('active'));
        document.getElementById(targetId)?.classList.add('active');

        // 控制 iframe / 词云 显示
        if (targetId === 'home') {
            if (mainIframe) mainIframe.style.display = 'block';
            if (dataIframe) dataIframe.style.display = 'none';
            if (cloudPanel) cloudPanel.style.display = 'none';

            try {
                if (mainIframe.contentDocument && mainIframe.contentDocument.readyState === 'complete') {
                    iframeLoader.style.display = 'none';
                    mainIframe.style.opacity = '1';
                } else {
                    iframeLoader.style.display = 'block';
                }
            } catch (err) {
                iframeLoader.style.display = 'block';
            }
        } else if (targetId === 'chart') {
            if (mainIframe) mainIframe.style.display = 'none';
            if (cloudPanel) cloudPanel.style.display = 'none';
            if (dataIframe) {
                dataIframe.style.display = 'block';
                try {
                    const ready = dataIframe.contentDocument && dataIframe.contentDocument.readyState === 'complete';
                    if (ready) {
                        if (dataIframeLoader) dataIframeLoader.style.display = 'none';
                        dataIframe.style.opacity = '1';
                    } else {
                        if (dataIframeLoader) dataIframeLoader.style.display = 'block';
                    }
                } catch (err) {
                    if (dataIframeLoader) dataIframeLoader.style.display = 'block';
                }
            }
        } else if (targetId === 'wordcloud') {
            if (mainIframe) mainIframe.style.display = 'none';
            if (dataIframe) dataIframe.style.display = 'none';
            if (cloudPanel) cloudPanel.style.display = 'flex';
            // 延迟触发渲染，确保面板变为可见
            setTimeout(() => { if (window.renderActorCloud) window.renderActorCloud(); }, 50);
        } else if (targetId === 'collection') {
            if (mainIframe) mainIframe.style.display = 'none';
            if (dataIframe) dataIframe.style.display = 'none';
            if (cloudPanel) cloudPanel.style.display = 'none';
            // 渲染收藏列表
            renderFavoritesList();
        } else {
            if (mainIframe) mainIframe.style.display = 'none';
            if (dataIframe) dataIframe.style.display = 'none';
            if (cloudPanel) cloudPanel.style.display = 'none';
        }
    });
});

// ---------------------- 收藏（localStorage）逻辑 ----------------------
(function () {
  const STORAGE_KEY = 'douban_top250_favs';

  function loadFavs() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); }
    catch (e) { return {}; }
  }
  function saveFavs(map) { localStorage.setItem(STORAGE_KEY, JSON.stringify(map)); }

  function getMovieId(movie) {
    return movie.id || movie.doubanId || movie.imdbId || (movie.title + '|' + (movie.year || ''));
  }

  // 渲染电影网格（首页或其它地方可调用）
  window.renderMovies = function (movies) {
    const ul = document.getElementById('movie-list');
    if (!ul) return;
    ul.innerHTML = '';

    const favs = loadFavs();

    movies.forEach(movie => {
      const id = getMovieId(movie);
      const li = document.createElement('li');
      li.className = 'movie-card';
      li.dataset.id = id;

      const posterWrap = document.createElement('div');
      posterWrap.className = 'poster-wrap';

      const img = document.createElement('img');
      img.className = 'movie-poster';
      img.src = movie.poster || movie.image || '/static/img/placeholder.png';
      img.alt = movie.title || '';

      const btn = document.createElement('button');
      btn.className = 'fav-btn' + (favs[id] ? ' favorited' : '');
      btn.setAttribute('aria-pressed', !!favs[id]);
      btn.title = favs[id] ? '取消收藏' : '收藏';
      btn.innerHTML = favs[id]
        ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .587l3.668 7.431L23 9.748l-5.5 5.363L18.335 24 12 19.897 5.665 24 7.5 15.111 2 9.748l7.332-1.73z"/></svg>'
        : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M12 .587l3.668 7.431L23 9.748l-5.5 5.363L18.335 24 12 19.897 5.665 24 7.5 15.111 2 9.748l7.332-1.73z"/></svg>';

      posterWrap.appendChild(img);
      posterWrap.appendChild(btn);

      const meta = document.createElement('div');
      meta.className = 'movie-meta';
      const h4 = document.createElement('h4'); h4.textContent = movie.title || '';
      const p = document.createElement('p'); p.textContent = movie.year ? String(movie.year) : '';
      meta.appendChild(h4); meta.appendChild(p);

      li.appendChild(posterWrap);
      li.appendChild(meta);
      ul.appendChild(li);
    });
  };

  // 全局事件代理：处理收藏按钮点击
  document.addEventListener('click', function (e) {
    const btn = e.target.closest && e.target.closest('.fav-btn');
    if (!btn) return;

    const card = btn.closest('.movie-card');
    if (!card) return;
    const id = card.dataset.id;
    if (!id) return;

    // 基本信息从 DOM 取（poster/title/year）
    const poster = card.querySelector('.movie-poster')?.src || '';
    const title = card.querySelector('.movie-meta h4')?.textContent || '';
    const year = card.querySelector('.movie-meta p')?.textContent || '';

    const favs = loadFavs();

    if (favs[id]) {
      delete favs[id];
      btn.classList.remove('favorited');
      btn.setAttribute('aria-pressed', 'false');
      btn.title = '收藏';
      btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M12 .587l3.668 7.431L23 9.748l-5.5 5.363L18.335 24 12 19.897 5.665 24 7.5 15.111 2 9.748l7.332-1.73z"/></svg>';
    } else {
      favs[id] = { id, title, poster, year, addedAt: Date.now() };
      btn.classList.add('favorited');
      btn.setAttribute('aria-pressed', 'true');
      btn.title = '取消收藏';
      btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .587l3.668 7.431L23 9.748l-5.5 5.363L18.335 24 12 19.897 5.665 24 7.5 15.111 2 9.748l7.332-1.73z"/></svg>';
    }

    saveFavs(favs);
    // 若当前在 collection 页面，实时刷新列表
    if (document.querySelector('.func-item.active')?.dataset.page === 'collection') {
      renderFavoritesList();
    }
  });

  // 在 collection 区渲染收藏项
  window.renderFavoritesList = function () {
    const section = document.getElementById('collection');
    if (!section) return;

    let grid = section.querySelector('.favorites-grid');
    if (!grid) {
      section.innerHTML = '<h2>收藏</h2><div class="favorites-grid"></div>';
      grid = section.querySelector('.favorites-grid');
    }
    grid.innerHTML = '';

    const favs = loadFavs();
    const ids = Object.keys(favs);
    if (ids.length === 0) {
      section.querySelector('.favorites-grid').innerHTML = '<div class="favorites-empty">你还没有收藏任何电影，去首页添加收藏吧。</div>';
      return;
    }

    ids.sort((a,b) => (favs[b].addedAt || 0) - (favs[a].addedAt || 0));

    ids.forEach(id => {
      const m = favs[id];
      const card = document.createElement('div');
      card.className = 'movie-card';
      card.style.minHeight = 'auto';
      card.innerHTML = `
        <div style="position:relative;overflow:hidden;border-radius:8px;">
          <img src="${m.poster}" style="width:100%;height:200px;object-fit:cover;display:block" alt="${m.title}">
          <button class="fav-btn favorited" data-id="${id}" title="取消收藏" style="position:absolute;bottom:8px;right:8px"></button>
        </div>
        <div class="movie-meta"><h4>${m.title}</h4><p>${m.year || ''}</p></div>
      `;
      grid.appendChild(card);
    });
  };

  // 初始化：渲染收藏区（如果需要）
  document.addEventListener('DOMContentLoaded', () => {
    renderFavoritesList();
  });

  // 提供外部接口以注入电影数据并渲染（例如从后端或 iframe 中获取）
  window.setMoviesData = function (movies) {
    if (!Array.isArray(movies)) return;
    const normalized = movies.map(m => ({
      id: getMovieId(m),
      title: m.title || m.name || '',
      poster: m.poster || m.image || m.cover || '/static/img/placeholder.png',
      year: m.year || m.releaseYear || ''
    }));
    window.renderMovies(normalized);
  };
})();