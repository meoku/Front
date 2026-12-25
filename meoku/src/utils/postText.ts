/** 탈퇴한 사람의 글은 남고 이름만 바뀐다 (BR-COMMUNITY-0009) */
export const writerName = (nickname: string | null) => nickname ?? '탈퇴한 회원';

/** '2026-10-01T12:48' → '10.01'. 올해가 아니면 '2025.10.01' */
export const postDay = (createdDate: string) => {
  const [year, month, day] = createdDate.slice(0, 10).split('-');
  return Number(year) === new Date().getFullYear() ? `${month}.${day}` : `${year}.${month}.${day}`;
};

/** '10.01 12:48' */
export const postTime = (createdDate: string) =>
  `${postDay(createdDate)} ${createdDate.slice(11, 16)}`;
