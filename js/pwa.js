// 学習画面を描き直さず、保存状態だけを更新する。
const notice = document.querySelector('#offline-status');
const ready = 'オフライン利用可';
async function prepare() {
  if (!('serviceWorker' in navigator)) {
    notice.textContent = 'この環境ではオンラインで学習できます。';
    return;
  }
  const workers = navigator.serviceWorker;
  try {
    const registration = await workers.register('./sw.js',{updateViaCache:'none'});
    function refresh() {
      if (registration.waiting && workers.controller) {
        notice.textContent = '更新の準備ができました。学習後、アプリの画面をすべて閉じて開き直してください。';
      } else if (workers.controller) {
        notice.textContent = ready;
      } else if (!registration.installing && !registration.active && !registration.waiting) {
        notice.textContent = 'オフライン準備ができませんでした。通信を確認して開き直してください。';
      }
    }
    function observe() {
      registration.installing?.addEventListener('statechange',refresh);
      refresh();
    }
    registration.addEventListener('updatefound',observe);
    workers.addEventListener('controllerchange',refresh);
    observe();
  } catch {
    notice.textContent = workers.controller ? ready : 'オフライン準備ができませんでした。通信を確認して開き直してください。';
  }
}
prepare();
