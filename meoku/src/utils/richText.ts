// 글자 서식의 저장 모양. 굵게와 강조는 켜고 끄는 자리에 키보드로 칠 수 없는 문자를 넣고, 줄마다 꺼진 채로 시작한다.
// 목록은 줄 앞 "- ". 서버의 NoticeService 도 같은 문자를 빼고 글자 수를 센다
const BOLD = '\uFDD0';
const ACCENT = '\uFDD1';

export interface Run {
  text: string;
  bold: boolean;
  accent: boolean;
}
export interface Line {
  item: boolean;
  runs: Run[];
}

export const parseRichText = (value: string): Line[] =>
  value.split('\n').map((line) => {
    // 글을 다듬으면 끝의 빈 항목은 "-" 만 남는다
    const item = /^-( |$)/.test(line);
    const runs: Run[] = [];
    let bold = false;
    let accent = false;
    for (const text of (item ? line.slice(2) : line).split(/([\uFDD0\uFDD1])/)) {
      if (text === BOLD) bold = !bold;
      else if (text === ACCENT) accent = !accent;
      else if (text) runs.push({ text, bold, accent });
    }
    return { item, runs };
  });

export const formatRuns = (runs: Run[]) => {
  let value = '';
  let last = { bold: false, accent: false };
  for (const run of [...runs, { text: '', bold: false, accent: false }]) {
    if (run.bold !== last.bold) value += BOLD;
    if (run.accent !== last.accent) value += ACCENT;
    value += run.text;
    last = run;
  }
  return value;
};

/** 보이는 글자만. 글자 수를 셀 때 쓴다 */
export const plainText = (value: string) =>
  parseRichText(value)
    .map(({ runs }) => runs.map(({ text }) => text).join(''))
    .join('\n');

// 뒤에 붙은 한글 조사와 문장 부호는 주소가 아니다. 한글이 든 주소는 한글 앞까지만 링크가 된다
const LINK = /https?:\/\/[!-~]*[A-Za-z0-9/#&_=%+-]/g;

/** 주소는 link 가 true 인 조각으로 나눈다 */
export const splitLinks = (text: string) => {
  const parts: { text: string; link: boolean }[] = [];
  let from = 0;
  for (const { 0: url, index } of text.matchAll(LINK)) {
    if (index! > from) parts.push({ text: text.slice(from, index), link: false });
    parts.push({ text: url, link: true });
    from = index! + url.length;
  }
  if (from < text.length) parts.push({ text: text.slice(from), link: false });
  return parts;
};
