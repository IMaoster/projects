// static/js/render_actor_cloud.js
(function () {
  let rendered = false;
  let busy    = false;

  function doRender() {
    const canvas = document.getElementById('actor-canvas');
    if (!canvas || !window.ACTOR_WORD_CLOUD) return false;

    const cw = canvas.clientWidth || canvas.width;
    const ch = canvas.clientHeight || canvas.height;
    if (cw === 0 || ch === 0) return false;
    if (busy) return false;

    busy = true;

    // 1. 加载蝴蝶掩码
    const maskImg = new Image();
    // ① 把 PNG 放 /static/img/ 并改名（去掉中文、空格）
    maskImg.src = '/static/img/butterfly.png';
    maskImg.crossOrigin = 'anonymous';   // 如需要

    maskImg.onload = () => {
      try {
        // 2. 缩放到目标画布大小，并提取 alpha
        const temp   = document.createElement('canvas');
        temp.width  = cw;
        temp.height = ch;
        const tctx  = temp.getContext('2d');
        tctx.drawImage(maskImg, 0, 0, cw, ch);

        const imgData = tctx.getImageData(0, 0, cw, ch);
        const mask    = new Array(cw * ch);
        for (let i = 0; i < imgData.data.length; i += 4) {
          mask[i / 4] = imgData.data[i + 3] > 128 ? 1 : 0; // 1 可绘制
        }

        // 3. 画词云
        WordCloud(canvas, {
          list: window.ACTOR_WORD_CLOUD,
          gridSize: Math.max(4, Math.round(cw / 120)),
          weightFactor: s => s * (cw / 400),
          fontFamily: 'Microsoft YaHei, sans-serif',
          color: (_, __, ___, idx) => window.ACTOR_WORD_CLOUD[idx][2],
          backgroundColor: 'transparent',
          rotateRatio: 0.12,
          shrinkToFit: true,
          drawOutOfBound: false,
          mask: mask,          // 关键：把蝴蝶当 mask
          maskGapWidth: 1
        });

        rendered = true;
      } catch (e) {
        console.error('renderActorCloud error:', e);
      } finally {
        busy = false;
      }
    };

    maskImg.onerror = () => {
      console.error('mask image load error');
      busy = false;
    };

    return true;
  }

  window.renderActorCloud = function () {
    if (rendered) return;
    let attempts = 0;
    const t = setInterval(() => {
      if (doRender() || attempts++ > 12) clearInterval(t);
    }, 300);
  };

  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
      try { window.renderActorCloud(); } catch (e) {}
    }, 150);
  });
})();