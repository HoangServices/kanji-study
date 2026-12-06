async function readJson(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error('教材を取得できませんでした。');
  return response.json();
}

export async function loadCatalog() {
  const courses = await readJson('./data/courses.json');
  const available = courses.filter(course => course.status === 'available');
  const lessons = new Map();
  const ids = new Set();
  for (const course of available) {
    const words = await readJson(course.wordsFile);
    if (!Array.isArray(words) || !words.length) throw new Error('教材が空です。');
    for (const word of words) {
      const fields = ['id','word','reading','category','meaningJa','meaningVi','exampleJa','exampleVi'];
      if (fields.some(key => typeof word[key] !== 'string' || !word[key].trim()) ||
          word.courseId !== course.id || ids.has(word.id)) throw new Error('単語データを確認してください。');
      ids.add(word.id);
      const choices = [word.reading, ...(word.distractors ?? [])];
      if (!Array.isArray(word.distractors) || choices.length !== 4 ||
          choices.some(value => typeof value !== 'string' || !value.trim()) ||
          new Set(choices.map(value => value.trim().normalize('NFKC'))).size !== 4) {
        throw new Error('選択肢を確認してください。');
      }
    }
    lessons.set(course.id, words);
  }
  if (!lessons.size) throw new Error('利用できるコースがありません。');
  return {courses, lessons};
}
