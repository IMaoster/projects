function reloadAll(){
      const iframes = document.querySelectorAll('iframe');
      iframes.forEach(iframe=>{
        // 强制刷新 iframe
        iframe.contentWindow.location.reload(true);
      });
}

function openFull(path){
      window.open(path, '_blank');
}
