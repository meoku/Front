// 메뉴 등록 화면의 한 주: 등록한 날은 저장된 내용, 등록 안 한 날은 템플릿에서 빈칸을 깐다.
import type { adminMenu, adminMenuDetails, bridgeData } from '../type/type';
import type { RestaurantTemplate } from '../type/restaurant';
import { toSectionIndexes } from './menuSections';
import { formatDate } from './dateUtils';
import {
  cornerOrder,
  dayName,
  defaultLines,
  DraftCorner,
  DraftMeal,
  fillMissingMeals,
  MENU_NAME_MAX,
  NAME_MAX,
  RemovedLine,
} from './template';

/** date 가 속한 주의 월~일 'YYYY-MM-DD' 7개 */
export const weekDates = (date: Date): string[] => {
  const monday = new Date(date);
  monday.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(monday);
    day.setDate(monday.getDate() + i);
    return formatDate(day);
  });
};

/** 'YYYY-MM-DD' → 1(월)~7(일) */
export const dayOfWeekOf = (menuDate: string) => {
  const [y, m, d] = menuDate.split('-').map(Number);
  return ((new Date(y, m - 1, d).getDay() + 6) % 7) + 1;
};

/** InputMenu 머리에 쓰는 [요일 이름, 일] */
export const dayLabelOf = (menuDate: string): [string, number] => [
  dayName(dayOfWeekOf(menuDate)),
  Number(menuDate.slice(8, 10)),
];

const blankRow = (index: number): bridgeData => ({
  bridgeId: null,
  mainMenuYn: index === 0 ? 'Y' : 'N',
  menuDetailsId: null,
  menuItemId: null,
  menuItemName: '',
  submenuDetails: null,
  submenuItem: null,
});

/** 빈 코너. 빈 줄은 이 함수 한 곳에서 템플릿의 메뉴 개수만큼 만든다 */
export const blankCorner = (
  mealName: string,
  mealOrder: number,
  menuDetailsName: string,
  isMain: boolean,
  lineCount = defaultLines(isMain ? 'Y' : 'N').length,
): adminMenuDetails => ({
  menuDetailsId: null,
  dailyMenuId: null,
  dailyMenuDate: null,
  dailyMenuCategory: null,
  menuDetailsImgUrl: null,
  menuDetailsName,
  mainMealYn: isMain ? 'Y' : 'N',
  mealName,
  mealOrder,
  subBridgeList: Array.from({ length: lineCount }, (_, i) => blankRow(i)),
});

/** 템플릿의 그 요일 코너로 빈 하루를 만든다. 그 요일이 템플릿에 없으면 null */
export const templateDay = (menuDate: string, template: RestaurantTemplate): adminMenu | null => {
  const day = template.content.days.find(({ dayOfWeek }) => dayOfWeek === dayOfWeekOf(menuDate));
  if (!day) return null;
  const { meals } = template.content;
  return {
    dailyMenuId: null,
    menuDate,
    holidayFg: 'N',
    restaurantOpenFg: 'Y',
    menuDetailsList: day.corners.map((corner) =>
      blankCorner(
        corner.mealName,
        meals.indexOf(corner.mealName) + 1,
        corner.cornerName,
        corner.mainMealYn === 'Y',
        corner.menuCount,
      ),
    ),
  };
};

// 식사 이름이 없는 옛 식단·사진 인식 결과는 메인·사이드가 바뀌는 지점으로 점심·저녁을 나눠 채운다
const fillMeals = (details: adminMenuDetails[]): adminMenuDetails[] => {
  if (details.every((detail) => detail.mealName)) return details;
  const sections = toSectionIndexes(details);
  return details.map((detail, index) => {
    if (detail.mealName) return detail;
    const lunch = sections[0].includes(index) || sections[1].includes(index);
    return { ...detail, mealName: lunch ? '점심' : '저녁', mealOrder: lunch ? 1 : 2 };
  });
};

export const normalizeDay = (day: adminMenu): adminMenu =>
  day.menuDetailsList ? { ...day, menuDetailsList: fillMeals(day.menuDetailsList) } : day;

/**
 * 화면에 깔 한 주. 템플릿의 운영 요일 + 운영 요일이 아니어도 등록한 날(BR-MENU-0013).
 * 등록한 날은 저장된 내용 그대로, 나머지는 템플릿의 빈칸.
 */
/**
 * 그 주의 식사 이름 (audit 81). 등록한 날이 있으면 등록된 식사 이름을 쓰고, 템플릿 식사와는 차례로 짝짓는다
 * (템플릿 첫째 ↔ 등록 첫째). 템플릿 식사가 더 많으면 남는 것은 템플릿 이름 그대로, 등록된 식사가 더 많으면 뒤에 붙는다.
 * 등록한 날이 없으면 템플릿 이름 그대로
 */
export const weekMealNames = (saved: adminMenu[], templateMeals: string[]): string[] => {
  const order = new Map<string, number>();
  saved.forEach(({ menuDetailsList }) =>
    fillMeals(menuDetailsList ?? []).forEach(({ mealName, mealOrder }) => {
      const name = mealName ?? '';
      order.set(name, Math.min(order.get(name) ?? Infinity, mealOrder ?? Infinity));
    }),
  );
  const registered = [...order.keys()].sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0));
  const names = [...templateMeals];
  const taken = new Set<number>();
  // 1. 같은 이름끼리 먼저 짝짓는다 (저녁만 등록한 날의 저녁은 템플릿 저녁 자리)
  const rest = registered.filter((name) => {
    const at = templateMeals.indexOf(name);
    if (at < 0 || taken.has(at)) return true;
    taken.add(at);
    return false;
  });
  // 2. 남은 것은 등록된 식사 번호(mealOrder = 그 주 식사 번호)의 자리, 그 자리도 차 있으면 빈 자리 차례로
  rest.forEach((name) => {
    const byOrder = (order.get(name) ?? 0) - 1;
    const at =
      byOrder >= 0 && byOrder < names.length && !taken.has(byOrder)
        ? byOrder
        : names.findIndex((_, i) => !taken.has(i));
    if (at < 0) names.push(name);
    else {
      names[at] = name;
      taken.add(at);
    }
  });
  // 3. 한 주 안에서 식사 이름이 겹치지 않게 한다
  return [...new Set(names)];
};

/**
 * 화면에 깔 한 주. 템플릿의 운영 요일 + 운영 요일이 아니어도 등록한 날(BR-MENU-0013).
 * 등록한 날은 저장된 내용 그대로, 나머지는 템플릿의 빈칸(식사 이름은 그 주 이름으로 맞춘다).
 */
export const buildWeek = (
  date: Date,
  saved: adminMenu[],
  template: RestaurantTemplate,
): adminMenu[] => {
  const names = weekMealNames(saved, template.content.meals);
  const rename = (name?: string | null) =>
    names[template.content.meals.indexOf(name ?? '')] ?? name;
  return weekDates(date).flatMap((menuDate) => {
    const registered = saved.find((day) => day.menuDate === menuDate);
    // 조회 캐시의 객체를 화면 상태로 넘기지 않는다. 화면에서 고쳐도 캐시와 비교 기준이 그대로 남게 복사한다
    if (registered) return [normalizeDay(structuredClone(registered))];
    const day = templateDay(menuDate, template);
    if (!day) return [];
    return [
      {
        ...day,
        menuDetailsList: day.menuDetailsList?.map((detail) => ({
          ...detail,
          mealName: rename(detail.mealName),
        })),
      },
    ];
  });
};

export interface DayMeal {
  name: string;
  /** menuDetailsList 안의 번호 */
  indexes: number[];
}

/** 그날 있는 식사(순서대로)와 템플릿에는 있지만 그날 뺀 식사 */
export const dayMeals = (details: adminMenuDetails[], templateMeals: string[]) => {
  const present: DayMeal[] = [];
  details.forEach((detail, index) => {
    const name = detail.mealName ?? '';
    const meal = present.find((other) => other.name === name);
    if (meal) meal.indexes.push(index);
    else present.push({ name, indexes: [index] });
  });
  const orderOf = (meal: DayMeal) => details[meal.indexes[0]].mealOrder ?? 0;
  present.sort((a, b) => orderOf(a) - orderOf(b));
  const absent = templateMeals.filter((name) => !present.some((meal) => meal.name === name));
  return { present, absent };
};

const hasText = (value?: string | null) => Boolean(value?.trim());

/** 아직 못 올린 사진은 menuDetailsImgUrl 에 이 말머리와 임의 값으로 둔다 */
export const PENDING_PHOTO = 'pending:';

/** 못 올린 사진이나 메뉴 없는 사진이 있는 첫 코너. 말없이 빠지지 않게 다른 검사보다 먼저 본다 */
const findPhotoError = (week: adminMenu[]) => {
  for (const { menuDate, holidayFg, menuDetailsList } of week) {
    if (holidayFg === 'Y') continue;
    for (const [cornerAt, detail] of (menuDetailsList ?? []).entries()) {
      if (!detail.menuDetailsImgUrl) continue;
      const name =
        [detail.mealName?.trim(), detail.menuDetailsName?.trim()].filter(Boolean).join(' ') ||
        '코너';
      if (detail.menuDetailsImgUrl.startsWith(PENDING_PHOTO))
        return {
          error: `${dayLabelOf(menuDate)[0]} ${name} 사진을 다시 올리거나 삭제해 주세요.`,
          menuDate,
          cornerAt,
        };
      if (!detail.subBridgeList.some((row) => hasText(row.menuItemName))) {
        return {
          error: `${dayLabelOf(menuDate)[0]} ${name} 메뉴를 적어 주세요.`,
          menuDate,
          cornerAt,
        };
      }
    }
  }
  return null;
};

/**
 * 보낼 식단과 막을 이유. 메뉴를 하나도 안 적은 날은 보내지 않는다.
 * 일부만 적은 날은 지금 규칙(BR-MENU-07): 칸마다 이름과 메뉴 1줄 이상.
 * cornerAt 은 막힌 코너가 그날 menuDetailsList 의 몇째인지. 하루 전체의 문제면 없다
 */
export const toUploadPayload = (
  week: adminMenu[],
  registeredDates: string[] = [],
): { payload: adminMenu[]; error: string | null; menuDate?: string; cornerAt?: number } => {
  const photoError = findPhotoError(week);
  if (photoError) return { payload: [], ...photoError };
  const payload: adminMenu[] = [];
  for (const day of week) {
    const [, m, d] = day.menuDate.split('-').map(Number);
    const label = `${m}월 ${d}일`;
    if (day.holidayFg === 'Y') {
      payload.push({ ...day, menuDetailsList: [] });
      continue;
    }
    const details = day.menuDetailsList ?? [];
    if (!details.some((detail) => detail.subBridgeList.some((row) => hasText(row.menuItemName)))) {
      // 등록한 날을 비우면 조용히 빠지거나 되돌아가지 않게 막는다 (audit 73)
      if (registeredDates.includes(day.menuDate)) {
        return {
          payload: [],
          error: `${label} 식단을 삭제하려면 날짜 옆 휴지통을 눌러 주세요.`,
          menuDate: day.menuDate,
        };
      }
      continue;
    }
    // 식사 하나를 통째로 비운 날은 그 식사를 빼고 보낸다 (F0029). 적은 식사 안의 빈 코너는 막는다
    const written = details.filter((detail) =>
      details.some(
        (other) =>
          (other.mealName ?? '') === (detail.mealName ?? '') &&
          other.subBridgeList.some((row) => hasText(row.menuItemName)),
      ),
    );
    for (const detail of written) {
      const cornerAt = details.indexOf(detail);
      const long =
        ((detail.mealName ?? '').trim().length > NAME_MAX && ['식사 이름은', NAME_MAX]) ||
        ((detail.menuDetailsName ?? '').trim().length > NAME_MAX && ['코너 이름은', NAME_MAX]) ||
        (detail.subBridgeList.some(
          (row) => (row.menuItemName ?? '').trim().length > MENU_NAME_MAX,
        ) && ['메뉴 이름은', MENU_NAME_MAX]);
      if (long) {
        return {
          payload: [],
          error: `${label} ${long[0]} ${long[1]}자까지 쓸 수 있어요.`,
          menuDate: day.menuDate,
          cornerAt,
        };
      }
      if (!hasText(detail.menuDetailsName)) {
        return {
          payload: [],
          error: `${label}에 이름이 빈 코너가 있어요. 코너 이름을 적어 주세요.`,
          menuDate: day.menuDate,
          cornerAt,
        };
      }
      if (!detail.subBridgeList.some((row) => hasText(row.menuItemName))) {
        return {
          payload: [],
          error: `${[dayLabelOf(day.menuDate)[0], detail.mealName?.trim(), detail.menuDetailsName?.trim()].filter(Boolean).join(' ')} 메뉴를 적어 주세요.`,
          menuDate: day.menuDate,
          cornerAt,
        };
      }
    }
    payload.push({
      ...day,
      // 식사 번호(mealOrder)는 그 주 식사 목록의 번호 그대로 둔다. 빈 줄은 빼고 이름·스티커 앞뒤 공백을 정리한다
      menuDetailsList: written.map((detail) => ({
        ...detail,
        mealName: (detail.mealName ?? '').trim(),
        menuDetailsName: detail.menuDetailsName?.trim() ?? '',
        dailyMenuCategory: detail.dailyMenuCategory?.trim() || null,
        // 빈 글자는 사진 없음. null 이면 서버가 옛 화면으로 보고 있던 사진을 남긴다
        menuDetailsImgUrl: detail.menuDetailsImgUrl || '',
        subBridgeList: detail.subBridgeList.filter((row) => hasText(row.menuItemName)),
      })),
    });
  }
  return { payload, error: null };
};

export type InputCorner = DraftCorner & {
  detail?: adminMenuDetails;
  /** 마지막으로 지운 줄. 코너를 옮기거나 이름을 바꿔도 [되돌리기]가 이 코너를 찾는다 */
  removed?: RemovedLine;
};

/** 코너의 스티커·사진을 바꾼 결과. 새 코너는 저장된 칸(detail)이 없어 빈 칸부터 만든다 */
export const patchDetail = (
  corner: InputCorner,
  patch: Partial<Pick<adminMenuDetails, 'dailyMenuCategory' | 'menuDetailsImgUrl'>>,
) => ({
  detail: {
    ...(corner.detail ?? blankCorner('', 1, '', corner.mainMealYn === 'Y', 0)),
    ...patch,
  },
});

/** 쉬는 날의 이름. 'C'만 휴무일이다. 'N'은 옛 공휴일이 쓰던 값이라 공휴일로 읽는다 */
export const offName = (restaurantOpenFg?: string | null) =>
  restaurantOpenFg === 'C' ? '휴무일' : '공휴일';

/** 화면에서 고치는 한 날. 코너의 detail 은 저장된 칸(번호·스티커·태그)을 이어 쓰려고 둔다 */
export interface InputDay {
  menuDate: string;
  holiday: boolean;
  /** 휴일 가운데 휴무일. holiday 가 꺼져 있으면 false */
  closed: boolean;
  corners: InputCorner[];
  source: adminMenu;
}

export interface InputWeek {
  meals: DraftMeal[];
  days: InputDay[];
}

/** 식사는 템플릿 차례 다음 그 주에만 있는 식사. 이름·순서는 그 주 모든 날이 같이 쓴다 */
export const toInputWeek = (days: adminMenu[], templateMeals: string[]): InputWeek => {
  const present = days.flatMap(({ menuDetailsList }) =>
    dayMeals(menuDetailsList ?? [], []).present.map(({ name }) => name),
  );
  // 그 주에 쓰는 식사만: 템플릿 차례 다음 그 주에만 있는 식사
  const names = templateMeals.filter((name) => present.includes(name));
  present.forEach((name) => !names.includes(name) && names.push(name));
  return inputWeekOf(
    days,
    names.map((name, id) => ({ id, name })),
    ({ mealName }) => names.indexOf(mealName ?? ''),
  );
};

const inputWeekOf = (
  days: adminMenu[],
  meals: DraftMeal[],
  mealIdOf: (detail: adminMenuDetails, menuDate: string) => number,
): InputWeek => ({
  meals,
  // 식사는 그 주 모든 날이 같이 쓴다. 그날 없는 식사는 가까운 날의 코너를 빈 줄로 채운다 (audit 77)
  days: fillMissingMeals(
    meals,
    days.map((day) => ({
      menuDate: day.menuDate,
      holiday: day.holidayFg === 'Y',
      closed: day.holidayFg === 'Y' && day.restaurantOpenFg === 'C',
      source: day,
      corners: (day.menuDetailsList ?? []).map((detail) => ({
        mealId: mealIdOf(detail, day.menuDate),
        cornerName: detail.menuDetailsName ?? '',
        mainMealYn: detail.mainMealYn === 'N' ? 'N' : 'Y',
        lines: detail.subBridgeList.map(({ menuItemName }) => menuItemName?.trim() ?? ''),
        lineData: detail.subBridgeList,
        detail,
      })),
    })),
  ),
});

/** 서버 모양으로. 식사 차례대로 메인 → 사이드, 식사 번호는 그날 있는 식사 차례 */
export const fromInputDay = (day: InputDay, meals: DraftMeal[]): adminMenu => {
  const used = meals.filter(({ id }) => day.corners.some(({ mealId }) => mealId === id));
  const { restaurantOpenFg } = day.source;
  return {
    ...day.source,
    holidayFg: day.holiday ? 'Y' : 'N',
    // 휴무일을 풀면 'C'를 남기지 않는다. 그 밖의 값은 받은 그대로
    restaurantOpenFg: day.closed ? 'C' : restaurantOpenFg === 'C' ? 'Y' : restaurantOpenFg,
    // 식사 번호는 그 주 식사 목록의 번호 그대로 보낸다 (F0029, 서버 확인 중)
    menuDetailsList: used.flatMap((meal) => {
      const i = meals.indexOf(meal);
      return cornerOrder(day.corners, meal.id).map(({ corner }) => {
        const base =
          corner.detail ?? blankCorner(meal.name, i + 1, '', corner.mainMealYn === 'Y', 0);
        return {
          ...base,
          mealName: meal.name,
          mealOrder: i + 1,
          menuDetailsName: corner.cornerName,
          mainMealYn: corner.mainMealYn,
          // 줄의 번호·태그는 줄을 따라간다. 새 줄은 빈 정보로 시작한다
          subBridgeList: corner.lines.map((menuItemName, k) => ({
            ...((corner.lineData?.[k] as bridgeData | undefined) ?? blankRow(k)),
            menuItemName,
          })),
        };
      });
    }),
  };
};

/**
 * 템플릿으로 깐 빈 날의 식사를 그 주의 다른 날(others)이 쓰는 이름에 짝짓는다. 그 주에서 뺀 식사는 뺀다.
 * 식사 이름을 바꾼 주에 템플릿의 옛 이름이 식사 하나로 더 생기지 않게 한다
 */
export const matchMeals = (
  blank: adminMenu,
  others: adminMenu[],
  templateMeals: string[],
): adminMenu => {
  const used = others.flatMap(({ menuDetailsList }) =>
    (menuDetailsList ?? []).map(({ mealName }) => mealName ?? ''),
  );
  if (used.length === 0) return blank;
  const names = weekMealNames(others, templateMeals);
  return {
    ...blank,
    menuDetailsList: blank.menuDetailsList
      ?.map((detail) => ({ ...detail, mealName: names[(detail.mealOrder ?? 0) - 1] }))
      .filter(({ mealName }) => used.includes(mealName ?? '')),
  };
};

/**
 * 임시 저장한 날(draftDays)을 서버의 주(buildWeek 결과)에 덮는다. meals 는 임시 저장한 식사 이름 차례.
 * conflicts 는 그사이 다른 사람이 고치거나 등록하거나 지운 날. 적은 내용과 옛 version 을 그대로 두어 서버가 막게 한다
 */
export const restoreDraft = (
  base: adminMenu[],
  draftDays: adminMenu[],
  meals: string[],
): { week: InputWeek; conflicts: string[] } => {
  const isDraft = (menuDate: string) => draftDays.some((day) => day.menuDate === menuDate);
  const days = [...base.filter(({ menuDate }) => !isDraft(menuDate)), ...draftDays].sort((a, b) =>
    a.menuDate.localeCompare(b.menuDate),
  );
  const all = meals.map((name, id) => ({ id, name }));
  // 적던 날은 이름이 아니라 식사 번호로 찾는다. 이름을 아직 안 적은 식사 둘이 하나로 합쳐지지 않게 한다
  const mealIdOf = ({ mealName, mealOrder }: adminMenuDetails, menuDate: string) => {
    const at = (mealOrder ?? 0) - 1;
    if (isDraft(menuDate) && all[at]?.name === (mealName ?? '')) return at;
    const same = all.find(({ name }) => name === (mealName ?? ''));
    if (same) return same.id;
    return all.push({ id: all.length, name: mealName ?? '' }) - 1;
  };
  const used = new Set(
    days.flatMap(({ menuDate, menuDetailsList }) =>
      (menuDetailsList ?? []).map((detail) => mealIdOf(detail, menuDate)),
    ),
  );
  return {
    week: inputWeekOf(
      days,
      all.filter(({ id }) => used.has(id)),
      mealIdOf,
    ),
    // 등록 안 한 날은 version 이 없어 등록·삭제도 같은 비교로 잡힌다
    conflicts: draftDays
      .filter((day) => day.version !== base.find((d) => d.menuDate === day.menuDate)?.version)
      .map(({ menuDate }) => menuDate),
  };
};
