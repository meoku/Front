// 메인 게시판·원산지의 순수 계산: 주 기준 돌리기, 정리, 검사 (BR-NOTICE-0002·0003·0005)
import { weekDates } from './menuWeek';

export interface BriefingRow {
  left: string;
  /** 비면 빈 문자열 */
  right: string;
}

export interface BriefingSheet {
  title: string;
  rows: BriefingRow[];
  rotateYn: 'Y' | 'N';
  /** 이 순서가 맞는 주의 월요일 */
  baseWeek: string;
  /** 관리자가 적는 방법. 저장하지 않고 오른쪽 칸이 있는지로 안다 */
  kind?: 'text' | 'table';
}

/** 오른쪽 칸이 하나도 없으면 글이다 */
export const isTextSheet = ({ rows }: Pick<BriefingSheet, 'rows'>) =>
  rows.every(({ right }) => !right.trim());

export interface OriginItem {
  name: string;
  origin: string;
}

export const BRIEF_MAX = { sheets: 3, rows: 3, title: 12, side: 13, line: 20 };
export const ORIGIN_MAX = { rows: 30, name: 15, origin: 30 };

/** 상자에서 차지하는 줄 수: 오른쪽이 빈 글은 20자마다 한 줄 */
export const lineCount = (rows: BriefingRow[]) =>
  rows.reduce(
    (sum, { left, right }) =>
      sum + (right.trim() ? 1 : Math.ceil(left.trim().length / BRIEF_MAX.line)),
    0,
  );

/**
 * 넘친 글에서 무엇을 얼마나 줄일지. 한 줄에 20자로 세므로 띄어쓰기나 숫자가 많으면 미리보기에는 더 적은 줄로 보일 수 있다.
 * 그래서 세어 본 줄 수가 아니라 줄일 글자 수를 알린다
 */
const overflowText = (rows: BriefingRow[]) => {
  const lengths = rows.map(({ left }) => left.trim().length);
  const written = lengths.filter(Boolean).length;
  if (written > BRIEF_MAX.rows)
    return `${BRIEF_MAX.rows}줄까지 쓸 수 있어요. 지금 ${written}줄이니 ${written - BRIEF_MAX.rows}줄을 줄여 주세요.`;
  // 가장 적게 줄여서 한 줄이 줄어드는 곳부터 줄인다
  const cuts = lengths.map(() => 0);
  for (let extra = lineCount(rows) - BRIEF_MAX.rows; extra > 0; extra -= 1) {
    const costs = lengths.map((length, i) =>
      length - cuts[i] > BRIEF_MAX.line ? ((length - cuts[i] - 1) % BRIEF_MAX.line) + 1 : Infinity,
    );
    const cost = Math.min(...costs);
    cuts[costs.indexOf(cost)] += cost;
  }
  const places = cuts.flatMap((cut, i) => (cut ? [{ cut, i }] : []));
  const parts = places.map(({ cut, i }) =>
    written > 1 ? `${i + 1}번째 줄에서 ${cut}자` : `${cut}자`,
  );
  return `글이 길어요. ${parts.join(', ')}를 줄여 주세요.`;
};

/** 저장된 줄이 없을 때 까는 의무 표시 재료 29개 */
export const ORIGIN_DEFAULT_NAMES = [
  '쌀',
  '배추김치',
  '콩(두부)',
  '쇠고기',
  '돼지고기',
  '닭고기',
  '오리고기',
  '양고기',
  '염소고기',
  '넙치',
  '조피볼락',
  '참돔',
  '미꾸라지',
  '뱀장어',
  '낙지',
  '명태',
  '고등어',
  '갈치',
  '오징어',
  '꽃게',
  '참조기',
  '다랑어',
  '아귀',
  '주꾸미',
  '가리비',
  '우렁쉥이',
  '방어',
  '전복',
  '부세',
];

/** 그 날짜가 속한 주의 월요일 'YYYY-MM-DD' */
export const mondayOf = (date: Date) => weekDates(date)[0];

const dayNumber = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 864e5;
};

/** 보는 주 기준 줄: 오른쪽이 채워진 줄끼리만 한 주에 한 칸씩 맨 윗값이 맨 아래로. 지난 주는 반대로 */
export const rowsForWeek = (sheet: BriefingSheet, monday: string): BriefingRow[] => {
  const filled = sheet.rows.flatMap((row, i) => (row.right ? [i] : []));
  if (sheet.rotateYn !== 'Y' || filled.length < 2) return sheet.rows;
  const n = filled.length;
  const weeks = Math.round((dayNumber(monday) - dayNumber(sheet.baseWeek)) / 7);
  const shift = ((weeks % n) + n) % n;
  const rights = filled.map((i) => sheet.rows[i].right);
  return sheet.rows.map((row, i) => {
    const k = filled.indexOf(i);
    return k < 0 ? row : { ...row, right: rights[(k + shift) % n] };
  });
};

/** 관리자 화면에서 고칠 모양: 그 주 순서로 돌리고 기준 주를 그 월요일로 바꾼다 */
export const sheetsForWeek = (sheets: BriefingSheet[], monday: string): BriefingSheet[] =>
  sheets.map((sheet) => ({
    ...sheet,
    rows: rowsForWeek(sheet, monday),
    baseWeek: monday,
    kind: isTextSheet(sheet) ? 'text' : 'table',
  }));

const trimRow = ({ left, right }: BriefingRow): BriefingRow => ({
  left: left.trim(),
  right: right.trim(),
});

/** 보낼 모양: 앞뒤 공백을 지우고 모두 빈 줄은 버린다 */
export const cleanSheets = (sheets: BriefingSheet[]): BriefingSheet[] =>
  sheets.map((sheet) => ({
    ...sheet,
    kind: undefined,
    title: sheet.title.trim(),
    rows: sheet.rows.map(trimRow).filter(({ left, right }) => left || right),
  }));

export interface BriefingError {
  sheet: number;
  /** 'title' | 'rotate' | 'text' | 'left-줄번호' | 'right-줄번호' */
  field: string;
  message: string;
  /** 아직 안 적은 것: 저장을 눌러 본 뒤에만 보인다 */
  missing?: boolean;
}

export const checkSheets = (sheets: BriefingSheet[]): BriefingError[] =>
  sheets.flatMap((sheet, s) => {
    const errors: BriefingError[] = [];
    const add = (field: string, message: string, missing?: boolean) =>
      errors.push({ sheet: s, field, message, missing });
    const title = sheet.title.trim();
    if (!title) add('title', '제목을 적어 주세요.', true);
    else if (title.length > BRIEF_MAX.title)
      add('title', `제목은 ${BRIEF_MAX.title}자까지 쓸 수 있어요.`);
    const rows = sheet.rows.map(trimRow);
    if (sheet.kind === 'text') {
      if (lineCount(rows) === 0) add('text', '내용을 적어 주세요.', true);
      else if (lineCount(rows) > BRIEF_MAX.rows) add('text', overflowText(rows));
      return errors;
    }
    rows.forEach(({ left, right }, i) => {
      if (!left && right) add(`left-${i}`, '왼쪽도 적어 주세요.');
      else if (right && left.length > BRIEF_MAX.side)
        add(`left-${i}`, `${BRIEF_MAX.side}자까지 쓸 수 있어요.`);
      else if (left.length > BRIEF_MAX.line)
        add(`left-${i}`, `${BRIEF_MAX.line}자까지 쓸 수 있어요.`);
      if (right.length > BRIEF_MAX.side) add(`right-${i}`, `${BRIEF_MAX.side}자까지 쓸 수 있어요.`);
    });
    // 넷째 줄부터 적힌 것이 있으면 그 줄에서 알린다 (긴 글을 표로 바꾼 때)
    const extra = rows.flatMap((row, i) => (row.left || row.right ? [i] : []))[BRIEF_MAX.rows];
    if (extra !== undefined && !errors.some((e) => e.field === `left-${extra}`))
      add(`left-${extra}`, `${BRIEF_MAX.rows}줄까지 쓸 수 있어요.`);
    if (!rows.some(({ left, right }) => left || right))
      add('left-0', '줄을 1개 이상 적어 주세요.', true);
    if (sheet.rotateYn === 'Y' && rows.filter(({ right }) => right).length < 2)
      add('rotate', '매주 돌리기는 오른쪽이 채워진 줄이 2개 이상일 때만 켤 수 있어요.');
    return errors;
  });

/** 원산지를 안 적은 줄은 저장하지 않는다 */
export const cleanOrigin = (rows: OriginItem[]): OriginItem[] =>
  rows
    .map(({ name, origin }) => ({ name: name.trim(), origin: origin.trim() }))
    .filter(({ origin }) => origin);

export interface OriginError {
  row: number;
  field: 'name' | 'origin';
  message: string;
}

export const checkOrigin = (rows: OriginItem[]): OriginError[] => {
  const errors: OriginError[] = rows.flatMap(({ name, origin }, row) => {
    const found: OriginError[] = [];
    if (!name.trim() && origin.trim())
      found.push({ row, field: 'name', message: '재료를 적어 주세요.' });
    if (name.trim().length > ORIGIN_MAX.name)
      found.push({
        row,
        field: 'name',
        message: `${ORIGIN_MAX.name}자까지 쓸 수 있어요.`,
      });
    if (origin.trim().length > ORIGIN_MAX.origin)
      found.push({
        row,
        field: 'origin',
        message: `${ORIGIN_MAX.origin}자까지 쓸 수 있어요.`,
      });
    return found;
  });
  // 같은 재료가 두 번 있으면 두 번째 줄에서 막는다. 원산지를 안 적은 줄은 저장하지 않으므로 빼고 본다
  const seen = new Set<string>();
  rows.forEach(({ name, origin }, row) => {
    const item = name.trim();
    if (!item || !origin.trim()) return;
    if (seen.has(item)) errors.push({ row, field: 'name', message: '이미 적은 재료예요.' });
    seen.add(item);
  });
  if (cleanOrigin(rows).length > ORIGIN_MAX.rows)
    errors.push({
      row: rows.length - 1,
      field: 'name',
      message: `원산지는 ${ORIGIN_MAX.rows}줄까지 쓸 수 있어요.`,
    });
  return errors;
};

/** 고칠 줄: 저장된 줄이 없으면 의무 재료를 원산지 빈 채로 깐다 */
export const originDraft = (saved: OriginItem[]): OriginItem[] =>
  saved.length > 0 ? saved : ORIGIN_DEFAULT_NAMES.map((name) => ({ name, origin: '' }));

/** '2026-12-25' → '2026.12.25' */
export const dotDate = (iso: string) => iso.slice(0, 10).replace(/-/g, '.');
