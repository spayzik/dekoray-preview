(() => {
  function install() {
    const photo = document.getElementById('cv');
    const order = document.getElementById('wa');
    if (!(photo instanceof HTMLCanvasElement) || !order || document.getElementById('dekoray-share')) return;
    const bar = document.createElement('div');
    bar.id = 'dekoray-share';
    bar.style.cssText = 'display:flex;gap:.7rem;flex-wrap:wrap;margin-block:1rem';
    const message = document.createElement('small');
    message.setAttribute('role','status');
    const telegram = document.createElement('a');
    telegram.textContent = 'Спросить в Telegram';
    telegram.target = '_blank';
    telegram.rel = 'noopener';
    function sync() {
      const text = new URL(order.href,location.href).searchParams.get('text');
      telegram.hidden = !text;
      if (text) telegram.href = 'https://t.me/domeraru?text=' + encodeURIComponent(text);
    }
    new MutationObserver(sync).observe(order,{attributes:true,attributeFilter:['href']});
    sync();
    const save = document.createElement('button');
    const share = document.createElement('button');
    save.type = share.type = 'button';
    save.textContent = 'Скачать примерку';
    share.textContent = 'Поделиться фото';
    function makeFile() {
      return new Promise((resolve,reject) => photo.toBlob(blob => blob
        ? resolve(new File([blob],'dekoray-primerka.png',{type:'image/png'}))
        : reject(new Error()),'image/png'));
    }
    function download(file) {
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = url;
      link.download = file.name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url),60000);
    }
    async function exportImage(useShare) {
      message.textContent = '';
      try {
        const file = await makeFile();
        if (useShare && navigator.canShare?.({files:[file]})) {
          await navigator.share({files:[file],title:'Примерка ДЕКОРАЙ'});
        } else {
          download(file);
          message.textContent = 'Фото сохранено для отправки.';
        }
      } catch (error) {
        if (error.name !== 'AbortError') message.textContent = 'Не удалось сохранить фото. Используйте «Скопировать картинку».';
      }
    }
    save.onclick = () => exportImage(false);
    document.getElementById('quotePhoto').onclick = save.onclick;
    share.onclick = () => exportImage(true);
    save.className=share.className=telegram.className='b';
    bar.append(save,share,message);
    document.getElementById('resultTools').append(bar);
    order.after(telegram);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',install);
  else install();
})();
