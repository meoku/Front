import { css } from '@emotion/react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronDown, X } from 'lucide-react';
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
  mealCornersFrom,
  nextDayOfWeek,
  sortDays,
  sortTemplates,
  TemplateDraft,
  toContent,
  toDraft,
  validateTemplate,
} from '../../utils/template';
import AdminButton from './AdminButton';
import AdminDialog from './AdminDialog';
import { ConfirmBubble } from './CornerControls';
import DayCard, { dayCardIconButtonCss } from './DayCard';
import TemplateTabs from './TemplateTabs';
import Toast from './Toast';
import { ERROR } from './adminStyles';

interface TemplateEditorProps {
  restaurantId: number;
  /** [안내 다시 보기] */
  onGuide: () => void;
  /** 1개 이상 */
  initialTemplates: RestaurantTemplate[];
  onUnsavedChange: (unsaved: boolean) => void;
}

interface DialogState {
  title: string;
  description?: string;
  confirmText: string;
  initialName?: string;
  run: (name: string) => Promise<void> | void;
}

const SAVE_FAILED = '저장하지 못했어요. 다시 시도해 주세요.';

const TemplateEditor = ({
  restaurantId,
  onGuide,
  initialTemplates,
  onUnsavedChange,
}: TemplateEditorProps) => {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState(() => sortTemplates(initialTemplates));
  const [selectedId, setSelectedId] = useState(templates[0].templateId);
  const template = templates.find(({ templateId }) => templateId === selectedId) ?? templates[0];
  const [draft, setDraft] = useState(() => toDraft(template.content));
  // 저장을 눌러 본 뒤부터 잘못된 곳을 표시하고, 고치면 바로 사라진다
  const [showErrors, setShowErrors] = useState(false);
  const [editMealId, setEditMealId] = useState<number | null>(null);
  const [removingDay, setRemovingDay] = useState<number | null>(null);
  // 이 화면에서 저장에 성공한 시각 (템플릿 응답에는 시각이 없다)
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    id: number;
    text: string;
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
      setSavedAt(new Date().toTimeString().slice(0, 5));
      if (first)
        setToast({
          id: Date.now(),
          text: '저장했어요. 이제 메뉴 등록을 할 수 있어요.',
          goText: '메뉴 등록으로 가기',
          go: () => navigate(`/admin${window.location.search}`),
        });
      replaceTemplate(saved);
      setDraft(toDraft(saved.content));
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
    setSavedAt(null);
    save.reset();
    action.reset();
  };
  const changeDays = (next: DraftDay[]) => changeDraft({ meals, days: sortDays(next) });

  const openTemplate = (next: RestaurantTemplate) => {
    setSelectedId(next.templateId);
    setDraft(toDraft(next.content));
    setShowErrors(false);
    setSavedAt(null);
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
      confirmText: '저장 안 하고 이동',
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
      initialName: initialName.slice(0, 30),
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
        goText: '그 자리 보기',
        go: () => showPlace(first.dayOfWeek, first.mealId),
      });
      return;
    }
    if (inFlight.current) return;
    inFlight.current = true;
    save.mutate();
  };

  const actionError = action.isError ? getErrorMessage(action.error, SAVE_FAILED) : null;
  const neverSaved = template.savedYn === 'N';
  // 상태 글자는 문장으로 쓰지 않는다. 폭 96 고정
  const status = save.isPending
    ? { text: '저장 중', color: 'var(--color_05)', bold: false }
    : save.isError
      ? { text: '저장 실패', color: ERROR, bold: true }
      : unsaved
        ? { text: '고침', color: '#000', bold: true }
        : savedAt
          ? { text: `저장됨 ${savedAt}`, color: 'var(--color_05)', bold: false }
          : neverSaved
            ? { text: '저장 전', color: '#000', bold: true }
            : { text: '저장됨', color: 'var(--color_05)', bold: false };
  const canSave = !busy && (unsaved || neverSaved || save.isError);

  function showPlace(dayOfWeek?: number, mealId?: number) {
    const card = document.querySelector(`[data-template-day="${dayOfWeek ?? days[0].dayOfWeek}"]`);
    const target = (mealId !== undefined && card?.querySelector(`[data-meal="${mealId}"]`)) || card;
    target?.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' });
    (target?.querySelector('input, button') as HTMLElement | null)?.focus({ preventScroll: true });
  }

  const changeMeals = (next: TemplateDraft['meals']) => changeDraft({ meals: next, days });

  return (
    <div
      css={css`
        position: relative;
        display: flex;
        flex-direction: column;
        gap: 20px;
      `}
    >
      <div
        css={css`
          display: flex;
          align-items: center;
          height: 48px;
        `}
      >
        <h1
          css={css`
            margin-right: auto;
            font-size: 28px;
            font-weight: var(--font_weight_bold);
            color: var(--color_06);
          `}
        >
          템플릿
        </h1>
        <AdminButton type="button" small onClick={onGuide}>
          안내 다시 보기
        </AdminButton>
        <span
          data-coach="save"
          css={css`
            display: flex;
            align-items: center;
            justify-content: flex-end;
            gap: 14px;
            margin-left: 20px;
          `}
        >
          <span
            role="status"
            css={css`
              width: 96px;
              font-size: var(--font_size_14);
              font-weight: ${status.bold
                ? 'var(--font_weight_bold)'
                : 'var(--font_weight_regular)'};
              color: ${status.color};
              text-align: right;
              white-space: nowrap;
            `}
          >
            {status.text}
          </span>
          {/* disabled 로 막으면 키보드 포커스가 버튼을 떠난다 */}
          <AdminButton
            type="button"
            primary
            aria-disabled={!canSave}
            onClick={() => canSave && handleSave()}
          >
            템플릿 저장
          </AdminButton>
        </span>
      </div>
      <TemplateTabs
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
        onDelete={() =>
          openDialog({
            title: `'${template.templateName}' 템플릿을 삭제할까요?`,
            description: '이미 등록한 식단은 그대로 남아요.',
            confirmText: '삭제',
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
        key={template.templateId}
        disabled={busy}
        css={css`
          min-width: 0;
          margin: 0;
          padding: 0;
          border: none;
        `}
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
              >
                <DayCard
                  mode="template"
                  label={label}
                  meals={meals}
                  corners={day.corners}
                  errors={errors.filter(
                    ({ dayOfWeek }) => dayOfWeek === day.dayOfWeek || dayOfWeek === undefined,
                  )}
                  editMealId={editMealId}
                  onEditMealDone={() => setEditMealId(null)}
                  onCornersChange={(corners) =>
                    changeDays(days.map((other) => (other === day ? { ...day, corners } : other)))
                  }
                  onMealsChange={changeMeals}
                  onAddMeal={() => {
                    const next = addMeal(draft);
                    setEditMealId(next.meals[next.meals.length - 1].id);
                    changeDraft(next);
                  }}
                  restoreCorners={(mealId) => mealCornersFrom(days, index, mealId)}
                  head={
                    <>
                      <label
                        css={css`
                          position: relative;
                          display: flex;
                          align-items: center;
                          gap: 4px;
                          margin: 0 auto;
                          cursor: pointer;
                        `}
                      >
                        {label}
                        <ChevronDown size={14} aria-hidden="true" />
                        <select
                          aria-label={`${label} 바꾸기`}
                          value={day.dayOfWeek}
                          onChange={(e) =>
                            changeDays(
                              days.map((other) =>
                                other === day
                                  ? { ...day, dayOfWeek: Number(e.target.value) }
                                  : other,
                              ),
                            )
                          }
                          css={css`
                            position: absolute;
                            inset: 0;
                            opacity: 0;
                            cursor: pointer;
                          `}
                        >
                          {DAY_NAMES.map((name, i) => (
                            <option
                              key={name}
                              value={i + 1}
                              disabled={
                                i + 1 !== day.dayOfWeek && days.some((d) => d.dayOfWeek === i + 1)
                              }
                            >
                              {name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <button
                        type="button"
                        disabled={days.length <= 1}
                        aria-label={`${label} 빼기`}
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
                        <X size={16} aria-hidden="true" />
                      </button>
                      {removingDay === day.dayOfWeek && (
                        <ConfirmBubble
                          label={`${label} 빼기 확인`}
                          title={`${label}을 뺄까요?`}
                          description="이 요일의 코너가 모두 빠져요."
                          confirmText="빼기"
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
              data-coach="add-day"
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
                justify-content: center;
                gap: 8px;
                box-sizing: border-box;
                width: ${days.length === 1 ? 252 : 40}px;
                padding: 0;
                border: 1px dashed var(--color_03);
                border-radius: var(--radius_card);
                background: var(--background_color_01);
                font-family: inherit;
                color: var(--color_06);
                cursor: pointer;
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
      {toast && (
        <Toast key={toast.id} onClose={() => setToast(null)}>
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
