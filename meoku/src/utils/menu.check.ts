// 식단 순수 함수 확인: npm run check. 어디서도 불러오지 않아 빌드에 들어가지 않는다
import assert from 'node:assert/strict';
import type { adminMenu, adminMenuDetails } from '../type/type';
import type { RestaurantTemplate } from '../type/restaurant';
import {
  blankCorner,
  buildWeek,
  fromInputDay,
  InputCorner,
  matchMeals,
  offName,
  patchDetail,
  PENDING_PHOTO,
  restoreDraft,
  toInputWeek,
  toUploadPayload,
} from './menuWeek';
import { bubbleProblem } from './bubble';
import { formatRichText, parseRichText, plainText } from './richText';
import { isVisibleColor } from './textColor';
import { joinPosts, shownCount } from './list';
import { draftToOpen } from './commentDraft';
import { isExpired, parseDraft, parseDraftKey, resumeText } from './menuDraft';
import { centerFrame, frameOf, frameText, moveFrame, withoutFrame, zoomFrame } from './photoFrame';
import { addLine, addMeal, MAX_LINES, removeLine, restoreLine, setLine } from './template';

const MON = '2026-10-05';
const TUE = '2026-10-06';
const PHOTO = 'https://photo.test/1/20261005090000-abc.jpg';

const corner = (
  mealName: string,
  name: string,
  menus: string[],
  patch: Partial<adminMenuDetails> = {},
): adminMenuDetails => {
  const blank = blankCorner(mealName, mealName === '점심' ? 1 : 2, name, true, menus.length);
  return {
    ...blank,
    subBridgeList: blank.subBridgeList.map((row, i) => ({ ...row, menuItemName: menus[i] })),
    ...patch,
  };
};
const day = (menuDate: string, menuDetailsList: adminMenuDetails[], version?: string) =>
  ({
    dailyMenuId: null,
    menuDate,
    holidayFg: 'N',
    restaurantOpenFg: 'Y',
    menuDetailsList,
    ...(version && { version }),
  }) as adminMenu;

const checks: Record<string, () => void> = {
  'BR-MENU-0028 메뉴 한 줄만 고치면 나머지는 그대로': () => {
    const tag = [{ menuTagName: 'NEW', tagEndDate: null }];
    const row = (id: number, menuItemName: string, mainMenuYn: string) => ({
      bridgeId: id,
      mainMenuYn,
      menuDetailsId: 7,
      menuItemId: id + 100,
      menuItemName,
      submenuDetails: null,
      submenuItem: null,
      subMenuTagList: tag,
    });
    const saved = day(
      MON,
      [
        corner('점심', '샐러드', [], {
          menuDetailsId: 7,
          mainMealYn: 'N',
          dailyMenuCategory: '특식',
          menuDetailsImgUrl: PHOTO,
          subBridgeList: [row(1, '샐러드', 'N'), row(2, '빵', 'Y')],
        }),
        corner('점심', '한식', ['밥'], { menuDetailsId: 8 }),
        corner('저녁', '분식', ['김밥'], { menuDetailsId: 9 }),
      ],
      'v1',
    );
    const week = toInputWeek([saved], ['점심', '저녁']);
    const input = week.days[0];
    assert.deepEqual(fromInputDay(input, week.meals), saved);

    const corners = input.corners.map((c, i) => (i === 0 ? { ...c, ...setLine(c, 1, '떡') } : c));
    const expected = structuredClone(saved);
    expected.menuDetailsList![0].subBridgeList[1].menuItemName = '떡';
    const sent = fromInputDay({ ...input, corners }, week.meals);
    assert.deepEqual(sent, expected);

    // 사진이 없으면 빈 글자로 보낸다
    expected.menuDetailsList![1].menuDetailsImgUrl = '';
    expected.menuDetailsList![2].menuDetailsImgUrl = '';
    assert.deepEqual(toUploadPayload([sent], [MON]), { payload: [expected], error: null });
  },

  '쉬는 날의 저장 값: Y+C만 휴무일, 풀면 C를 남기지 않는다': () => {
    const read = (holidayFg: string, restaurantOpenFg: string) => {
      const saved = { ...day(MON, [corner('점심', '한식', ['밥'])]), holidayFg, restaurantOpenFg };
      const week = toInputWeek([saved], ['점심']);
      const input = week.days[0];
      const send = (patch = {}) => fromInputDay({ ...input, ...patch }, week.meals);
      return { input, send };
    };
    (
      [
        ['Y', 'C', true, true],
        ['Y', 'Y', true, false],
        ['Y', 'N', true, false],
        ['Y', '', true, false],
        ['N', 'N', false, false],
        ['N', 'Y', false, false],
      ] as const
    ).forEach(([holidayFg, openFg, holiday, closed]) => {
      const { input, send } = read(holidayFg, openFg);
      assert.deepEqual([input.holiday, input.closed], [holiday, closed]);
      assert.equal(send().restaurantOpenFg, openFg);
    });
    assert.equal(read('Y', 'N').send({ closed: true }).restaurantOpenFg, 'C');
    assert.equal(read('Y', 'C').send({ closed: false }).restaurantOpenFg, 'Y');
    assert.equal(read('Y', 'C').send({ holiday: false, closed: false }).restaurantOpenFg, 'Y');
    assert.deepEqual(['C', 'Y', 'N', ''].map(offName), ['휴무일', '공휴일', '공휴일', '공휴일']);
  },

  '줄을 더하고 빼도 줄 정보가 따라간다': () => {
    const lines = { lines: ['가', '나', '다'], lineData: [1, 2, 3] };
    assert.deepEqual(removeLine(lines, 1), { lines: ['가', '다'], lineData: [1, 3] });
    assert.deepEqual(addLine(lines), {
      lines: ['가', '나', '다', ''],
      lineData: [1, 2, 3, undefined],
    });
    assert.equal(removeLine({ lines: ['가'] }, 0).lines.length, 1);
    assert.equal(addLine({ lines: Array(MAX_LINES).fill('') }).lines.length, MAX_LINES);
  },

  '지운 줄이 줄 정보와 함께 그 자리로 돌아온다': () => {
    const lines = { lines: ['가', '나', '다'], lineData: [1, 2, 3] };
    const removed = { at: 1, text: '나', data: 2 };
    assert.deepEqual(restoreLine(removeLine(lines, 1), removed), lines);
    assert.deepEqual(restoreLine({ lines: ['가'], lineData: undefined }, { ...removed, at: 4 }), {
      lines: ['가', '나'],
      lineData: undefined,
    });
  },

  '저장된 칸이 없는 코너에도 스티커와 사진이 함께 들어간다': () => {
    const fresh: InputCorner = { mealId: 0, cornerName: '한식', mainMealYn: 'N', lines: ['밥'] };
    const stuck = { ...fresh, ...patchDetail(fresh, { dailyMenuCategory: '특식' }) };
    const { detail } = patchDetail(stuck, { menuDetailsImgUrl: PHOTO });
    assert.equal(detail.dailyMenuCategory, '특식');
    assert.equal(detail.menuDetailsImgUrl, PHOTO);
    assert.equal(detail.mainMealYn, 'N');
  },

  'BR-MENU-0026 사진만 있고 메뉴가 없는 코너·식사·하루': () => {
    const photo = { menuDetailsImgUrl: PHOTO };
    const rice = corner('점심', '한식', ['밥']);
    const blocked = (list: adminMenuDetails[], name: string, cornerAt: number) =>
      assert.deepEqual(toUploadPayload([day(TUE, [rice]), day(MON, list)], [MON]), {
        payload: [],
        error: `월요일 ${name} 메뉴를 적어 주세요.`,
        menuDate: MON,
        cornerAt,
      });
    blocked([rice, corner('점심', '양식', [' '], photo)], '점심 양식', 1);
    blocked([rice, corner('저녁', '분식', [''], photo)], '저녁 분식', 1);
    blocked([corner('점심', '한식', [''], photo)], '점심 한식', 0);

    // 공휴일은 보지 않는다
    const holiday = { ...day(MON, [corner('점심', '한식', [''], photo)]), holidayFg: 'Y' };
    assert.equal(toUploadPayload([holiday]).error, null);
  },

  '못 올린 사진이 있으면 다른 검사보다 먼저 막는다': () => {
    const pending = { menuDetailsImgUrl: `${PENDING_PHOTO}abc` };
    const week = [
      day(MON, [corner('점심', '', ['밥'])]),
      day(TUE, [corner('점심', '한식', ['밥'], pending)]),
    ];
    assert.deepEqual(toUploadPayload(week), {
      payload: [],
      error: '화요일 점심 한식 사진을 다시 올리거나 삭제해 주세요.',
      menuDate: TUE,
      cornerAt: 0,
    });
    assert.equal(toUploadPayload(week.slice(0, 1)).cornerAt, 0);
  },

  '임시 저장을 되살리면 적던 그대로: 이름을 안 적은 식사 둘도 따로 남는다': () => {
    const template = {
      content: { meals: ['점심'], days: [] },
    } as unknown as RestaurantTemplate;
    const saved = [MON, TUE].map((date) =>
      day(date, [corner('점심', '한식', ['밥'], { menuDetailsId: 1 })], 'v1'),
    );
    const base = buildWeek(new Date(2026, 9, 5), saved, template);
    // 화면에서 하는 대로: 식사 둘을 더하고 첫째에 메뉴, 사진, 스티커를 넣는다
    let week = addMeal(addMeal(toInputWeek(base, ['점심'])));
    week = {
      ...week,
      days: week.days.map((d) => ({
        ...d,
        corners: d.corners.map((c) =>
          c.mealId === 1
            ? {
                ...c,
                cornerName: '분식',
                lines: ['김밥', '라면'],
                ...patchDetail(c, {
                  menuDetailsImgUrl: `${PENDING_PHOTO}1`,
                  dailyMenuCategory: '특식',
                }),
              }
            : c,
        ),
      })),
    };
    const names = week.meals.map(({ name }) => name);
    assert.deepEqual(names, ['점심', '', '']);
    const written = week.days.map((d) => fromInputDay(d, week.meals));
    const drafts = JSON.parse(JSON.stringify(written)) as adminMenu[];

    // 모든 날을 적었을 때와 한 날만 남았을 때
    const all = restoreDraft(base, drafts, names);
    assert.deepEqual(all.conflicts, []);
    assert.deepEqual(
      all.week.meals.map(({ name }) => name),
      names,
    );
    assert.deepEqual(
      all.week.days.map((d) => fromInputDay(d, all.week.meals)),
      drafts,
    );
    const one = restoreDraft(base, [drafts[0]], names);
    assert.equal(one.week.meals.length, 3);
    assert.deepEqual(fromInputDay(one.week.days[0], one.week.meals), drafts[0]);
    assert.equal(one.week.days[1].corners.filter(({ mealId }) => mealId === 0).length, 1);
  },
  'BR-MENU-0031 임시 저장한 날을 다른 사람이 고침·등록함·지움': () => {
    const template = {
      content: {
        meals: ['점심'],
        days: [1, 2].map((dayOfWeek) => ({
          dayOfWeek,
          corners: [{ mealName: '점심', cornerName: '한식', mainMealYn: 'Y', menuCount: 1 }],
        })),
      },
    } as RestaurantTemplate;
    const server = (menuDate: string, version: string) =>
      day(menuDate, [corner('점심', '한식', ['서버'])], version);
    const mine = (menuDate: string, version?: string) =>
      day(menuDate, [corner('점심', '한식', ['내 것'])], version);
    const restore = (saved: adminMenu[], drafts: adminMenu[]) => {
      const base = buildWeek(new Date(2026, 9, 5), saved, template);
      const { week, conflicts } = restoreDraft(base, drafts, ['점심']);
      return { conflicts, days: week.days.map((d) => fromInputDay(d, week.meals)) };
    };

    const same = restore([server(MON, 'v1'), server(TUE, 'v1')], [mine(MON, 'v1')]);
    assert.deepEqual(same, { conflicts: [], days: [mine(MON, 'v1'), server(TUE, 'v1')] });
    assert.deepEqual(restore([], [mine(MON)]).conflicts, []);

    // 고침 / 등록함 / 지움: 적은 내용과 옛 version 이 그대로 남는다
    const cases: [adminMenu[], adminMenu][] = [
      [[server(MON, 'v2')], mine(MON, 'v1')],
      [[server(MON, 'v1')], mine(MON)],
      [[], mine(MON, 'v1')],
    ];
    cases.forEach(([saved, draft]) => {
      const { conflicts, days } = restore(saved, [draft]);
      assert.deepEqual(conflicts, [MON]);
      assert.deepEqual(days[0], draft);
    });

    // 템플릿에 없는 요일(토)의 등록한 날을 그사이 지웠어도 적은 내용은 남는다
    const sat = mine('2026-10-10', 'v1');
    const gone = restore([], [sat]);
    assert.deepEqual(gone.conflicts, ['2026-10-10']);
    assert.deepEqual(gone.days[2], sat);
  },

  '한 날을 등록하거나 지운 뒤에도 남은 날의 식사 이름과 차례가 그대로': () => {
    const template = {
      content: {
        meals: ['점심', '저녁'],
        days: [1, 2].map((dayOfWeek) => ({
          dayOfWeek,
          corners: ['점심', '저녁'].map((mealName) => ({
            mealName,
            cornerName: '한식',
            mainMealYn: 'Y',
            menuCount: 1,
          })),
        })),
      },
    } as RestaurantTemplate;
    const inOrder = (meals: string[], menus: string[]) =>
      meals.map((name, i) => ({ ...corner(name, '한식', [menus[i]]), mealOrder: i + 1 }));
    // 차례를 바꿈 / 이름을 아직 안 적은 식사 둘을 더함
    [
      ['저녁', '점심'],
      ['점심', '저녁', '', ''],
    ].forEach((meals) => {
      const rest = day(TUE, inOrder(meals, ['가', '나', '다', '라']));
      const registered = day(MON, inOrder(meals.slice(0, 2), ['밥', '국']), 'v1');
      [[registered], []].forEach((saved) => {
        const base = buildWeek(new Date(2026, 9, 5), saved, template);
        const { week } = restoreDraft(base, [rest], meals);
        assert.deepEqual(
          week.meals.map(({ name }) => name),
          meals,
        );
        assert.deepEqual(fromInputDay(week.days[1], week.meals), rest);
      });
    });
  },

  '지운 날을 템플릿으로 다시 깔 때 그 주의 식사에 짝짓는다': () => {
    const blank = day(MON, [corner('점심', '한식', ['']), corner('저녁', '분식', [''])]);
    const cases: [string[], string[]][] = [
      [
        ['런치', '저녁'],
        ['런치', '저녁'],
      ], // 이름을 바꿈
      [
        ['저녁', '점심'],
        ['점심', '저녁'],
      ], // 차례만 바꿈
      [
        ['저녁', '런치'],
        ['런치', '저녁'],
      ], // 이름과 차례를 바꿈
      [
        ['점심', '저녁', '간식'],
        ['점심', '저녁'],
      ], // 더함
      [['저녁'], ['저녁']], // 뺌
    ];
    cases.forEach(([meals, expected]) => {
      const details = meals.map((name, i) => ({
        ...corner(name, '한식', ['밥']),
        mealOrder: i + 1,
      }));
      const rest = day(TUE, details);
      const matched = matchMeals(blank, [rest], ['점심', '저녁']);
      assert.deepEqual(
        matched.menuDetailsList!.map(({ mealName }) => mealName),
        expected,
      );
      const { week } = restoreDraft([matched], [rest], meals);
      assert.deepEqual(
        week.meals.map(({ name }) => name),
        meals,
      );
      assert.deepEqual(fromInputDay(week.days[1], week.meals), rest);
    });
    // 다른 날이 없으면 템플릿 그대로
    assert.equal(matchMeals(blank, [], ['점심', '저녁']), blank);
  },

  'BR-MENU-0030 7일이 되면 지운다': () => {
    const now = Date.now();
    const week = 7 * 24 * 60 * 60 * 1000;
    assert.equal(isExpired(now - week + 1, now), false);
    assert.equal(isExpired(now - week, now), true);
  },

  '임시 저장의 키와 값 읽기': () => {
    assert.deepEqual(parseDraftKey('menuDraft:a:1:b:12:2026-10-05'), {
      userId: 'a:1:b',
      restaurantId: 12,
      monday: MON,
    });
    assert.equal(parseDraftKey('menuDraft:open'), null);
    assert.equal(parseDraft('{'), null);
  },

  'BR-PHOTO-0008 사진은 틀을 벗어나지 않고, 주소에 붙인 자리는 그대로 다시 읽힌다': () => {
    const middle = { x: 0.5, y: 0.5 };
    // 아주 긴 사진까지. 폭 ÷ 높이
    [3 / 4, 4 / 3, 16 / 9, 0.01, 100].forEach((ratio) => {
      const heightOf = ({ w }: { w: number }) => (w * ratio * 3) / 4;
      const start = centerFrame(ratio);
      const filled = [start.w, heightOf(start)];
      assert.ok(Math.abs(Math.max(...filled) - 1) < 1e-9, '처음에는 틀에 꽉 찬다');

      const corner = moveFrame(start, ratio, 9, 9);
      assert.ok(corner.x >= 0 && corner.y >= 0, '왼쪽 위로 넘지 않는다');
      const big = moveFrame(zoomFrame(start, ratio, 99, middle), ratio, -9, -9);
      assert.ok(big.x + big.w <= 1 + 1e-9 && big.y + heightOf(big) <= 1 + 1e-9);

      [start, corner, big, zoomFrame(start, ratio, 1 / 99, middle)].forEach((frame) => {
        const url = `${PHOTO}${frameText(frame)}`;
        // 서버가 받는 모양이고 DB 칸(100자)에 든다
        assert.match(url, /\.jpg#-?\d{1,5},-?\d{1,5},[1-9]\d{0,4}$/);
        assert.equal(frameText(frameOf(url)!), frameText(frame));
        assert.equal(withoutFrame(url), PHOTO);
      });
    });
    // 세로 사진은 전체가 들어올 때까지 줄고 옆이 똑같이 남는다
    const whole = zoomFrame(centerFrame(3 / 4), 3 / 4, 1 / 99, middle);
    assert.ok(Math.abs(whole.x - (1 - whole.w) / 2) < 1e-9 && Math.abs(whole.y) < 1e-9);
    // 손가락이 있던 곳은 키워도 그 자리다
    const at = { x: 0.2, y: 0.7 };
    const before = centerFrame(1);
    const after = zoomFrame(before, 1, 2, at);
    assert.ok(Math.abs(before.x + at.x * before.w - (after.x + at.x * after.w)) < 1e-9);
    assert.equal(frameOf(PHOTO), null);
  },

  '이어서 적기 창의 말': () => {
    const savedAt = new Date(2026, 8, 30, 14, 20).getTime();
    const now = new Date(2026, 9, 1, 9, 0).getTime();
    assert.equal(resumeText(MON, savedAt, now), '10월 1주, 어제 14:20까지 적었어요.');
  },

  '여러 쪽을 이을 때 겹친 글은 앞의 것만': () => {
    const pages = [
      {
        items: [
          { postId: 2, n: 1 },
          { postId: 1, n: 1 },
        ],
      },
      { items: [{ postId: 2, n: 2 }] },
    ];
    assert.deepEqual(joinPosts(pages), pages[0].items);
  },

  '고른 것까지 보이고 보인 수는 줄지 않는다': () => {
    assert.equal(shownCount(20, -1), 20);
    assert.equal(shownCount(20, 19), 20);
    assert.equal(shownCount(20, 20), 21);
    assert.equal(shownCount(40, 3), 40);
  },

  '적던 답글·고치기 칸만 다시 열고, 지워진 댓글은 열지 않는다': () => {
    const comment = (commentId: number, gone = false) => ({
      ...{ parentId: null, nickname: null, restaurant: false, content: '', createdDate: null },
      ...{ edited: false, mine: true, reported: false, hidden: null, replies: [] },
      commentId,
      gone,
    });
    const open = (saved: Record<string, string>) =>
      draftToOpen([comment(1, true), comment(2)], {
        canReply: true,
        isMine: ({ mine }) => mine,
        draft: (suffix) => saved[suffix] ?? null,
      });
    assert.deepEqual(open({ 'reply:2': '답' }), { kind: 'reply', commentId: 2 });
    assert.deepEqual(open({ 'edit:2': '고침' }), { kind: 'edit', commentId: 2 });
    assert.equal(open({ 'reply:1': '답', 'reply:2': ' ' }), null);
  },
  '말풍선은 500자, 20줄까지': () => {
    assert.equal(bubbleProblem('가'.repeat(500)), undefined);
    assert.match(bubbleProblem('가'.repeat(501))!, /500자/);
    assert.equal(bubbleProblem('줄\n'.repeat(20)), undefined);
    assert.match(bubbleProblem('줄\n'.repeat(20) + '끝')!, /20줄/);
    // 굵게, 목록 표시와 링크 주소는 세지 않는다
    const link = `\uFDD7https://a.test/${'x'.repeat(100)}\uFDD8${'가'.repeat(490)}\uFDD9`;
    assert.equal(bubbleProblem(`- \uFDD0굵게\uFDD0 ${link}`), undefined);
  },
  '직접 고른 색도 저장했다 그대로 읽는다. 옛 색은 그대로다': () => {
    const runs = [
      { text: '가', color: '#000000' as const },
      { text: '나', color: '#ffffff' as const, bold: true },
      { text: '다', color: 'teal' as const },
      { text: '라', color: '#1a2b3c' as const, url: 'https://a.test' },
      { text: '마' },
    ];
    const saved = formatRichText([{ runs }]);
    const read = parseRichText(saved)[0].runs;
    assert.deepEqual(
      read.map(({ text, color }) => [text, color]),
      runs.map(({ text, color }) => [text, color]),
    );
    assert.equal(formatRichText(parseRichText(saved)), saved);
    assert.equal(plainText(saved), '가나다라마');
    assert.equal(parseRichText('\uFDD1옛 색\uFDD1')[0].runs[0].color, 'red');
    // 모양이 다르면 색으로 읽지 않는다
    assert.equal(parseRichText('\uFDE1\uFDE2가')[0].runs[0].color, undefined);
  },
  '흰색처럼 안 보이는 색만 막는다': () => {
    ['#ffffff', '#ffff00', '#ffe0e0'].forEach((color) =>
      assert.equal(isVisibleColor(color), false),
    );
    ['#ff9800', '#03a9f4', '#ff0000', '#000000'].forEach((color) =>
      assert.equal(isVisibleColor(color), true),
    );
  },
};

Object.entries(checks).forEach(([name, run]) => {
  run();
  console.log(`통과: ${name}`);
});
