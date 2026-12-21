import { css } from '@emotion/react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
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
  dayName,
  DraftDay,
  nextDayOfWeek,
  removeMeal,
  sortDays,
  sortTemplates,
  TemplateDraft,
  toContent,
  toDraft,
  validateTemplate,
} from '../../utils/template';
import Loading from '../common/Loading';
import AdminButton from './AdminButton';
import AdminDialog from './AdminDialog';
import { DANGER } from './CornerControls';
import TemplateDayCard from './TemplateDayCard';
import AdminGuide from './TemplateGuide';
import TemplateMealBar from './TemplateMealBar';
import TemplateTabs from './TemplateTabs';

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
  initialName?: string;
  run: (name: string) => Promise<void> | void;
}

const SAVE_FAILED = '저장하지 못했어요. 다시 시도해 주세요.';

const TemplateEditor = ({
  restaurantId,
  initialTemplates,
  onUnsavedChange,
}: TemplateEditorProps) => {
  const [templates, setTemplates] = useState(() => sortTemplates(initialTemplates));
  const [selectedId, setSelectedId] = useState(templates[0].templateId);
  const template = templates.find(({ templateId }) => templateId === selectedId) ?? templates[0];
  const [draft, setDraft] = useState(() => toDraft(template.content));
  // 저장을 눌러 본 뒤부터 잘못된 곳을 표시하고, 고치면 바로 사라진다
  const [showErrors, setShowErrors] = useState(false);
  const [focusDay, setFocusDay] = useState<number | null>(null);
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
      replaceTemplate(saved);
      setDraft(toDraft(saved.content));
      setShowErrors(false);
      // 처음 저장하면 머리의 메뉴 등록 자물쇠가 풀린다
      queryClient.invalidateQueries({ queryKey: myAccountQuery.queryKey });
      queryClient.invalidateQueries({ queryKey: adminRestaurantsQuery.queryKey });
    },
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
    setDraft(toDraft(next.content));
    setShowErrors(false);
    setFocusDay(null);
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
    if (validateTemplate(draft).length > 0 || inFlight.current) return;
    inFlight.current = true;
    save.mutate();
  };

  const actionError = action.isError ? getErrorMessage(action.error, SAVE_FAILED) : null;
  const errorMessage =
    errors.length > 0
      ? '빨간색으로 표시한 곳을 고친 뒤 다시 저장해 주세요.'
      : save.isError
        ? getErrorMessage(save.error, SAVE_FAILED)
        : dialog
          ? null
          : actionError;

  return (
    <div
      css={css`
        position: relative;
      `}
    >
      {busy && <Loading />}
      <div
        css={css`
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: var(--space_6);
          margin: 0 10px 28px;
        `}
      >
        <h1
          css={css`
            margin: 0;
            font-size: 30px;
            font-weight: var(--font_weight_bold);
            color: var(--color_06);
          `}
        >
          템플릿
        </h1>
        <div
          css={css`
            display: flex;
            align-items: center;
            gap: var(--space_4);
            font-size: var(--font_size_14);
            font-weight: var(--font_weight_bold);
          `}
        >
          {errorMessage && (
            <span
              role="alert"
              css={css`
                color: ${DANGER};
              `}
            >
              {errorMessage}
            </span>
          )}
          <span role="status">{save.isSuccess && '템플릿을 저장했어요.'}</span>
          <Link
            to={`/admin${window.location.search}`}
            css={css`
              display: inline-flex;
              align-items: center;
              height: 44px;
              padding: 0 var(--space_5);
              border: var(--border_default);
              border-radius: var(--radius_widget);
              background: var(--background_color_02);
              font-size: 15px;
              color: var(--color_06);
              white-space: nowrap;
            `}
          >
            메뉴 등록으로
          </Link>
          {/* disabled 로 막으면 키보드 포커스가 버튼을 떠난다 */}
          <AdminButton
            type="button"
            primary
            data-guide="4"
            aria-disabled={busy}
            onClick={handleSave}
          >
            {save.isPending ? '저장 중...' : '템플릿 저장'}
          </AdminButton>
        </div>
      </div>
      <AdminGuide
        storageKey="templateGuideHidden"
        label="템플릿 안내"
        steps={[
          { title: '식사를 정해요', text: '점심, 저녁처럼 하루에 나오는 식사예요.', target: '1' },
          {
            title: '요일 하나를 먼저 만들어요',
            text: '코너 이름과 메인·사이드를 정해요.',
            target: '2',
            beside: true,
          },
          {
            title: '[+]로 요일을 추가해요',
            text: '앞 요일이 복사돼요.',
            // 요일 7개가 다 있으면 [+]가 없으므로 요일 카드를 가리킨다
            target: '3',
            fallback: '2',
            beside: true,
          },
          { title: '[템플릿 저장]을 눌러요', text: '', target: '4' },
        ]}
      />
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
            // 이름만 바꾼다. 편집 중인 내용은 [템플릿 저장]을 눌러야 저장된다
            // 그사이 다른 탭·관리자가 저장한 내용을 되돌리지 않게 서버의 최신 내용에 이름만 바꿔 보낸다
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
        <TemplateMealBar
          meals={meals}
          errors={errors.filter(({ dayOfWeek }) => dayOfWeek === undefined)}
          onChange={(next) => changeDraft({ meals: next, days })}
          onAdd={() => changeDraft(addMeal(draft))}
          onRemove={(meal) =>
            openDialog({
              title: `'${meal.name.trim() || '새 식사'}' 식사를 삭제할까요?`,
              description: '모든 요일에서 이 식사와 코너가 빠져요.',
              confirmText: '삭제',
              run: () => changeDraft(removeMeal(draft, meal.id)),
            })
          }
        />
        <div
          css={css`
            display: flex;
            align-items: stretch;
            overflow-x: auto;
            padding-bottom: var(--space_5);
          `}
        >
          {days.map((day, index) => (
            <TemplateDayCard
              key={day.dayOfWeek}
              day={day}
              previousDay={days[index - 1]}
              meals={meals}
              usedDays={days.map(({ dayOfWeek }) => dayOfWeek)}
              errors={errors.filter(({ dayOfWeek }) => dayOfWeek === day.dayOfWeek)}
              focusOnMount={day.dayOfWeek === focusDay}
              onCornersChange={(corners) =>
                changeDays(days.map((other) => (other === day ? { ...day, corners } : other)))
              }
              onDayOfWeekChange={(dayOfWeek) => {
                setFocusDay(dayOfWeek);
                changeDays(days.map((other) => (other === day ? { ...day, dayOfWeek } : other)));
              }}
              onRemove={() => changeDays(days.filter((other) => other !== day))}
            />
          ))}
          {nextDay && (
            <button
              type="button"
              data-guide="3"
              title={`${dayName(lastDay.dayOfWeek)}을 복사해 ${dayName(nextDay)}을 만들어요`}
              onClick={() => {
                setFocusDay(nextDay);
                changeDays([...days, { ...lastDay, dayOfWeek: nextDay }]);
              }}
              css={css`
                flex: none;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                gap: var(--space_3);
                box-sizing: border-box;
                width: ${days.length === 1 ? 232 : 120}px;
                margin: 0 10px;
                border: 2px dashed var(--color_03);
                border-radius: var(--radius_card);
                background: transparent;
                font-family: inherit;
                font-size: 13px;
                color: var(--color_05);
                cursor: pointer;
                &:hover {
                  border-color: var(--color_05);
                  background: var(--background_color_02);
                }
              `}
            >
              <span
                css={css`
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  box-sizing: border-box;
                  width: 56px;
                  height: 56px;
                  border: var(--border_default);
                  border-radius: 50%;
                  background: var(--background_color_02);
                  box-shadow: var(--shadow_card);
                `}
              >
                <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
                  <path
                    d="M12 5v14M5 12h14"
                    stroke="var(--color_06)"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <b
                css={css`
                  font-size: 15px;
                  font-weight: var(--font_weight_bold);
                  color: var(--color_06);
                `}
              >
                요일 추가
              </b>
              {days.length === 1 &&
                `${dayName(lastDay.dayOfWeek)}을 복사해 ${dayName(nextDay)}을 만들어요`}
            </button>
          )}
        </div>
      </fieldset>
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
