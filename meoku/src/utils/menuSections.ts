// 하루 식단(menuDetailsList)을 화면 구역으로 나눈다.
// 저장 순서가 [점심 메인…, 점심 사이드…, 석식 메인…, 석식 사이드…] 이고
// 메인은 mainMealYn='Y', 사이드는 'N' 이므로 Y/N 이 바뀌는 지점이 구역 경계다.
// 메뉴 이름은 자유롭게 바뀌므로(특식 등) 이름으로 판단하지 않는다.
// shortcut: 조회 쿼리에 ORDER BY 가 없어 저장 순서(PK)에 기댄다. 템플릿·DB 개편 때 구역 컬럼으로 바꾼다.

export interface BoardItem {
  menuItemName?: string | null;
  menuItemId?: number | string | null;
}

export interface BoardDetail {
  menuDetailsName: string | null;
  mainMealYn?: string | null;
  dailyMenuCategory?: string | null; // 스티커 문구
  subBridgeList: BoardItem[];
}

export const SECTION = { LUNCH_MAIN: 0, LUNCH_SIDE: 1, DINNER_MAIN: 2, DINNER_SIDE: 3 } as const;

// mainMealYn 이 비어 있는 예전 데이터용 대비: Plus·샐러드는 사이드로 본다
const isMain = (detail: BoardDetail) =>
  detail.mainMealYn
    ? detail.mainMealYn === 'Y'
    : !/plus|샐러드/i.test(detail.menuDetailsName ?? '');

// 결과: 구역 4개, 각 구역에 menuDetailsList 의 인덱스 목록
export const toSectionIndexes = (details: BoardDetail[]): number[][] => {
  const sections: number[][] = [[], [], [], []];
  let section = 0;
  details.forEach((detail, index) => {
    // 짝수 구역 = 메인, 홀수 구역 = 사이드. 종류가 바뀌면 다음 구역으로 넘어간다
    while (section < 3 && isMain(detail) !== (section % 2 === 0)) {
      section += 1;
    }
    sections[section].push(index);
  });
  return sections;
};

export const toSections = <T extends BoardDetail>(details: T[]): T[][] =>
  toSectionIndexes(details).map((indexes) => indexes.map((i) => details[i]));
