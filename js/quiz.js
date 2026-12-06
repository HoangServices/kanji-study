// 元の教材を保持したまま、残りの候補から1個ずつ無作為に選ぶ。
function shuffled(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function startQuiz(words, count, ranked = false) {
  const candidates = ranked ? words : shuffled(words);
  const questions = candidates.slice(0, count).map(word => ({
    word, choices: shuffled([word.reading, ...word.distractors]), answer: null
  }));
  return {questions, index: 0, correct: 0};
}

export function answerQuestion(session, choice) {
  const question = session.questions[session.index];
  // 確定済みの回答は変更できない。連打でも得点は1回だけ加算する。
  if (question.answer !== null || !question.choices.includes(choice)) return;
  question.answer = choice;
  if (choice === question.word.reading) session.correct++;
}

export function missedWords(session) {
  return session.questions.filter(q => q.answer !== null && q.answer !== q.word.reading).map(q => q.word);
}
