// 식당 이름 검색은 공백과 괄호를 무시한다. 서버 검색(/public/restaurants)과 같은 규칙이다.
const IGNORED = /[\s()（）]/g;

const normalize = (text: string) => text.replace(IGNORED, '').toLowerCase();

export const matchesName = (name: string, keyword: string) =>
  normalize(name).includes(normalize(keyword));
