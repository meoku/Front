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
}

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
    corners: corners.map(({ mealName, cornerName, mainMealYn }) => ({
      mealId: meals.indexOf(mealName),
      cornerName,
      mainMealYn,
    })),
  })),
});

/** 서버에 보낼 모양. 이름 앞뒤 공백을 지운다 */
export const toContent = ({ meals, days }: TemplateDraft): TemplateContent => ({
  meals: meals.map(({ name }) => name.trim()),
  days: days.map(({ dayOfWeek, corners }) => ({
    dayOfWeek,
    corners: corners.map(({ mealId, cornerName, mainMealYn }) => ({
      mealName: meals.find(({ id }) => id === mealId)?.name.trim() ?? '',
      cornerName: cornerName.trim(),
      mainMealYn,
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
});

/** 새 식사는 모든 요일에 빈 메인 코너 1개로 들어간다 */
export const addMeal = ({ meals, days }: TemplateDraft): TemplateDraft => {
  const id = Math.max(-1, ...meals.map((meal) => meal.id)) + 1;
  return {
    meals: [...meals, { id, name: '' }],
    days: days.map((day) => ({ ...day, corners: [...day.corners, blankMainCorner(id)] })),
  };
};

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

/** 이 화면에서 만들 수 있는 잘못만 본다. 나머지 규칙은 서버가 검사한다 */
export const validateTemplate = ({ meals, days }: TemplateDraft): TemplateError[] => [
  ...meals.flatMap(({ id, name }, index): TemplateError[] => {
    if (!name.trim()) return [{ mealId: id, message: '식사 이름을 적어 주세요.' }];
    return meals.findIndex((meal) => meal.name.trim() === name.trim()) < index
      ? [{ mealId: id, message: '같은 식사 이름이 있어요.' }]
      : [];
  }),
  ...days.flatMap(({ dayOfWeek, corners }): TemplateError[] => [
    ...(corners.length === 0
      ? [{ dayOfWeek, message: '요일마다 식사가 1개 이상 있어야 해요.' }]
      : []),
    ...corners.flatMap(({ mealId, cornerName }, cornerIndex) =>
      cornerName.trim()
        ? []
        : [{ dayOfWeek, mealId, cornerIndex, message: '코너 이름을 적어 주세요.' }],
    ),
    ...meals.flatMap(({ id }) => {
      const inMeal = corners.filter((corner) => corner.mealId === id);
      return inMeal.length > 0 && inMeal.every((corner) => corner.mainMealYn === 'N')
        ? [{ dayOfWeek, mealId: id, message: '메인 코너가 1개 이상 있어야 해요.' }]
        : [];
    }),
  ]),
];
