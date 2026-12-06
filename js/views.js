// 教材やコース名はすべてテキストノードにして画面へ渡す。
export function el(tag, cls, ...children) {
  const node = document.createElement(tag);
  node.className = cls;
  node.append(...children);
  return node;
}
export function vi(text) {
  const node = el('small','vi',text);
  node.lang = 'vi';
  return node;
}
export function button(label, action, kind = 'primary') {
  const node = el('button', kind, label);
  node.onclick = action;
  return node;
}
export function title(ja, translation) {
  return el('div','heading',el('h1','',ja),vi(translation));
}
export function actionRow(name, translation, action) {
  return button(el('span','row-inner',el('span','',name,vi(translation)),el('span','arrow','→')), action,'row');
}
export function home(course, words, start, courses, go, catalog, selectCourse) {
  const sample = words.find(w => w.word === '進捗') ?? words[0];
  const card = el('aside','sample',el('div','paper',el('span','category',sample.category),
    el('strong','sample-word',sample.word),el('span','reading',sample.reading),vi(sample.meaningVi)));
  return el('div','',el('section','hero',el('div','hero-copy',el('span','course-label',course.nameJa+'コース'),
    title('今日の漢字練習','Luyện đọc kanji hôm nay'),
    el('p','intro','職場で使う言葉の読み方を、四択で練習しましょう。'),
    button('今日の学習を始める　→',start)),card),
    el('section','home-courses',el('div','section-title',el('h2','','学習コース'),button('コース一覧　→',courses,'link')),
    ...catalog.courses.filter(c => catalog.lessons.has(c.id)).map(c =>
      actionRow(c.nameJa+'　·　'+catalog.lessons.get(c.id).length+'語',c.nameVi,()=>selectCourse(c.id)))),
    el('section','home-courses',el('h2','','学習メニュー'),
      el('div','menu-grid',actionRow('単語帳','Sổ từ vựng',()=>go('words')),
        actionRow('苦手単語の復習','Ôn từ hay sai',()=>go('review')),
        actionRow('学習記録','Thống kê học tập',()=>go('stats')),
        actionRow('設定','Cài đặt',()=>go('settings')))));
}
export function courseList(courses, select) {
  const section = el('section','panel',title('コース選択','Chọn khóa học'));
  for (const c of courses) {
    section.append(c.status === 'available' ? actionRow(c.nameJa,c.nameVi,()=>select(c.id)) :
      el('div','planned',el('span','',c.nameJa,vi(c.nameVi)),el('small','','今後追加予定')));
  }
  return section;
}
export function setup(course, total, start) {
  const section = el('section','panel',el('p','category',course.nameJa+' ／ '+total+'語'),
    title('問題数を選ぶ','Chọn số câu hỏi'));
  for (const n of [10,20,50]) section.append(actionRow(n+'問',n > total ? '収録語数に合わせて'+total+'問を出題' : n+' câu',()=>start(n)));
  return section;
}
export function quiz(session, submit, next) {
  const {questions, index, correct} = session;
  const {word, choices, answer} = questions[index];
  const answered = answer !== null;
  const bar = el('progress','');
  bar.max = questions.length;
  bar.value = index + Number(answered);
  bar.setAttribute('aria-label','回答済み問題数');
  const section = el('section','panel',el('div','meta',el('span','','問題 '+(index+1)+' / '+questions.length),
    el('span','','正解 '+correct)),bar,el('p','prompt','読み方を選んでください',vi('Chọn cách đọc đúng')),
    el('h1','question',word.word));
  const grid = el('div','choices');
  for (const value of choices) {
    let state = '';
    let mark = '';
    if (answered && value === word.reading) { state = ' good'; mark = '　✓ 正解'; }
    else if (answered && value === answer) { state = ' bad'; mark = '　× 不正解'; }
    const option = button(value+mark,()=>submit(value),'choice'+state);
    option.disabled = answered;
    grid.append(option);
  }
  section.append(grid);
  if (answered) {
    const feedback = el('div','feedback',el('h2','',answer === word.reading ? '正解です' : '不正解です'),
      el('p','', '正しい読み方：'+word.reading),el('h3','','意味'),el('p','',word.meaningJa,vi(word.meaningVi)),
      el('h3','','例文'),el('p','',word.exampleJa,vi(word.exampleVi)));
    feedback.tabIndex = -1;
    section.append(feedback,button(index+1 === questions.length ? '結果を見る　→' : '次の問題へ　→',next));
  }
  return section;
}
export function result(session, missed, retry, restart) {
  const section = el('section','panel',title('学習結果','Kết quả luyện tập'),
    el('p','score',session.correct+' / '+session.questions.length+' 問正解'));
  if (missed.length) {
    section.append(el('h2','','間違えた単語'));
    const list = el('ul','missed');
    for (const word of missed) list.append(el('li','',word.word+'　'+word.reading));
    section.append(list,button('誤答だけ復習（'+missed.length+'問）',retry));
  } else section.append(el('p','','全問正解です。'));
  section.append(actionRow('もう一度学習する','Luyện tập lại',restart));
  return section;
}
export function errorView(message, retry) {
  return el('section','panel',title('教材を開けませんでした','Không thể mở tài liệu'),
    el('p','',message),button('再読み込み',retry));
}
