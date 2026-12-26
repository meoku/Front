import { AnswerStatus, ReportReason } from '../api/communityApi';

/** 탈퇴한 사람의 글은 남고 이름만 바뀐다 (BR-COMMUNITY-0009) */
export const writerName = (nickname: string | null) => nickname ?? '탈퇴한 회원';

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
