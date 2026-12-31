import { css } from '@emotion/react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminRestaurantsQuery } from '../../api/adminApi';
import {
  createTemplate,
  deleteTemplate,
  fetchTemplates,
  saveTemplate,
  setDefaultTemplate,
} from '../../api/restaurantApi';
import { myAccountQuery } from '../../hooks/useMyAccount';
import { RestaurantTemplate } from '../../type/restaurant';
import { getErrorMessage } from '../../utils/apiError';
import {
  addMeal,
  DAY_NAMES,
  dayName,
  DraftDay,
  fillMissingMeals,
  removeMealEverywhere,
  nextDayOfWeek,
  sortDays,
  sortTemplates,
  TemplateDraft,
  toContent,
  toDraft,
  validateTemplate,
} from '../../utils/template';
import SelectBox from '../common/SelectBox';
import AdminButton from './AdminButton';
import AdminDialog from './AdminDialog';
import Coach, { CoachStep, useCoach } from './Coach';
import { ConfirmBubble } from './CornerControls';
import DayCard, { dayCardIconButtonCss } from './DayCard';
import TemplateToolbar from './TemplateToolbar';
import Toast from './Toast';
import { toolButtonCss, toolPrimaryCss } from './adminStyles';

interface TemplateEditorProps {
  restaurantId: number;
  /** 1개 이상 */
  initialTemplates: RestaurantTemplate[];
  onUnsavedChange: (unsaved: boolean) => void;
}

interface DialogState {
  title: string;
  description?: string;
  confirmText: string;
  danger?: boolean;
  initialName?: string;
  run: (name: string) => Promise<void> | void;
}

/** 요일마다 식사가 다른 예전 템플릿은 빠진 요일을 채워 연다. 저장하면 모든 요일이 같아진다 */
const filled = (draft: TemplateDraft): TemplateDraft => ({
  meals: draft.meals,
  days: fillMissingMeals(draft.meals, draft.days),
});

const SAVE_FAILED = '저장하지 못했어요. 다시 시도해 주세요.';

const TemplateEditor = ({
  restaurantId,
  initialTemplates,
  onUnsavedChange,
}: TemplateEditorProps) => {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState(() => sortTemplates(initialTemplates));
  const [selectedId, setSelectedId] = useState(templates[0].templateId);
  const template = templates.find(({ templateId }) => templateId === selectedId) ?? templates[0];
  const [draft, setDraft] = useState(() => filled(toDraft(template.content)));
  // 저장을 눌러 본 뒤부터 잘못된 곳을 표시하고, 고치면 바로 사라진다
  const [showErrors, setShowErrors] = useState(false);
  // 새 식사는 모든 요일에 생기지만 이름 칸은 누른 요일에만 연다
  const [editMeal, setEditMeal] = useState<{ id: number; day: number } | null>(null);
  const [removingDay, setRemovingDay] = useState<number | null>(null);
  const [toast, setToast] = useState<{
    id: number;
    text: string;
    done?: boolean;
    go?: () => void;
    goText?: string;
  } | null>(null);
  const [dialog, setDialog] = useState<DialogState | null>(null);

  const { meals, days } = draft;
  const errors = showErrors ? validateTemplate(draft) : [];
  const lastDay = days[days.length - 1];
  const nextDay = nextDayOfWeek(days);
  const unsaved =
    JSON.stringify(toContent(draft)) !== JSON.stringify(toContent(toDraft(template.content)));

  useEffect(() => {
    onUnsavedChange(unsaved);
    return () => onUnsavedChange(false);
  }, [unsaved, onUnsavedChange]);

  const replaceTemplate = (saved: RestaurantTemplate) =>
    setTemplates((prev) =>
      prev.map((other) => (other.templateId === saved.templateId ? saved : other)),
    );

  // 같은 순간 여러 번 눌러도 요청은 한 번만 보낸다(상태 갱신 전에 들어온 클릭까지 막는다)
  const inFlight = useRef(false);

  const queryClient = useQueryClient();
  const save = useMutation({
    // 오프라인이면 기다리지 않고 바로 실패를 알린다
    networkMode: 'always',
    mutationFn: () => saveTemplate(restaurantId, { ...template, content: toContent(draft) }),
    onSuccess: (saved) => {
      const first = !templates.some((t) => t.savedYn === 'Y');
      setToast({
        id: Date.now(),
        text: '저장 완료됐습니다',
        done: true,
        // 처음 저장하면 메뉴 등록이 열린다
        ...(first && {
          goText: '메뉴 등록으로 가기',
          go: () => navigate(`/admin${window.location.search}`),
        }),
      });
      replaceTemplate(saved);
      setDraft(filled(toDraft(saved.content)));
      setShowErrors(false);
      // 처음 저장하면 머리의 메뉴 등록 자물쇠가 풀린다
      queryClient.invalidateQueries({ queryKey: myAccountQuery.queryKey });
      queryClient.invalidateQueries({ queryKey: adminRestaurantsQuery.queryKey });
    },
    onError: (err) => setToast({ id: Date.now(), text: getErrorMessage(err, SAVE_FAILED) }),
    onSettled: () => {
      inFlight.current = false;
    },
  });

  // 저장 말고 템플릿을 바꾸는 나머지 일(만들기·이름·기본·삭제)과 확인 창의 실행
  const action = useMutation({
    networkMode: 'always',
    mutationFn: async (run: () => Promise<void> | void) => run(),
    onSuccess: () => setDialog(null),
    onSettled: () => {
      inFlight.current = false;
    },
  });
  const busy = save.isPending || action.isPending;
  const runAction = (run: () => Promise<void> | void) => {
    if (inFlight.current) return;
    inFlight.current = true;
    action.mutate(run);
  };

  const changeDraft = (next: TemplateDraft) => {
    setDraft(next);
    save.reset();
    action.reset();
  };
  const changeDays = (next: DraftDay[]) => changeDraft({ meals, days: sortDays(next) });

  const openTemplate = (next: RestaurantTemplate) => {
    setSelectedId(next.templateId);
    setDraft(filled(toDraft(next.content)));
    setShowErrors(false);
    save.reset();
  };

  const openDialog = (next: DialogState) => {
    if (busy) return;
    action.reset();
    setDialog(next);
  };

  const handleSelect = (next: RestaurantTemplate) => {
    if (busy || next === template) return;
    if (!unsaved) {
      action.reset();
      openTemplate(next);
      return;
    }
    openDialog({
      title: '저장하지 않은 내용이 있어요',
      description: '다른 템플릿으로 가면 고친 내용이 사라져요.',
      confirmText: '저장 안 하고 나가기',
      run: () => openTemplate(next),
    });
  };

  const openCopyDialog = (title: string, source: RestaurantTemplate, initialName: string) =>
    openDialog({
      title,
      description:
        `'${source.templateName}'의 저장된 내용을 복사해 만들어요.` +
        (unsaved ? ' 지금 화면에서 저장하지 않은 내용은 사라져요.' : ''),
      confirmText: '만들기',
      initialName,
      run: async (name) => {
        const created = await createTemplate(restaurantId, name, source.templateId);
        setTemplates((prev) => sortTemplates([...prev, created]));
        openTemplate(created);
      },
    });

  const handleSave = () => {
    if (busy) return;
    action.reset();
    setShowErrors(true);
    const [first] = validateTemplate(draft);
    if (first) {
      const meal = meals.find(({ id }) => id === first.mealId)?.name.trim() ?? '';
      const place = first.dayOfWeek ? `${dayName(first.dayOfWeek)} ${meal}`.trim() : meal;
      setToast({
        id: Date.now(),
        text:
          first.message === '메인 코너가 1개 이상 있어야 해요.'
            ? `${place}에 메인 코너가 없어요. 1개 이상 넣어 주세요.`
            : first.message,
      });
      showPlace(first.dayOfWeek, first.mealId);
      return;
    }
    if (inFlight.current) return;
    inFlight.current = true;
    save.mutate();
  };

  const actionError = action.isError ? getErrorMessage(action.error, SAVE_FAILED) : null;
  const neverSaved = template.savedYn === 'N';
  const canSave = !busy && (unsaved || neverSaved || save.isError);

  function showPlace(dayOfWeek?: number, mealId?: number) {
    const card = document.querySelector(`[data-template-day="${dayOfWeek ?? days[0].dayOfWeek}"]`);
    const target = (mealId !== undefined && card?.querySelector(`[data-meal="${mealId}"]`)) || card;
    target?.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' });
    const inputs = [...(target?.querySelectorAll('input') ?? [])];
    const wrong = inputs.find((el) => !el.value.trim() || el.ariaInvalid === 'true') ?? inputs[0];
    (wrong ?? target?.querySelector('button'))?.focus({ preventScroll: true });
  }

  const changeMeals = (next: TemplateDraft['meals']) => changeDraft({ meals: next, days });

  // 처음 안내 7단계. 이름과 줄 수는 화면의 첫 요일에서 읽는다 (design-spec.md 5절)
  const coach = useCoach('template');
  const first = days[0];
  const firstDay = dayName(first.dayOfWeek);
  const firstMeals = meals.filter(({ id }) => first.corners.some(({ mealId }) => mealId === id));
  const firstMeal = firstMeals[0]?.name.trim() || '점심';
  const firstCorner = first.corners.find(({ mealId }) => mealId === firstMeals[0]?.id);
  const cornerName = firstCorner?.cornerName.trim() || '코너';
  const lineCount = firstCorner?.lines.length ?? 0;
  const nextName = nextDay ? dayName(nextDay) : '';
  const dayEl = () => document.querySelector('[data-coach="first-day"] section');
  const coachSteps: CoachStep[] = [
    {
      target: () => document.querySelector('[data-coach="tabs"]'),
      place: 'below',
      title: '기본 템플릿은 매주 쓰는 식단표 틀이에요',
      body: (
        <>
          <p>
            메뉴 등록에서 새로운 주를 열면 <b>이 틀 모양대로 빈칸</b>이 만들어져요. 지금은 예시가
            들어 있으니 우리 식당에 맞게 고쳐 주세요.
          </p>
          <p>
            방학처럼 틀이 다른 주가 있으면 [+ 새 템플릿]으로 하나 더 만들어 그 주에만 골라 써요.
          </p>
        </>
      ),
    },
    {
      target: dayEl,
      place: 'right',
      title: '세로 한 줄이 하루예요. 그 안에 식사가 있어요',
      body: (
        <>
          <p>
            이 줄은 <b>{firstDay}</b>이에요. 위에서부터{' '}
            <b>{firstMeals.map(({ name }) => name.trim()).join(', ')}</b> 순서로 들어 있어요.
          </p>
          <p>
            식사 이름은 띠의 이름을 눌러 고치고, 띠 왼쪽 손잡이를 끌어 순서를 바꿔요. 카드 맨 아래
            [+ 식사 추가]로 늘려요.
          </p>
        </>
      ),
    },
    {
      target: () => document.querySelector('[data-coach="first-day"] [data-meal]'),
      place: 'right',
      title: '식사 안에는 코너가 있어요',
      body: (
        <>
          <p>
            코너는 음식을 나눠 주는 <b>배식대 한 곳</b>이에요. 이름을 눌러 바꾸고, <b>메인</b>
            (식단표에 크게)인지 <b>사이드</b>(작게)인지 골라요. 왼쪽 손잡이를 끌어 순서를 바꿔요.
          </p>
          <p>휴지통으로 삭제하고, [+ {firstMeal}에 코너 추가]로 맨 아래에 늘려요.</p>
        </>
      ),
    },
    {
      target: () =>
        document
          .querySelector('[data-coach="first-day"] [data-meal] input[aria-label="코너 이름"]')
          ?.closest('[data-meal] > div:not(:first-child)'),
      place: 'right',
      title: '빈 줄의 수가 메뉴 개수예요',
      body: (
        <>
          <p>
            여기에는 <b>메뉴 이름을 적지 않아요.</b> 줄을 {lineCount}개 두면 메뉴 등록 화면에{' '}
            {cornerName} 빈칸이 {lineCount}개 나와요.
          </p>
          <p>줄 오른쪽 ×로 삭제하고, 아래 [+ 메뉴 줄 추가]로 늘려요.</p>
        </>
      ),
    },
    {
      target: () => document.querySelector('[data-coach="add-day"]'),
      // 요일 7개가 다 있으면 요일 추가 칸이 없으므로 마지막 요일 카드를 가리킨다
      fallback: () => [...document.querySelectorAll('[data-template-day] section')].pop(),
      place: nextDay ? 'below' : 'right',
      title:
        days.length === 1
          ? `${firstDay}을 다 만들었으면 옆으로 복사해요`
          : nextDay
            ? '마지막 요일을 복사해 새 요일을 만들어요'
            : '일곱 요일을 모두 만들었어요',
      body: !nextDay ? (
        <p>요일을 삭제하면 오른쪽 끝에 [요일 추가]가 다시 나와요.</p>
      ) : (
        <p>
          [요일 추가]를 누르면{' '}
          <b>
            {dayName(lastDay.dayOfWeek)}과 똑같은 {nextName}
          </b>
          이 생겨요.
          {days.length === 1 && first.dayOfWeek === 1 && ' 금요일까지 네 번 누르면 한 주가 끝나요.'}
        </p>
      ),
    },
    {
      target: () =>
        [...document.querySelectorAll('[data-coach="first-day"] [data-meal]')][1]
          ?.firstElementChild ??
        document.querySelector('[data-coach="first-day"] [data-meal]')?.firstElementChild,
      place: 'right',
      title: '복사한 뒤에는 요일마다 따로 고칠 수 있어요',
      body: (
        <>
          <p>
            <b>코너와 메뉴 줄 수</b>는 요일마다 다르게 둘 수 있어요.
          </p>
          <p>
            식사는 모든 요일에 같이 들어가고, 띠의 [삭제]를 누르면 <b>모든 요일에서 같이</b>{' '}
            삭제돼요.
          </p>
        </>
      ),
    },
    {
      target: () => document.querySelector('[data-coach="save"]'),
      place: 'below-end',
      title: '다 됐으면 [템플릿 저장]을 눌러요',
      body: (
        <>
          <p>
            <b>저장해야 메뉴 등록을 할 수 있어요.</b> 저장할 것이 있으면 버튼이 주황색으로 켜져요.
          </p>
          <p>저장한 뒤에도 언제든 다시 고칠 수 있어요. 이미 등록한 식단은 바뀌지 않아요.</p>
        </>
      ),
    },
  ];

  return (
    <div
      css={css`
        position: relative;
      `}
    >
      <TemplateToolbar
        templates={templates}
        selected={template}
        onSelect={handleSelect}
        onCreate={() =>
          openCopyDialog(
            '새 템플릿',
            templates.find(({ defaultYn }) => defaultYn === 'Y') ?? templates[0],
            '새 템플릿',
          )
        }
        onCopy={() => openCopyDialog('템플릿 복제', template, `${template.templateName} 복사본`)}
        onSetDefault={() => {
          if (busy) return;
          runAction(async () => {
            await setDefaultTemplate(restaurantId, template.templateId);
            setTemplates((prev) =>
              sortTemplates(
                prev.map((other) => ({
                  ...other,
                  defaultYn: other.templateId === template.templateId ? 'Y' : 'N',
                })),
              ),
            );
          });
        }}
        onRename={() =>
          openDialog({
            title: '템플릿 이름 바꾸기',
            confirmText: '이름 저장',
            initialName: template.templateName,
            // 이름만 바꾼다. 그사이 다른 탭·관리자가 저장한 내용을 되돌리지 않게 서버의 최신 내용에 이름만 바꿔 보낸다
            run: async (templateName) => {
              const latest = (await fetchTemplates(restaurantId)).find(
                ({ templateId }) => templateId === template.templateId,
              );
              if (!latest) throw new Error('템플릿을 찾지 못했어요.');
              replaceTemplate(await saveTemplate(restaurantId, { ...latest, templateName }));
            },
          })
        }
        right={
          <>
            <AdminButton type="button" onClick={coach.start} css={toolButtonCss}>
              안내 다시 보기
            </AdminButton>
            {/* 상태 글자는 없다. 저장할 것이 없으면 흐리다. disabled 로 막으면 키보드 포커스가 버튼을 떠난다 */}
            <AdminButton
              type="button"
              primary
              data-coach="save"
              aria-disabled={!canSave}
              onClick={() => canSave && handleSave()}
              css={toolPrimaryCss}
            >
              {save.isPending ? '저장 중' : '템플릿 저장'}
            </AdminButton>
          </>
        }
        onDelete={() =>
          openDialog({
            title: `'${template.templateName}' 템플릿을 삭제할까요?`,
            description: '이미 등록한 식단은 그대로 남아요.',
            confirmText: '삭제',
            danger: true,
            run: async () => {
              await deleteTemplate(restaurantId, template.templateId);
              const rest = templates.filter((other) => other !== template);
              setTemplates(rest);
              openTemplate(rest[0]);
            },
          })
        }
      />
      {/* 저장하는 동안 고친 내용이 응답으로 덮이지 않게 입력을 막는다 */}
      <fieldset
        css={css`
          min-width: 0;
          margin: 0;
          padding: 28px 40px 40px;
          border: none;
        `}
        key={template.templateId}
        disabled={busy}
      >
        <div
          css={css`
            display: flex;
            align-items: stretch;
            gap: 12px;
            overflow-x: auto;
            padding-bottom: var(--space_5);
          `}
        >
          {days.map((day, index) => {
            const label = dayName(day.dayOfWeek);
            return (
              <div
                key={day.dayOfWeek}
                data-template-day={day.dayOfWeek}
                data-coach={index === 0 ? 'first-day' : undefined}
                // 스크롤 막대가 있는 1440 창에서도 [요일 추가]까지 보이게 조금 줄어든다
                css={css`
                  flex: 0 1 252px;
                  min-width: 248px;
                `}
              >
                <DayCard
                  mode="template"
                  label={label}
                  meals={meals}
                  corners={day.corners}
                  errors={errors.filter(
                    ({ dayOfWeek }) => dayOfWeek === day.dayOfWeek || dayOfWeek === undefined,
                  )}
                  editMealId={editMeal?.day === day.dayOfWeek ? editMeal.id : null}
                  onEditMealDone={() => setEditMeal(null)}
                  onCornersChange={(corners) =>
                    changeDays(days.map((other) => (other === day ? { ...day, corners } : other)))
                  }
                  onMealsChange={changeMeals}
                  onAddMeal={() => {
                    const next = addMeal(draft);
                    setEditMeal({
                      id: next.meals[next.meals.length - 1].id,
                      day: day.dayOfWeek,
                    });
                    changeDraft(next);
                  }}
                  onRemoveMeal={(mealId) => changeDraft(removeMealEverywhere(draft, mealId))}
                  head={
                    <>
                      <SelectBox
                        label={`${label} 바꾸기`}
                        options={DAY_NAMES.map((name, i) => ({
                          value: i + 1,
                          label: name,
                          disabled:
                            i + 1 !== day.dayOfWeek && days.some((d) => d.dayOfWeek === i + 1),
                        }))}
                        value={day.dayOfWeek}
                        onChange={(dayOfWeek) =>
                          changeDays(
                            days.map((other) => (other === day ? { ...day, dayOfWeek } : other)),
                          )
                        }
                        chevronSize={14}
                        buttonCss={css`
                          gap: 4px;
                          scroll-margin: 24px;
                          min-height: 24px;
                          padding: 0;
                          border: 0;
                          background: none;
                          font: inherit;
                          color: inherit;
                        `}
                        listCss={css`
                          left: 50%;
                          width: 104px;
                          min-width: 0;
                          transform: translateX(-50%);
                        `}
                        css={css`
                          margin: 0 auto;
                        `}
                      />
                      <button
                        type="button"
                        disabled={days.length <= 1}
                        aria-label={`${label} 삭제`}
                        title={days.length <= 1 ? '요일이 1개 이상 있어야 해요' : undefined}
                        onClick={() => setRemovingDay(day.dayOfWeek)}
                        css={[
                          dayCardIconButtonCss,
                          css`
                            position: absolute;
                            top: 8px;
                            right: 8px;
                            width: 28px;
                            height: 28px;
                          `,
                        ]}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                      {removingDay === day.dayOfWeek && (
                        <ConfirmBubble
                          label={`${label} 삭제 확인`}
                          title={`${label}을 삭제할까요?`}
                          description="이 요일의 코너가 모두 지워져요."
                          confirmText="삭제"
                          top={44}
                          side="right"
                          onCancel={() => setRemovingDay(null)}
                          onConfirm={() => {
                            setRemovingDay(null);
                            changeDays(days.filter((other) => other !== day));
                          }}
                        />
                      )}
                    </>
                  }
                />
              </div>
            );
          })}
          {nextDay && (
            <button
              type="button"
              aria-label={`${dayName(lastDay.dayOfWeek)}을 복사해 ${dayName(nextDay)}을 만들어요`}
              onClick={() =>
                changeDays([
                  ...days,
                  {
                    dayOfWeek: nextDay,
                    corners: lastDay.corners.map((corner) => ({
                      ...corner,
                      lines: [...corner.lines],
                    })),
                  },
                ])
              }
              css={css`
                flex: none;
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 4px;
                box-sizing: border-box;
                width: ${days.length === 1 ? 252 : 40}px;
                padding: 10px 0 0;
                border: 1px dashed var(--color_03);
                border-radius: var(--radius_card);
                background: var(--background_color_01);
                font-family: inherit;
                color: var(--color_06);
                cursor: pointer;
              `}
            >
              {/* 칸이 길어 안내는 글자가 있는 위쪽만 가리킨다 */}
              <span
                data-coach="add-day"
                css={css`
                  display: flex;
                  flex-direction: column;
                  align-items: center;
                  gap: 4px;
                `}
              >
                <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
                  <path
                    d="M12 5v14M5 12h14"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
                <b
                  css={css`
                    font-size: ${days.length === 1 ? 14 : 12}px;
                    font-weight: var(--font_weight_bold);
                    word-break: keep-all;
                  `}
                >
                  요일 추가
                </b>
              </span>
              {days.length === 1 && (
                <span
                  css={css`
                    font-size: 13px;
                    color: var(--color_05);
                  `}
                >
                  {dayName(lastDay.dayOfWeek)}을 복사해 {dayName(nextDay)}을 만들어요
                </span>
              )}
            </button>
          )}
        </div>
      </fieldset>
      {coach.open && <Coach steps={coachSteps} onClose={coach.finish} />}
      {toast && (
        <Toast
          key={toast.id}
          done={toast.done}
          hasAction={Boolean(toast.go)}
          onClose={() => setToast(null)}
          // 머리 줄(상태 글자·저장 버튼)을 가리지 않게 그 아래에 뜬다
          css={css`
            top: 156px;
          `}
        >
          {toast.text}
          {toast.go && (
            <button
              type="button"
              onClick={() => {
                toast.go?.();
                setToast(null);
              }}
            >
              {toast.goText}
            </button>
          )}
        </Toast>
      )}
      {dialog && (
        <AdminDialog
          title={dialog.title}
          description={dialog.description}
          confirmText={dialog.confirmText}
          danger={dialog.danger}
          initialName={dialog.initialName}
          error={actionError}
          pending={action.isPending}
          onCancel={() => {
            setDialog(null);
            action.reset();
          }}
          onConfirm={(name) => runAction(() => dialog.run(name.trim()))}
        />
      )}
    </div>
  );
};

export default TemplateEditor;
