import {loadCatalog} from './catalog.js';
import {startQuiz, answerQuestion, missedWords} from './quiz.js';
import * as views from './views.js';
import * as study from './study-views.js';
import {weakWords} from './progress.js';
import {readHistory, saveAnswer, key} from './storage.js';

const screen = document.querySelector('#screen');
let catalog;
let courseId;
let session;

function go(page) {
  location.hash = page;
}
function begin(words, count, ranked = false) {
  session = startQuiz(words, count, ranked);
  go('quiz');
}
function render() {
  if (!catalog) return;
  const page = location.hash.slice(1) || 'home';
  const course = catalog.courses.find(c => c.id === courseId);
  const words = catalog.lessons.get(courseId);
  const available = catalog.courses.filter(c => catalog.lessons.has(c.id));
  function selectCourse(id) {
    courseId = id;
    go('setup');
  }
  let view;
  if (['words','review','stats'].includes(page)) {
    try {
      const history = readHistory();
      if (page === 'words') view = study.vocabulary([...catalog.lessons.values()].flat(),history,available);
      if (page === 'stats') view = study.statistics(catalog,history);
      if (page === 'review') {
        const candidates = weakWords(words,history);
        view = study.review(course,candidates,n=>begin(candidates,n,true),()=>go('setup'),available,id=>{
          courseId = id;
          render();
        });
      }
    } catch (error) {
      view = views.el('section','panel',views.title('履歴を読み取れません','Không thể đọc lịch sử'),
        views.el('p','',error.message),views.button('設定を開く',()=>go('settings')));
    }
  } else if (page === 'settings') {
    view = study.settings();
  } else if (page === 'courses') {
    view = views.courseList(catalog.courses, selectCourse);
  } else if (page === 'setup') {
    view = views.setup(course, words.length, n => begin(words,n));
  } else if (page === 'quiz' && session && !session.done) {
    const active = session;
    const question = active.questions[active.index];
    view = views.quiz(active, async value => {
      if (question.answer !== null || active.saving || active.questions[active.index] !== question) return;
      active.saving = true;
      try {
        await saveAnswer(question.word.id,value === question.word.reading);
        answerQuestion(active,value);
      } catch (error) {
        window.alert('回答を保存できませんでした。設定で履歴や空き容量を確認し、再度お試しください。\n'+error.message);
      } finally {
        active.saving = false;
      }
      if (session !== active || location.hash !== '#quiz') return;
      render();
      screen.querySelector('.feedback')?.focus();
    }, () => {
      if (session.index + 1 === session.questions.length) {
        session.done = true;
        go('result');
      } else {
        session.index++;
        render();
      }
    });
  } else if (page === 'result' && session?.done) {
    const missed = missedWords(session);
    view = views.result(session, missed, () => begin(missed,missed.length), () => go('setup'));
  } else if (page === 'home') {
    view = views.home(course,words,()=>go('setup'),()=>go('courses'),go,catalog,selectCourse);
  } else {
    location.replace('#home');
    return;
  }
  if (page !== 'quiz' && page !== 'result') session = null;
  screen.replaceChildren(view);
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash === '#'+page) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  screen.focus({preventScroll:true});
  window.scrollTo(0,0);
}
async function init() {
  try {
    catalog = await loadCatalog();
    courseId = catalog.lessons.keys().next().value;
    render();
  } catch (error) {
    screen.replaceChildren(views.errorView(error.message,init));
  }
}
window.addEventListener('hashchange',render);
window.addEventListener('storage',event => {
  if ((event.key === key || event.key === null) && ['#review','#stats','#words'].includes(location.hash)) render();
});
init();
