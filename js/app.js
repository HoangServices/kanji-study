import {loadCatalog} from './catalog.js';
import {startQuiz, answerQuestion, missedWords} from './quiz.js';
import * as views from './views.js';

const screen = document.querySelector('#screen');
let catalog;
let courseId;
let session;

function go(page) {
  location.hash = page;
}
function begin(words, count) {
  session = startQuiz(words, count);
  go('quiz');
}
function render() {
  if (!catalog) return;
  const page = location.hash.slice(1) || 'home';
  const course = catalog.courses.find(c => c.id === courseId);
  const words = catalog.lessons.get(courseId);
  let view;
  if (page === 'courses') {
    view = views.courseList(catalog.courses, id => { courseId = id; go('setup'); });
  } else if (page === 'setup') {
    view = views.setup(course, words.length, n => begin(words,n));
  } else if (page === 'quiz' && session && !session.done) {
    view = views.quiz(session, value => {
      answerQuestion(session,value);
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
    view = views.home(course,words,()=>go('setup'),()=>go('courses'));
  } else {
    location.replace('#home');
    return;
  }
  if (['home','courses','setup'].includes(page)) session = null;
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
init();
