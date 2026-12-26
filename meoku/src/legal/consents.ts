// 가입과 내 정보에서 동의를 물을 때 보여 주는 글 (BR-AUTH-0013, BR-AUTH-0016). 화면은 맨 앞 것을 그대로 보인다.
// 동의 내역(USER_CONSENT.TEXT_VERSION)에는 버전만 남으므로, 여기서 그때의 글을 찾는다 (BR-AUTH-0023, BR-AUTH-0031).
// 글이나 이용약관을 한 글자라도 바꾸면 고치지 말고 새 버전을 맨 앞에 더한다.
// 서버의 MemberService.CONSENT_VERSIONS 에 먼저 더해야 새 버전으로 동의할 수 있다

/** 가입하는 사람과 이미 가입한 사람(내 정보)에게 보이는 끝 문장이 다르다 */
interface ByPlace {
  join: string;
  member: string;
}

export interface ConsentText {
  /** 날짜. 하루에 두 번 바꾸면 뒤에 -2 를 붙인다 */
  version: string;
  /** 함께 보여 준 이용약관 (terms.ts 의 version) */
  termsVersion: string;
  all: string;
  allNote: string;
  terms: string;
  over14: string;
  ageSex: string;
  /** 목적, 보관 기간(굵게), 나머지 순서로 이어서 보인다 */
  ageSexNotice: { purpose: string; period: string; rest: ByPlace };
  overseas: string;
  overseasTitle: string;
  /** 창으로 연다. 받는 곳과 보관 기간은 법에 따라 굵게 (개인정보 처리 방법에 관한 고시 4조) */
  overseasNotice: { text: string | ByPlace; strong?: boolean }[];
}

export const consentVersions: ConsentText[] = [
  {
    version: '2026-12-26',
    termsVersion: '2026-12-26',
    all: '전체 동의',
    allNote: '(선택 동의 포함)',
    terms: '이용약관 동의 (필수)',
    over14: '만 14세 이상입니다. (필수)',
    ageSex: '나이대·성별 수집·이용 동의 (선택)',
    ageSexNotice: {
      purpose: '메뉴 선호도 조사와 메뉴 반영에 써요.',
      period: '탈퇴하거나 동의를 풀 때까지',
      rest: {
        join: '보관해요. 동의하지 않아도 가입할 수 있어요.',
        member: '보관해요. 동의하지 않아도 이용할 수 있어요.',
      },
    },
    overseas: '나이대·성별 국외 이전 동의 (선택)',
    overseasTitle: '국외 이전 안내',
    overseasNotice: [
      {
        text: '받는 곳과 연락처: Supabase, Inc. (데이터베이스, 연락처 [정해지면 넣음]), Vercel Inc. (가입 요청을 서버로 전달, 연락처 [정해지면 넣음])',
        strong: true,
      },
      { text: '나라: [정해지면 넣음]' },
      { text: '받는 정보: 나이대, 성별' },
      { text: '시기와 방법: 저장할 때 암호화된 통신으로 보냄' },
      { text: '이용 목적: 데이터 보관(Supabase), 요청 전달(Vercel)' },
      {
        text: '보관 기간: 탈퇴하거나 동의를 풀 때까지 (Vercel은 [정해지면 넣음])',
        strong: true,
      },
      {
        text: {
          join: '거부하는 방법: 이 칸을 체크하지 않으면 됩니다. 체크하지 않아도 가입할 수 있고, 나이대와 성별만 저장하지 않습니다.',
          member:
            '거부하는 방법: 이 칸을 체크하지 않으면 됩니다. 체크하지 않아도 이용할 수 있고, 나이대와 성별만 저장하지 않습니다.',
        },
      },
    ],
  },
];

/** 지금 보여 주는 글 */
export const consentText = consentVersions[0];
