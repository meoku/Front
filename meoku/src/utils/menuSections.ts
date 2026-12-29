// 하루 식단(menuDetailsList)을 화면 구역으로 나눈다.
// 코너마다 식사 이름(mealName)이 있으면 식사 순서(mealOrder)대로 첫 식사 = 점심, 둘째 = 저녁 구역이고
// 그 안에서 mainMealYn 으로 메인·사이드를 나눈다.
// 식사 이름이 없는 옛 데이터는 저장 순서 [점심 메인…, 점심 사이드…, 석식 메인…, 석식 사이드…] 에서
// Y/N 이 바뀌는 지점을 구역 경계로 본다.

export interface BoardItem {
  menuItemName?: string | null;
  menuItemId?: number | string | null;
}

export interface BoardDetail {
  menuDetailsName: string | null;
  mainMealYn?: string | null;
  mealName?: string | null;
  mealOrder?: number | null;
  dailyMenuCategory?: string | null; // 스티커 문구
  menuDetailsImgUrl?: string | null; // 코너 사진의 전체 주소
  subBridgeList: BoardItem[];
}

export const SECTION = { LUNCH_MAIN: 0, LUNCH_SIDE: 1, DINNER_MAIN: 2, DINNER_SIDE: 3 } as const;

// mainMealYn 이 비어 있는 예전 데이터용 대비: Plus·샐러드는 사이드로 본다
const isMain = (detail: BoardDetail) =>
  detail.mainMealYn
    ? detail.mainMealYn === 'Y'
    : !/plus|샐러드/i.test(detail.menuDetailsName ?? '');

// 결과: 구역 4개, 각 구역에 menuDetailsList 의 인덱스 목록
export const isMainCorner = (detail: BoardDetail) => isMain(detail);

export const toSectionIndexes = (details: BoardDetail[]): number[][] => {
  const sections: number[][] = [[], [], [], []];
  if (details.length > 0 && details.every((detail) => detail.mealName)) {
    const orderOf = (name: string) =>
      Math.min(...details.filter((d) => d.mealName === name).map((d) => d.mealOrder ?? 0));
    const meals = [...new Set(details.map((detail) => detail.mealName as string))].sort(
      (a, b) => orderOf(a) - orderOf(b),
    );
    details.forEach((detail, index) => {
      // shortcut: 세 번째 식사부터는 저녁 구역에 같이 그린다. 식사 수만큼 행을 그리는 Slice 4 에서 바꾼다
      const meal = Math.min(meals.indexOf(detail.mealName as string), 1);
      sections[meal * 2 + (isMain(detail) ? 0 : 1)].push(index);
    });
    return sections;
  }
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

export interface MealSection<T> {
  name: string;
  main: T[];
  side: T[];
  /** 관리자가 놓은 차례 그대로 (메인·사이드를 섞을 수 있음, audit 77) */
  all: T[];
}

/**
 * 하루 식단을 식사별 [메인, 사이드]로 나눈다. 식사 순서(mealOrder)대로.
 * 식사 이름이 없는 옛 데이터는 위 구역 규칙으로 점심·저녁에 나눈다.
 */
export const toMealSections = <T extends BoardDetail>(details: T[]): MealSection<T>[] => {
  if (details.length > 0 && details.every((detail) => detail.mealName)) {
    const orderOf = (name: string) =>
      Math.min(...details.filter((d) => d.mealName === name).map((d) => d.mealOrder ?? 0));
    const names = [...new Set(details.map((detail) => detail.mealName as string))].sort(
      (a, b) => orderOf(a) - orderOf(b),
    );
    return names.map((name) => ({
      name,
      main: details.filter((d) => d.mealName === name && isMain(d)),
      side: details.filter((d) => d.mealName === name && !isMain(d)),
      all: details.filter((d) => d.mealName === name),
    }));
  }
  const [lunchMain, lunchSide, dinnerMain, dinnerSide] = toSections(details);
  return [
    { name: '점심', main: lunchMain, side: lunchSide, all: [...lunchMain, ...lunchSide] },
    { name: '저녁', main: dinnerMain, side: dinnerSide, all: [...dinnerMain, ...dinnerSide] },
  ];
};

/** 식단표의 칸 하나. extras 는 그날만 끼어든 코너(특식 등)로, 바로 아래 코너와 한 칸을 쓴다 */
export interface CornerCell<T> {
  detail: T;
  extras: T[];
}

/**
 * 요일마다 코너를 칸으로 묶는다. 그 주에 가장 많이 나온 코너 차례를 기준으로,
 * 기준 코너 앞에 끼어든 코너는 그 코너 칸에 넣어 다른 요일과 줄이 맞게 한다.
 * 기준 코너가 하나라도 없거나 차례가 다른 날은 묶지 않는다.
 */
export const toCornerCells = <T extends BoardDetail>(lists: T[][]): CornerCell<T>[][] => {
  const names = lists.map((list) => list.map((d) => d.menuDetailsName ?? ''));
  const countOf = (key: string) => names.filter((n) => n.join('\n') === key).length;
  // 같은 횟수면 코너가 적은 쪽이 평소 모습이다
  const [base = []] = names
    .filter((n) => n.length > 0)
    .sort((a, b) => countOf(b.join('\n')) - countOf(a.join('\n')) || a.length - b.length);
  return lists.map((list) => {
    const plain = list.map((detail) => ({ detail, extras: [] as T[] }));
    if (list.length <= base.length) return plain;
    const cells: CornerCell<T>[] = [];
    let waiting: T[] = [];
    list.forEach((detail) => {
      const next = base[cells.length];
      if (next !== undefined && (detail.menuDetailsName ?? '') !== next) {
        waiting.push(detail);
        return;
      }
      cells.push({ detail, extras: waiting });
      waiting = [];
    });
    return waiting.length > 0 ? plain : cells;
  });
};
