import {emptyProgress, recordAnswer} from './progress.js';

export const key = 'kanji-study.progress';
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const count = value => Number.isSafeInteger(value) && value >= 0;
function isoTime(value) {
  const time = Date.parse(value);
  return typeof value === 'string' && Number.isFinite(time) &&
    new Date(time).toISOString() === value.replace(/Z$/, value.includes('.') ? 'Z' : '.000Z');
}
function invalid() { throw new Error('履歴の形式・日付・件数を確認してください。'); }

export function parseBackup(raw) {
  let data;
  try { data = JSON.parse(raw); } catch { throw new Error('JSONファイルを読み取れません。'); }
  if (data?.appId !== 'kanji-study') throw new Error('しごと日本語の履歴ファイルを選んでください。');
  if (data.schemaVersion !== 1) throw new Error('この履歴のバージョンには対応していません。');
  if (!object(data.words) || !object(data.days)) invalid();
  const clean = emptyProgress();
  let answers = 0, daily = 0;
  for (const [id,e] of Object.entries(data.words)) {
    if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(id) || Object.hasOwn(Object.prototype,id) || !object(e)) invalid();
    const {correct,wrong,correctStreak,lastAnsweredAt,lastWrongAt} = e;
    if (![correct,wrong,correctStreak].every(count) || correctStreak > correct ||
        !isoTime(lastAnsweredAt) || correct+wrong === 0) invalid();
    if (wrong === 0) {
      if (lastWrongAt !== null || correctStreak !== correct) invalid();
    // 手動の時計調整で、以前の誤答時刻が最新の正答時刻より後になる場合がある。
    } else if (!isoTime(lastWrongAt) ||
        (correctStreak === 0 && Date.parse(lastWrongAt) !== Date.parse(lastAnsweredAt))) invalid();
    answers += correct + wrong;
    clean.words[id] = {correct,wrong,correctStreak,lastAnsweredAt,lastWrongAt};
  }
  for (const [day,n] of Object.entries(data.days)) {
    if (!/^\d{4}-\d\d-\d\d$/.test(day) || !isoTime(day+'T00:00:00Z') || !count(n) || !n) invalid();
    daily += n;
    clean.days[day] = n;
  }
  if (!Number.isSafeInteger(answers) || daily !== answers) invalid();
  return clean;
}

export const rawHistory = () => localStorage.getItem(key);
export function readHistory() {
  const raw = rawHistory();
  return raw === null ? emptyProgress() : parseBackup(raw);
}

// 同じ端末で複数タブが開いていても、最新値の読込から保存までを順番に行う。
function write(action) {
  if (navigator.locks) return navigator.locks.request(key,action);
  return Promise.resolve().then(action);
}
export function saveAnswer(id, correct) {
  return write(() => {
    const latest = readHistory();
    const total = Object.values(latest.days).reduce((sum,n) => sum+n,0);
    if (total === Number.MAX_SAFE_INTEGER) throw new Error('記録できる回答数の上限に達しました。');
    recordAnswer(latest,id,correct);
    localStorage.setItem(key,JSON.stringify(latest));
    return latest;
  });
}
export function replaceHistory(expectedRaw, replacement) {
  return write(() => {
    if (rawHistory() !== expectedRaw) throw new Error('別の画面で履歴が更新されました。内容を確認し直してください。');
    if (replacement === null) localStorage.removeItem(key);
    else localStorage.setItem(key,JSON.stringify(replacement));
  });
}
