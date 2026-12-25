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
