import { css } from '@emotion/react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { fetchTemplates, saveTemplate } from '../../api/restaurantApi';
import AdminButton from '../../components/admin/AdminButton';
import AdminHeader from '../../components/admin/AdminHeader';
import AdminNotice from '../../components/admin/AdminNotice';
import { DANGER } from '../../components/admin/CornerControls';
import TemplateDayCard from '../../components/admin/TemplateDayCard';
import ErrorNotice from '../../components/common/ErrorNotice';
import Loading from '../../components/common/Loading';
import { useMyAccount } from '../../hooks/useMyAccount';
import { RestaurantTemplate, TemplateDay } from '../../type/restaurant';
import { getErrorMessage, getErrorStatus } from '../../utils/apiError';
import {
  dayName,
  nextDayOfWeek,
  sortDays,
  trimContent,
  validateTemplate,
} from '../../utils/template';

interface TemplateEditorProps {
  restaurantId: number;
  template: RestaurantTemplate;
}

const TemplateEditor = ({ restaurantId, template }: TemplateEditorProps) => {
  const [content, setContent] = useState({
    ...template.content,
    days: sortDays(template.content.days),
  });
  // 저장을 눌러 본 뒤부터 잘못된 곳을 표시하고, 고치면 바로 사라진다
  const [showErrors, setShowErrors] = useState(false);
  const [focusDay, setFocusDay] = useState<number | null>(null);

  const errors = showErrors ? validateTemplate(content) : [];
  const { days } = content;
  const lastDay = days[days.length - 1];
  const nextDay = nextDayOfWeek(days);

  const save = useMutation({
    mutationFn: () => saveTemplate(restaurantId, { ...template, content: trimContent(content) }),
    onSuccess: (saved) => {
      setContent({ ...saved.content, days: sortDays(saved.content.days) });
      setShowErrors(false);
    },
  });

  const changeDays = (next: TemplateDay[]) => {
    setContent({ ...content, days: sortDays(next) });
    save.reset();
  };

  const handleSave = () => {
    if (save.isPending) return;
    setShowErrors(true);
    if (validateTemplate(content).length === 0) save.mutate();
  };

  const errorMessage =
    errors.length > 0
      ? '빨간색으로 표시한 곳을 고친 뒤 다시 저장해 주세요.'
      : save.isError
        ? getErrorMessage(save.error, '저장하지 못했어요. 다시 시도해 주세요.')
        : null;

  return (
    <>
      {save.isPending && <Loading />}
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
          {/* disabled 로 막으면 키보드 포커스가 버튼을 떠난다 */}
          <AdminButton type="button" primary aria-disabled={save.isPending} onClick={handleSave}>
            {save.isPending ? '저장 중...' : '템플릿 저장'}
          </AdminButton>
        </div>
      </div>
      <h2
        css={css`
          margin: 0 10px 16px;
          font-size: var(--font_size_18);
          font-weight: var(--font_weight_bold);
          color: var(--color_06);
        `}
      >
        {template.templateName}
        {template.defaultYn === 'Y' && (
          <em
            css={css`
              margin-left: var(--space_2);
              padding: 4px 6px;
              border-radius: 5px;
              background: var(--color_01);
              color: var(--background_color_02);
              font-size: var(--font_size_11);
              font-style: normal;
            `}
          >
            기본
          </em>
        )}
      </h2>
      {/* 저장하는 동안 고친 내용이 응답으로 덮이지 않게 입력을 막는다 */}
      <fieldset
        disabled={save.isPending}
        css={css`
          min-width: 0;
          margin: 0;
          padding: 0;
          border: none;
          display: flex;
          align-items: stretch;
          overflow-x: auto;
          padding-bottom: var(--space_5);
        `}
      >
        {days.map((day) => (
          <TemplateDayCard
            key={day.dayOfWeek}
            day={day}
            meals={content.meals}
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
              width: 232px;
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
            {`${dayName(lastDay.dayOfWeek)}을 복사해 ${dayName(nextDay)}을 만들어요`}
          </button>
        )}
      </fieldset>
    </>
  );
};

const TemplateContentArea = () => {
  const { data: me } = useMyAccount();
  const [searchParams] = useSearchParams();
  const ownId = me?.restaurant?.restaurantId;
  const restaurantId = Number(searchParams.get('restaurantId')) || ownId;

  const { data, error, refetch } = useQuery({
    queryKey: ['restaurantTemplates', restaurantId],
    queryFn: () => fetchTemplates(restaurantId as number),
    enabled: restaurantId !== undefined,
    // 편집 중에 다시 조회하지 않고, 화면에 새로 들어올 때는 항상 서버 내용으로 시작한다
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    gcTime: 0,
  });

  if (restaurantId === undefined) return <AdminNotice message="식당을 골라 주세요." />;
  if (data) {
    const template = data.find(({ defaultYn }) => defaultYn === 'Y') ?? data[0];
    if (!template) return <AdminNotice message="아직 템플릿이 없어요." />;
    return (
      <TemplateEditor
        key={`${restaurantId}-${template.templateId}`}
        restaurantId={restaurantId}
        template={template}
      />
    );
  }
  if (!error) return <Loading />;

  const status = getErrorStatus(error);
  if (status === 401) {
    return (
      <AdminNotice
        message={getErrorMessage(error, '')}
        action={{ label: '로그인하기', to: '/login' }}
      />
    );
  }
  if (status === 403 || status === 404) {
    return (
      <AdminNotice
        message={getErrorMessage(error, '볼 수 있는 권한이 없어요.')}
        action={
          ownId && ownId !== restaurantId
            ? { label: '내 식당으로 가기', to: '/admin/template' }
            : undefined
        }
      />
    );
  }
  return (
    <div
      css={css`
        display: flex;
        justify-content: center;
      `}
    >
      <ErrorNotice onRetry={() => refetch()} />
    </div>
  );
};

/** SCR-MENU-0006 템플릿: 요일·코너 편집 */
const TemplatePage = () => (
  <>
    <AdminHeader />
    <main
      css={css`
        max-width: 1600px;
        box-sizing: border-box;
        margin: 0 auto;
        padding: 36px 70px 56px;
      `}
    >
      <TemplateContentArea />
    </main>
  </>
);

export default TemplatePage;
