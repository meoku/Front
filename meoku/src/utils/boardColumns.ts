// 이용자 식단표의 열(요일)과 행(식사). PC·모바일이 같이 쓴다.
import type { TemplateContent } from '../type/restaurant';
import { formatDate } from './dateUtils';
import { BoardDetail, isMainCorner, toCornerCells, toMealSections } from './menuSections';
import { weekDates } from './menuWeek';
import { dayName } from './template';

export interface BoardColumn {
  /** YYYY-MM-DD */
  iso: string;
  dayWeek: string;
  day: number;
  isToday: boolean;
  /** 템플릿상 그 요일에 운영하는 식사. 템플릿에 없는 요일이면 [] */
  meals: string[];
}

/**
 * 템플릿의 운영 요일 + 운영 요일이 아니어도 식단이 등록된 날(BR-MENU-0013).
 * 템플릿이 없으면 지금처럼 월~금.
 */
export const boardColumns = (
  date: Date,
  template: TemplateContent | null | undefined,
  menus: { menuDate?: string | null }[],
): BoardColumn[] => {
  const today = formatDate(new Date());
  return weekDates(date).flatMap((iso, i) => {
    const dayOfWeek = i + 1;
    const templateDay = template?.days.find((d) => d.dayOfWeek === dayOfWeek);
    const operating = template ? Boolean(templateDay) : dayOfWeek <= 5;
    const registered = menus.some((menu) => menu.menuDate?.slice(0, 10) === iso);
    if (!operating && !registered) return [];
    return [
      {
        iso,
        dayWeek: dayName(dayOfWeek),
        day: Number(iso.slice(8, 10)),
        isToday: iso === today,
        meals: template
          ? [...new Set((templateDay?.corners ?? []).map((c) => c.mealName))]
          : ['점심', '저녁'],
      },
    ];
  });
};

/**
 * 식단표 행: 그 주에 쓰는 식사만. 등록 안 한 날이 있으면 그날 깔릴 템플릿 식사,
 * 그리고 등록한 날의 식사(식사 순서대로). 그 주만 식사 이름을 바꾸면 빈 행이 생기지 않게 한다
 */
export const weekMeals = (
  template: TemplateContent | null | undefined,
  days: { menuDetailsList?: BoardDetail[] }[],
): string[] => {
  const used: string[] = [];
  days.forEach((day) =>
    toMealSections(day.menuDetailsList ?? []).forEach(({ name, main, side }) => {
      if (main.length + side.length > 0 && !used.includes(name)) used.push(name);
    }),
  );
  const someUnregistered = days.some((day) => (day.menuDetailsList ?? []).length === 0);
  const meals = (template?.meals ?? []).filter((meal) => someUnregistered || used.includes(meal));
  used.forEach((meal) => !meals.includes(meal) && meals.push(meal));
  return meals.length > 0 ? meals : ['점심', '저녁'];
};

/** 그 식사의 메인 칸이 가장 많은 날의 개수 (템플릿과 그 주 식단 중 큰 쪽). 끼어든 특식은 세지 않는다 */
export const maxMainCorners = (
  meal: string,
  template: TemplateContent | null | undefined,
  days: { menuDetailsList?: BoardDetail[] }[],
) =>
  Math.max(
    0,
    ...(template?.days ?? []).map(
      (day) => day.corners.filter((c) => c.mealName === meal && c.mainMealYn === 'Y').length,
    ),
    ...toCornerCells(
      days.map(
        (day) =>
          toMealSections(day.menuDetailsList ?? []).find(({ name }) => name === meal)?.all ?? [],
      ),
    ).map((cells) => cells.filter(({ detail }) => isMainCorner(detail)).length),
  );

/** 열 폭 [확정]: 5일 이하 220, 6일 180, 7일 152 */
export const columnWidth = (count: number) => (count <= 5 ? 220 : count === 6 ? 180 : 152);
