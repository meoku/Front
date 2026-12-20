import type { TemplateContent, TemplateDay } from '../type/restaurant';

export const DAY_NAMES = ['월요일', '화요일', '수요일', '목요일', '금요일', '토요일', '일요일'];
export const dayName = (dayOfWeek: number) => DAY_NAMES[dayOfWeek - 1];

export interface TemplateError {
  dayOfWeek: number;
  mealName: string;
  /** 없으면 식사 전체에 대한 오류 */
  cornerIndex?: number;
  message: string;
}

/** 화면은 늘 월~일 순서로 보여준다 */
export const sortDays = (days: TemplateDay[]) =>
  [...days].sort((a, b) => a.dayOfWeek - b.dayOfWeek);

/** 마지막 요일 다음으로 아직 없는 요일. 일요일 다음은 월요일, 7개가 다 있으면 null */
export const nextDayOfWeek = (days: TemplateDay[]): number | null => {
  const last = days[days.length - 1].dayOfWeek;
  for (let step = 1; step < 7; step++) {
    const candidate = ((last - 1 + step) % 7) + 1;
    if (!days.some((day) => day.dayOfWeek === candidate)) return candidate;
  }
  return null;
};

export const trimContent = (content: TemplateContent): TemplateContent => ({
  ...content,
  days: content.days.map((day) => ({
    ...day,
    corners: day.corners.map((corner) => ({ ...corner, cornerName: corner.cornerName.trim() })),
  })),
});

/** 이 화면에서 만들 수 있는 잘못만 본다. 나머지 규칙은 서버가 검사한다 */
export const validateTemplate = ({ meals, days }: TemplateContent): TemplateError[] =>
  days.flatMap(({ dayOfWeek, corners }) => [
    ...corners.flatMap(({ mealName, cornerName }, cornerIndex) =>
      cornerName.trim()
        ? []
        : [{ dayOfWeek, mealName, cornerIndex, message: '코너 이름을 적어 주세요.' }],
    ),
    ...meals.flatMap((mealName) => {
      const inMeal = corners.filter((corner) => corner.mealName === mealName);
      return inMeal.length > 0 && inMeal.every((corner) => corner.mainMealYn === 'N')
        ? [{ dayOfWeek, mealName, message: '메인 코너가 1개 이상 있어야 해요.' }]
        : [];
    }),
  ]);
