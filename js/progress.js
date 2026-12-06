export function emptyProgress() {
  return {appId: 'kanji-study', schemaVersion: 1, words: {}, days: {}};
}

export function dayKey(date) {
  return [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'),
    String(date.getDate()).padStart(2,'0')].join('-');
}

export function recordAnswer(history, id, correct, date = new Date()) {
  const entry = history.words[id] ?? {correct:0, wrong:0, correctStreak:0, lastWrongAt:null};
  entry.lastAnsweredAt = date.toISOString();
  if (correct) {
    entry.correct++;
    entry.correctStreak++;
  } else {
    entry.wrong++;
    entry.correctStreak = 0;
    entry.lastWrongAt = entry.lastAnsweredAt;
  }
  history.words[id] = entry;
  const day = dayKey(date);
  history.days[day] = (history.days[day] ?? 0) + 1;
}

export function status(entry) {
  if (!entry) return '未学習';
  if (entry.correctStreak >= 3) return '習得済み';
  if (entry.wrong && entry.correctStreak < 2) return '苦手';
  return '学習済み';
}

export function weakWords(words, history, now = Date.now()) {
  function priority(entry) {
    const age = now - Date.parse(entry.lastWrongAt);
    const day = 86400000;
    return entry.wrong * 2 + (age <= day ? 3 : age <= 7*day ? 1 : 0);
  }
  return words.filter(word => status(history.words[word.id]) === '苦手').sort((a,b) => {
    const first = history.words[a.id], second = history.words[b.id];
    return priority(second) - priority(first) ||
      Date.parse(second.lastWrongAt) - Date.parse(first.lastWrongAt) || a.id.localeCompare(b.id);
  });
}

export function totals(history) {
  let answers = 0, correct = 0;
  for (const word of Object.values(history.words)) {
    correct += word.correct;
    answers += word.correct + word.wrong;
  }
  return {answers, correct};
}

export function streak(days, today = new Date()) {
  // 暦日で戻すので、夏時間で1日が24時間にならない地域にも対応する。
  const date = new Date(today);
  if (!days[dayKey(date)]) date.setDate(date.getDate()-1);
  let count = 0;
  while (days[dayKey(date)]) {
    count++;
    date.setDate(date.getDate()-1);
  }
  return count;
}
