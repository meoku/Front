export interface LegalDocument {
  title: string;
  /** 시행일별 글. 맨 앞이 지금 글이고, 바꿀 때는 앞에 더하고 이전 글을 남긴다 (BR-AUTH-0023) */
  versions: LegalVersion[];
}

export interface LegalVersion {
  /** 글을 쓴 날. 이용약관은 동의 내역에서 찾는 이름이다 (consents.ts 의 termsVersion) */
  version: string;
  /** '2027년 1월 1일' */
  effectiveDate: string;
  /** 줄바꿈은 그대로 보인다 */
  sections: { heading: string; body: string }[];
}
