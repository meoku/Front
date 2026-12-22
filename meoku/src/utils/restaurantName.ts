// 식당 이름 검색은 공백과 괄호를 무시한다. 서버 검색(/public/restaurants)과 같은 규칙이다.
const IGNORED = /[\s()（）]/g;

const normalize = (text: string) => text.replace(IGNORED, '').toLowerCase();

/** 이름에서 검색어와 맞는 부분의 [시작, 끝). 무시한 글자가 사이에 있으면 함께 들어간다 */
export const findNameMatch = (name: string, keyword: string): [number, number] | null => {
  const term = normalize(keyword);
  const kept = Array.from({ length: name.length }, (_, i) => i).filter(
    (i) => normalize(name[i]) !== '',
  );
  const at = kept
    .map((i) => normalize(name[i]))
    .join('')
    .indexOf(term);
  return term === '' || at < 0 ? null : [kept[at], kept[at + term.length - 1] + 1];
};

/** 띄어쓰기와 괄호뿐이면 검색하지 않는다 (BR-RESTAURANT-0006) */
export const isBlankName = (keyword: string) => normalize(keyword) === '';

export const matchesName = (name: string, keyword: string) =>
  normalize(name).includes(normalize(keyword));
