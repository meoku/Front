export interface LegalDocument {
  title: string;
  /** 시행일별 글. 맨 앞이 지금 글이고, 바꿀 때는 앞에 더하고 이전 글을 남긴다 (BR-AUTH-0023) */
  versions: LegalVersion[];
}

export interface LegalVersion {
  /** '2027년 1월 1일' */
  effectiveDate: string;
  /** 줄바꿈은 그대로 보인다 */
  sections: { heading: string; body: string }[];
}

/** 약관 동의 화면의 [보기]처럼 한 덩어리로 보일 때 */
export const toPlainText = ({ sections }: LegalVersion) =>
  sections.map(({ heading, body }) => `${heading}\n${body}`).join('\n\n');
