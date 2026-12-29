import { AnswerStatus, LastServed, ReportReason, SuggestionType } from '../api/communityApi';

/** 탈퇴한 사람의 글은 남고 이름만 바뀐다 (BR-COMMUNITY-0009) */
export const writerName = (nickname: string | null) => nickname ?? '탈퇴한 회원';

/** 식당이 쓴 댓글과 제안의 답에 붙는 이름 */
export const RESTAURANT_WRITER = '식당 관리자';

/** 숨겨진 내 글과 댓글에 붙는 안내 (BR-COMMUNITY-0006). 물어볼 연락처를 정하면 여기에 더한다 */
export const hiddenNotice = (hidden: 'ADMIN' | 'REPORT', what: '글' | '댓글' | '제안') =>
  hidden === 'REPORT' ? `신고가 모여 숨긴 ${what}이에요.` : `관리자가 숨긴 ${what}이에요.`;

/** '2026-10-01T12:48' → '10.01'. 올해가 아니면 '2025.10.01' */
export const postDay = (createdDate: string) => {
  const [year, month, day] = createdDate.slice(0, 10).split('-');
  return Number(year) === new Date().getFullYear() ? `${month}.${day}` : `${year}.${month}.${day}`;
};

/** '10.01 12:48' */
export const postTime = (createdDate: string) =>
  `${postDay(createdDate)} ${createdDate.slice(11, 16)}`;

/** '09.15 (화) 점심 한식' */
export const servedText = ({ date, meal, corner }: LastServed) => {
  const [year, month, day] = date.split('-').map(Number);
  const weekday = '일월화수목금토'[new Date(year, month - 1, day).getDay()];
  return `${postDay(date)} (${weekday}) ${meal} ${corner}`;
};

/** 주소에 적는 제안의 종류 */
export const TYPE_PARAMS: Record<SuggestionType, string> = { ENCORE: 'encore', NEW_MENU: 'new' };

/** 모르는 값이면 전체 */
export const typeOfParam = (param: string | null) =>
  (Object.keys(TYPE_PARAMS) as SuggestionType[]).find((type) => TYPE_PARAMS[type] === param);

/** 목록이 비었을 때 */
export const emptySuggestions = (type?: SuggestionType) =>
  type === undefined
    ? '아직 제안이 없어요.'
    : type === 'ENCORE'
      ? '아직 앵콜 요청이 없어요.'
      : '아직 새 메뉴 제안이 없어요.';

/** 제안에 식당이 답한 상태 (BR-COMMUNITY-0013) */
export const ANSWER_STATUS: Record<AnswerStatus, string> = {
  REVIEWING: '검토 중',
  PLANNED: '반영 예정',
  DIFFICULT: '어려워요',
};

export const REPORT_REASONS: Record<ReportReason, string> = {
  ABUSE: '욕설·비방',
  AD: '광고·도배',
  PRIVACY: '개인정보',
  ETC: '기타',
};
