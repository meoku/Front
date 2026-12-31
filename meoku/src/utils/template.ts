import type { RestaurantTemplate, TemplateContent } from '../type/restaurant';

export const DAY_NAMES = ['월요일', '화요일', '수요일', '목요일', '금요일', '토요일', '일요일'];
export const dayName = (dayOfWeek: number) => DAY_NAMES[dayOfWeek - 1];

// 편집 중에는 식사를 이름 대신 번호로 잇는다. 이름을 고치는 도중 다른 식사와 잠깐 같아져도 코너가 섞이지 않는다
export interface DraftMeal {
  id: number;
  name: string;
}

export interface DraftCorner {
  mealId: number;
  cornerName: string;
  mainMealYn: 'Y' | 'N';
  /** 메뉴 줄. 템플릿은 빈 글자이고 줄 수가 메뉴 개수(menuCount)다 */
  lines: string[];
  /** 줄마다 붙은 원래 정보(메뉴 등록의 저장된 줄). 줄을 빼고 더할 때 같이 따라간다 */
  lineData?: unknown[];
}

export const MAX_LINES = 20;
/** 서버와 같은 기본 줄 수 */
export const defaultLines = (mainMealYn: 'Y' | 'N') =>
  Array<string>(mainMealYn === 'Y' ? 5 : 2).fill('');

type CornerLines = Pick<DraftCorner, 'lines' | 'lineData'>;

/** 줄을 고치고 더하고 뺀 결과. 줄에 붙은 정보(lineData)가 어긋나지 않게 늘 둘을 함께 돌려준다 */
export const setLine = ({ lines, lineData }: CornerLines, at: number, text: string) => ({
  lines: lines.map((line, i) => (i === at ? text : line)),
  lineData,
});

/** 맨 끝에 빈 줄. 20줄이면 그대로 */
export const addLine = ({ lines, lineData }: CornerLines): CornerLines =>
  lines.length >= MAX_LINES
    ? { lines, lineData }
    : { lines: [...lines, ''], lineData: lineData && [...lineData, undefined] };

/** 한 줄 남으면 그대로 */
export const removeLine = ({ lines, lineData }: CornerLines, at: number): CornerLines =>
  lines.length <= 1
    ? { lines, lineData }
    : {
        lines: lines.filter((_, i) => i !== at),
        lineData: lineData?.filter((_, i) => i !== at),
      };

export interface RemovedLine {
  id: number;
  at: number;
  text: string;
  data: unknown;
}

/** 지운 줄을 그 자리에. 그사이 줄이 줄었으면 맨 끝에 */
export const restoreLine = (
  { lines, lineData }: CornerLines,
  { at, text, data }: Omit<RemovedLine, 'id'>,
): CornerLines => ({
  lines: [...lines.slice(0, at), text, ...lines.slice(at)],
  lineData: lineData && [...lineData.slice(0, at), data, ...lineData.slice(at)],
});

export interface DraftDay {
  dayOfWeek: number;
  corners: DraftCorner[];
}

export interface TemplateDraft {
  meals: DraftMeal[];
  days: DraftDay[];
}

export interface TemplateError {
  /** 없으면 식사 줄의 오류 */
  dayOfWeek?: number;
  /** 없으면 요일 전체에 대한 오류 */
  mealId?: number;
  /** 없으면 식사 전체에 대한 오류 */
  cornerIndex?: number;
  message: string;
}

/** 화면은 늘 월~일 순서로 보여준다 */
export const sortDays = <T extends { dayOfWeek: number }>(days: T[]) =>
  [...days].sort((a, b) => a.dayOfWeek - b.dayOfWeek);

/** 서버 목록과 같은 순서: 기본이 맨 앞, 나머지는 번호순 */
export const sortTemplates = (templates: RestaurantTemplate[]) =>
  [...templates].sort(
    (a, b) =>
      Number(b.defaultYn === 'Y') - Number(a.defaultYn === 'Y') || a.templateId - b.templateId,
  );

export const toDraft = ({ meals, days }: TemplateContent): TemplateDraft => ({
  meals: meals.map((name, id) => ({ id, name })),
  days: sortDays(days).map(({ dayOfWeek, corners }) => ({
    dayOfWeek,
    corners: corners.map(({ mealName, cornerName, mainMealYn, menuCount }) => ({
      mealId: meals.indexOf(mealName),
      cornerName,
      mainMealYn,
      lines: menuCount ? Array<string>(menuCount).fill('') : defaultLines(mainMealYn),
    })),
  })),
});

/** 서버에 보낼 모양. 이름 앞뒤 공백을 지우고, 모든 요일에서 뺀 식사는 뺀다 */
export const toContent = ({ meals, days }: TemplateDraft): TemplateContent => ({
  meals: meals
    .filter(({ id }) => days.some(({ corners }) => corners.some(({ mealId }) => mealId === id)))
    .map(({ name }) => name.trim()),
  days: days.map(({ dayOfWeek, corners }) => ({
    dayOfWeek,
    corners: corners.map(({ mealId, cornerName, mainMealYn, lines }) => ({
      mealName: meals.find(({ id }) => id === mealId)?.name.trim() ?? '',
      cornerName: cornerName.trim(),
      mainMealYn,
      menuCount: lines.length,
    })),
  })),
});

/** 마지막 요일 다음으로 아직 없는 요일. 일요일 다음은 월요일, 7개가 다 있으면 null */
export const nextDayOfWeek = (days: { dayOfWeek: number }[]): number | null => {
  const last = days[days.length - 1].dayOfWeek;
  for (let step = 1; step < 7; step++) {
    const candidate = ((last - 1 + step) % 7) + 1;
    if (!days.some((day) => day.dayOfWeek === candidate)) return candidate;
  }
  return null;
};

export const blankMainCorner = (mealId: number): DraftCorner => ({
  mealId,
  cornerName: '',
  mainMealYn: 'Y',
  lines: defaultLines('Y'),
});

/** 한 식사의 코너. 관리자가 놓은 배열 차례 그대로다(메인·사이드를 다시 정렬하지 않음, audit 77) */
export const cornerOrder = <T extends DraftCorner>(corners: T[], mealId: number) =>
  corners
    .map((corner, index) => ({ corner, index }))
    .filter(({ corner }) => corner.mealId === mealId);

/** 그 식사가 있는 가장 가까운 앞 요일(없으면 뒤 요일)의 코너를 빈 줄로 복사한다 */
const mealCornersFrom = (days: { corners: DraftCorner[] }[], dayIndex: number, mealId: number) => {
  const order = [...days.slice(0, dayIndex).reverse(), ...days.slice(dayIndex + 1)];
  const source = order.find(({ corners }) => corners.some((corner) => corner.mealId === mealId));
  const copied = source?.corners.filter((corner) => corner.mealId === mealId) ?? [];
  return copied.length > 0
    ? copied.map(({ mealId: id, cornerName, mainMealYn, lines }) => ({
        mealId: id,
        cornerName,
        mainMealYn,
        lines: lines.map(() => ''),
      }))
    : [blankMainCorner(mealId)];
};

/**
 * 식사는 모든 요일이 같이 쓴다(audit 77). 요일마다 식사가 다른 예전 데이터를 불러오면
 * 빠진 요일에 가까운 요일의 그 식사 코너를 빈 줄로 채운다
 */
export const fillMissingMeals = <D extends { corners: DraftCorner[] }>(
  meals: DraftMeal[],
  days: D[],
): D[] =>
  days.map((day, i) => {
    const missing = meals.filter(({ id }) => !day.corners.some(({ mealId }) => mealId === id));
    if (missing.length === 0) return day;
    return {
      ...day,
      corners: [...day.corners, ...missing.flatMap(({ id }) => mealCornersFrom(days, i, id))],
    };
  });

/** 새 식사는 모든 요일에 빈 메인 코너 1개로 들어간다 */
export const addMeal = <D extends { corners: DraftCorner[] }>({
  meals,
  days,
}: {
  meals: DraftMeal[];
  days: D[];
}): { meals: DraftMeal[]; days: D[] } => {
  const id = Math.max(-1, ...meals.map((meal) => meal.id)) + 1;
  return {
    meals: [...meals, { id, name: '' }],
    days: days.map((day) => ({ ...day, corners: [...day.corners, blankMainCorner(id)] })),
  };
};

/** 식사는 모든 요일에서 같이 빠진다 (audit 77) */
export const removeMealEverywhere = <D extends { corners: DraftCorner[] }>(
  { meals, days }: { meals: DraftMeal[]; days: D[] },
  mealId: number,
): { meals: DraftMeal[]; days: D[] } => ({
  meals: meals.filter(({ id }) => id !== mealId),
  days: days.map((day) => ({
    ...day,
    corners: day.corners.filter((corner) => corner.mealId !== mealId),
  })),
});

export const removeMeal = ({ meals, days }: TemplateDraft, mealId: number): TemplateDraft => ({
  meals: meals.filter(({ id }) => id !== mealId),
  days: days.map((day) => ({
    ...day,
    corners: day.corners.filter((corner) => corner.mealId !== mealId),
  })),
});

export const moveItem = <T>(list: T[], from: number, to: number): T[] => {
  const rest = list.filter((_, i) => i !== from);
  return [...rest.slice(0, to), list[from], ...rest.slice(to)];
};

/** 식사·코너 이름과 스티커 문구, 메뉴 이름의 글자 수 (DB 칸 크기와 같다) */
export const NAME_MAX = 20;
export const MENU_NAME_MAX = 50;
export const TEMPLATE_NAME_MAX = 30;

/** 이 화면에서 만들 수 있는 잘못만 본다. 나머지 규칙은 서버가 검사한다 */
export const validateTemplate = ({ meals: allMeals, days }: TemplateDraft): TemplateError[] => {
  // 모든 요일에서 뺀 식사는 저장할 때 빠지므로 보지 않는다
  const meals = allMeals.filter(({ id }) =>
    days.some(({ corners }) => corners.some(({ mealId }) => mealId === id)),
  );
  return validateUsed(meals, days);
};

const validateUsed = (meals: DraftMeal[], days: DraftDay[]): TemplateError[] => [
  ...meals.flatMap(({ id, name }, index): TemplateError[] => {
    if (!name.trim()) return [{ mealId: id, message: '식사 이름을 적어 주세요.' }];
    if (name.trim().length > NAME_MAX)
      return [{ mealId: id, message: `식사 이름은 ${NAME_MAX}자까지 쓸 수 있어요.` }];
    return meals.findIndex((meal) => meal.name.trim() === name.trim()) < index
      ? [{ mealId: id, message: '같은 식사 이름이 있어요.' }]
      : [];
  }),
  ...days.flatMap(({ dayOfWeek, corners }): TemplateError[] => [
    ...(corners.length === 0
      ? [{ dayOfWeek, message: '요일마다 식사가 1개 이상 있어야 해요.' }]
      : []),
    ...corners.flatMap(({ mealId, cornerName }, cornerIndex) => {
      const { length } = cornerName.trim();
      if (length > 0 && length <= NAME_MAX) return [];
      const message = length
        ? `코너 이름은 ${NAME_MAX}자까지 쓸 수 있어요.`
        : '코너 이름을 적어 주세요.';
      return [{ dayOfWeek, mealId, cornerIndex, message }];
    }),
    ...meals.flatMap(({ id }) => {
      const inMeal = corners.filter((corner) => corner.mealId === id);
      return inMeal.length > 0 && inMeal.every((corner) => corner.mainMealYn === 'N')
        ? [{ dayOfWeek, mealId: id, message: '메인 코너가 1개 이상 있어야 해요.' }]
        : [];
    }),
  ]),
];
