import {el, vi, title, button, actionRow} from './views.js';
import {status, totals, streak, dayKey} from './progress.js';
import {parseBackup, rawHistory, readHistory, replaceHistory} from './storage.js';

function courseSelect(courses, value, all = false) {
  const select = el('select','');
  if (all) select.add(new Option('すべてのコース',''));
  for (const course of courses) select.add(new Option(course.nameJa,course.id));
  select.value = value;
  return select;
}

export function vocabulary(words, history, courses) {
  const search = el('input','');
  search.type = 'search';
  search.placeholder = '単語・読み・ベトナム語訳';
  const category = el('select','');
  const course = courseSelect(courses,'',true);
  function categories() {
    category.replaceChildren(new Option('すべて',''));
    const scoped = words.filter(w => !course.value || w.courseId === course.value);
    for (const name of new Set(scoped.map(w => w.category))) category.add(new Option(name,name));
  }
  categories();
  const count = el('p','category');
  count.setAttribute('aria-live','polite');
  const list = el('div','word-list');
  const normalize = value => value.trim().normalize('NFKC').toLocaleLowerCase();
  function filter() {
    list.replaceChildren();
    const query = normalize(search.value);
    const matches = words.filter(w => (!course.value || w.courseId === course.value) &&
      (!category.value || w.category === category.value) &&
      [w.word,w.reading,w.meaningVi].some(value => normalize(value).includes(query)));
    count.textContent = matches.length+'語';
    let shown = 0;
    // 検索は全件を対象にし、スマートフォンに描画する件数だけを区切る。
    function appendPage() {
      const batch = matches.slice(shown,shown+50);
      for (const w of batch) {
        list.append(el('details','word-card',el('summary','',el('strong','',w.word),
          el('span','',w.reading),el('small','category',status(history.words[w.id]))),
          el('p','category',w.category),el('p','',w.meaningJa,vi(w.meaningVi)),
          el('p','',w.exampleJa,vi(w.exampleVi))));
      }
      shown += batch.length;
      if (shown < matches.length) {
        const more = button('続きを表示（残り'+(matches.length-shown)+'語）',()=>{
          more.remove();
          appendPage();
        },'row');
        list.append(more);
      }
    }
    appendPage();
    if (!matches.length) list.append(el('p','','該当する単語がありません。'),
      button('条件を解除',()=>{ search.value = ''; course.value = ''; categories(); filter(); search.focus(); }));
  }
  search.oninput = category.onchange = filter;
  course.onchange = () => { categories(); filter(); };
  filter();
  return el('section','panel',title('単語帳','Sổ từ vựng'),
    el('div','filters',el('label','','検索',search),el('label','','コース',course),el('label','','カテゴリー',category)),count,list);
}

export function review(course, candidates, start, normal, courses, selectCourse) {
  const select = courseSelect(courses,course.id);
  select.onchange = () => selectCourse(select.value);
  const page = el('section','panel',title('苦手単語の復習','Ôn từ hay sai'),
    el('div','filters',el('label','','復習するコース',select)),
    el('p','category',course.nameJa+' ／ '+candidates.length+'語'));
  if (!candidates.length) {
    page.append(el('p','','現在、復習対象の単語はありません。'),actionRow('通常の学習へ','Luyện tập',normal));
  } else {
    page.append(el('p','','誤答の回数と新しさをもとに出題します。2回連続で正解した語は復習対象から外れます。'),
      el('h2','','問題数を選ぶ'));
    for (const n of [10,20,50]) page.append(actionRow(n+'問','今回 '+Math.min(n,candidates.length)+'問',()=>start(n)));
  }
  return page;
}

export function statistics(catalog, history) {
  const {answers,correct} = totals(history);
  const percent = (a,b) => b ? Math.round(100*a/b)+'%' : '—';
  const words = [...catalog.lessons.values()].flat();
  const states = words.map(w => status(history.words[w.id]));
  const unknown = states.filter(s => s === '未学習').length;
  const metrics = el('dl','metrics');
  for (const [name,value] of [
    ['累計学習問題数',answers+'問'],['累計正解数',correct+'問'],['累計正答率',percent(correct,answers)],
    ['学習済み',words.length-unknown+'語'],['未学習',unknown+'語'],
    ['習得済み',states.filter(s => s === '習得済み').length+'語'],
    ['苦手',states.filter(s => s === '苦手').length+'語'],['連続学習',streak(history.days)+'日']
  ]) metrics.append(el('div','',el('dt','',name),el('dd','',value)));
  const page = el('section','panel',title('学習記録','Thống kê học tập'),metrics,
    el('h2','','コース別の学習進捗'));
  for (const course of catalog.courses.filter(c => catalog.lessons.has(c.id))) {
    const items = catalog.lessons.get(course.id);
    const seen = items.filter(w => history.words[w.id]).length;
    page.append(el('p','',course.nameJa+'　'+seen+' / '+items.length+'語（'+percent(seen,items.length)+'）'));
  }
  page.append(el('h2','','日別学習問題数'));
  const days = Object.keys(history.days).sort().reverse();
  if (!days.length) page.append(el('p','','まだ回答の記録がありません。'));
  for (const day of days) page.append(el('div','day-row',day,el('strong','',history.days[day]+'問')));
  return page;
}

export function settings() {
  const notice = el('p','notice');
  notice.setAttribute('role','status');
  const input = el('input','');
  input.type = 'file';
  input.accept = '.json,application/json';
  function report(error) { notice.textContent = '操作できませんでした。'+error.message; }
  async function change(replacement) {
    const original = rawHistory();
    let current = '読み取りできない履歴';
    try { current = '現在の履歴（'+totals(readHistory()).answers+'問）'; } catch { /* 破損時も明示確認で復旧できる。 */ }
    const message = replacement === null ? current+'をすべて削除しますか？' :
      current+'をバックアップの履歴（'+totals(replacement).answers+'問）で置き換えますか？';
    if (!window.confirm(message+' この操作は取り消せません。')) {
      notice.textContent = 'キャンセルしました。';
      return;
    }
    await replaceHistory(original,replacement);
    notice.textContent = replacement === null ? '履歴を削除しました。' : '履歴を復元しました。';
  }
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    try { await change(parseBackup(await file.text())); } catch (error) { report(error); }
    input.value = '';
  };
  function download() {
    try {
      const json = JSON.stringify(readHistory(),null,2);
      const url = URL.createObjectURL(new Blob([json],{type:'application/json'}));
      const link = el('a','');
      link.href = url;
      link.download = 'kanji-study-'+dayKey(new Date())+'.json';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(url),60000);
      notice.textContent = 'バックアップのダウンロードを開始しました。';
    } catch (error) { report(error); }
  }
  return el('section','panel',title('設定','Cài đặt'),el('h2','','学習データ'),
    el('p','','履歴はこのブラウザに保存されます。ブラウザのデータ削除や端末変更の前にバックアップしてください。'),
    button('バックアップを保存',download),el('label','file-label','バックアップから復元',input),
    button('学習履歴をリセット',()=>change(null).catch(report),'row'),notice,
    el('h2','','使い方'),el('p','','ホームで問題数を選び、漢字の読みを選んでください。回答は1問ずつ記録されます。単語帳では各語を開くと意味と例文を読めます。'),
    el('h2','','ホーム画面に追加する'),
    el('p','','iPhone：Safariの共有メニューで「ホーム画面に追加」を選びます。「ウェブアプリとして開く」が表示されたらオンにして「追加」を押します。'),
    el('p','','Android：Chromeのメニュー（︙）で「ホーム画面に追加」から「インストール」を選びます。'),
    el('p','','初回は通信できる状態でアイコンから起動し、画面下に「オフライン利用可」と表示されてから通信を切ってください。'),
    el('p','category','バージョン 0.5.0'));
}
