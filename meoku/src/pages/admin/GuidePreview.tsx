// SCR-NOTICE-0006 식당 안내의 미리보기 탭: 이용자 메인을 그대로 보여 주고 고칠 곳을 누르면 바로 옆에서 고친다 (REQ-12, 2-7~2-11)
import { css } from '@emotion/react';
import { useQuery } from '@tanstack/react-query';
import { KeyboardEvent, ReactNode, useEffect, useState } from 'react';
import { PublicRestaurant } from '../../api/publicApi';
import { fetchTemplates, restaurantInfoQuery } from '../../api/restaurantApi';
import AdminDialog from '../../components/admin/AdminDialog';
import BriefingFields from '../../components/admin/BriefingFields';
import NoticeFields from '../../components/admin/NoticeFields';
import { BellIcon, bellButtonCss } from '../../components/notice/NoticeBell';
import { NoticeEditor } from '../../hooks/useNoticeEditor';
import OriginFields from '../../components/admin/OriginFields';
import GuideNotice from '../../components/admin/GuideNotice';
import { guideButtonCss } from '../../components/admin/guideStyles';
import ErrorNotice from '../../components/common/ErrorNotice';
import Loading from '../../components/common/Loading';
import { briefingBoxCss, BriefingPreview } from '../../components/guide/BriefingBox';
import {
  hasOrigin,
  OriginDate,
  OriginPairs,
  originTextCss,
} from '../../components/guide/OriginNote';
import { failOffline } from '../../hooks/useCommunity';
import { GuideEditor, GuidePart } from '../../hooks/useGuideEditor';
import MainPage from '../Main/MainPage';

/** 고칠 수 있는 곳: 점선과 "고치기" 꼬리표. 누르거나 열려 있으면 진한 실선 */
const hotCss = css`
  position: relative;
  font-family: inherit;
  cursor: pointer;
  &::after {
    content: '';
    position: absolute;
    inset: -7px;
    border: 2px dashed var(--color_04);
    border-radius: 20px;
    pointer-events: none;
  }
  &:hover::after,
  &[aria-expanded='true']::after {
    border: 2px solid var(--color_06);
  }
  &:focus-visible {
    outline: none;
  }
  html[data-keyboard] &:focus-visible::after {
    border: 2px solid var(--color_06);
  }
`;

const Chip = ({ children }: { children: ReactNode }) => (
  <span
    css={css`
      position: absolute;
      z-index: 1;
      top: -20px;
      right: 10px;
      display: inline-flex;
      align-items: center;
      height: 26px;
      padding: 0 10px;
      border-radius: 13px;
      background: var(--color_06);
      font-size: var(--font_size_12);
      font-weight: var(--font_weight_bold);
      color: var(--background_color_02);
      white-space: nowrap;
    `}
  >
    {children}
  </span>
);

const panelCss = css`
  position: absolute;
  z-index: 5;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 20px;
  border: var(--border_default);
  border-radius: 16px;
  background: var(--background_color_02);
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.22);
  text-align: left;
`;

interface PanelFooterProps {
  canSave: boolean;
  saving: boolean;
  onSave: () => void;
  onCancel: () => void;
}

/** [취소]는 되돌리고 닫는다. [저장하기]는 바뀐 것이 있으면 켜진다 */
const PanelFooter = ({ canSave, saving, onSave, onCancel }: PanelFooterProps) => (
  <>
    <button type="button" onClick={onCancel} css={guideButtonCss()}>
      취소
    </button>
    <button
      type="button"
      aria-disabled={!canSave}
      onClick={() => canSave && onSave()}
      css={guideButtonCss(true)}
    >
      {saving ? '저장 중' : '저장하기'}
    </button>
  </>
);

/** 고칠 수 있는 세 곳: 메인 게시판·원산지·공지. 식당 이름과 위치는 식당 정보에서만 바꾼다 */
type EditPart = GuidePart | 'notice';

interface PreviewEditorProps extends GuidePreviewProps {
  restaurant: PublicRestaurant;
}

const PreviewEditor = ({ restaurantId, restaurant, editor, notice }: PreviewEditorProps) => {
  // 연 날의 주를 보여 준다. 메뉴 등록이 보던 주(전역 날짜)는 건드리지 않는다
  const [today] = useState(() => new Date());
  const [open, setOpen] = useState<EditPart | null>(null);
  const [next, setNext] = useState<EditPart | 'close' | null>(null);
  // 알림은 마지막으로 연 칸의 것을 보인다 (저장하면 칸이 닫혀도 남는다)
  const [lastPart, setLastPart] = useState<EditPart>('briefing');
  const sourceOf = (part: EditPart) => (part === 'notice' ? notice : null);
  const changedOf = (part: EditPart) =>
    sourceOf(part)?.changed ?? editor.changed[part as GuidePart];
  const savingOf = (part: EditPart) => sourceOf(part)?.saving ?? editor.saving;
  const resetOf = (part: EditPart) => {
    const source = sourceOf(part);
    if (source) source.reset();
    else editor.reset(part as GuidePart);
  };

  // 열면 초점이 칸 안으로 간다
  useEffect(() => {
    if (open)
      requestAnimationFrame(() =>
        (
          document.querySelector(
            '[data-guide-panel] input, [data-guide-panel] button',
          ) as HTMLElement | null
        )?.focus(),
      );
  }, [open]);

  /** 칸을 닫거나 다른 칸을 연다. 닫으면 초점이 누른 곳으로 돌아간다 */
  const go = (target: EditPart | null, discard = true) => {
    const from = open;
    if (from && discard) resetOf(from);
    setOpen(target);
    if (target) setLastPart(target);
    if (!target && from)
      requestAnimationFrame(() =>
        (document.querySelector(`[data-guide-hot="${from}"]`) as HTMLElement | null)?.focus(),
      );
  };
  // 저장 중에는 다른 칸을 열거나 닫지 않는다 (응답이 되돌린 칸을 덮지 않게)
  const anySaving = editor.saving || notice.saving;
  const close = () => !anySaving && go(null);
  // 저장 안 하고 다른 곳을 누르거나 닫으면 묻는다
  const ask = (target: EditPart | null) => {
    if (anySaving || target === open) return;
    if (open && changedOf(open)) setNext(target ?? 'close');
    else go(target);
  };
  const openPart = (part: EditPart) => ask(part);
  const onPanelKeyDown = (e: KeyboardEvent) => {
    // 칸 안에서 연 확인 창의 ESC 는 그 창만 닫는다
    if (e.key !== 'Escape' || (e.target as HTMLElement).closest('dialog')) return;
    // 막지 않으면 같은 Esc 가 방금 연 확인 창까지 닫는다
    e.preventDefault();
    e.stopPropagation();
    ask(null);
  };
  // 보낸 그대로 저장되면 칸을 닫는다
  const closeIfSynced = (synced: boolean) => synced && go(null, false);
  const footer = (part: EditPart) => (
    <PanelFooter
      canSave={changedOf(part) && !savingOf(part)}
      saving={savingOf(part)}
      onSave={() => {
        if (part === 'notice') notice.submit(closeIfSynced);
        else editor.submit(part, closeIfSynced);
      }}
      onCancel={close}
    />
  );

  const bell = (
    <>
      <button
        type="button"
        aria-label="공지 고치기"
        aria-expanded={open === 'notice'}
        data-guide-hot="notice"
        onClick={() => openPart('notice')}
        css={[
          bellButtonCss,
          hotCss,
          css`
            width: 52px;
            &::after {
              border-radius: 16px;
            }
          `,
        ]}
      >
        <Chip>고치기</Chip>
        <BellIcon />
      </button>
      {open === 'notice' && (
        <section
          role="dialog"
          aria-label="공지 고치기"
          data-guide-panel
          onKeyDown={onPanelKeyDown}
          css={[
            panelCss,
            css`
              top: calc(100% + 4px);
              right: 10px;
              width: 752px;
            `,
          ]}
        >
          <NoticeFields panel editor={notice} footer={footer('notice')} />
        </section>
      )}
    </>
  );

  const briefing = (
    <>
      <button
        type="button"
        aria-label="메인 게시판 고치기"
        aria-expanded={open === 'briefing'}
        data-guide-hot="briefing"
        onClick={() => openPart('briefing')}
        css={[
          briefingBoxCss,
          hotCss,
          css`
            overflow: visible;
            padding: 0;
          `,
        ]}
      >
        <Chip>{editor.sheets.length > 0 ? '고치기' : '+ 메인 게시판'}</Chip>
        <span
          css={css`
            display: block;
            height: 100%;
            overflow: hidden;
            border-radius: inherit;
          `}
        >
          <BriefingPreview sheets={editor.sheets} index={editor.sheetIndex} />
        </span>
      </button>
      {open === 'briefing' && (
        <section
          role="dialog"
          aria-label="메인 게시판 고치기"
          data-guide-panel
          onKeyDown={onPanelKeyDown}
          css={[
            panelCss,
            css`
              top: calc(100% + 20px);
              right: 0;
              width: 480px;
            `,
          ]}
        >
          <BriefingFields
            sheets={editor.sheets}
            index={editor.sheetIndex}
            onIndex={editor.setSheetIndex}
            onChange={editor.setSheets}
            errors={editor.sheetErrors}
            monday={editor.monday}
            footer={footer('briefing')}
          />
        </section>
      )}
    </>
  );

  const origin = (
    <section
      aria-label="원산지"
      css={css`
        box-sizing: border-box;
        width: 100%;
        max-width: var(--layout_content_width);
        margin: 52px auto 0;
        padding: 0 10px;
      `}
    >
      <div
        css={css`
          position: relative;
        `}
      >
        <button
          type="button"
          aria-label="원산지 표기 고치기"
          aria-expanded={open === 'origin'}
          data-guide-hot="origin"
          onClick={() => openPart('origin')}
          css={[
            hotCss,
            originTextCss,
            css`
              display: block;
              box-sizing: border-box;
              width: 100%;
              padding: 12px 24px;
              border: 0;
              border-radius: 12px;
              background: none;
              &::after {
                border-radius: 16px;
              }
            `,
          ]}
        >
          <Chip>{hasOrigin(editor.origin) ? '고치기' : '+ 원산지 표기'}</Chip>
          <span
            css={css`
              display: block;
              max-width: 968px;
              min-height: 22px;
              margin: 0 auto;
            `}
          >
            {hasOrigin(editor.origin) && <OriginPairs rows={editor.origin} />}
          </span>
        </button>
        {open === 'origin' && (
          <section
            role="dialog"
            aria-label="원산지 표기 고치기"
            data-guide-panel
            onKeyDown={onPanelKeyDown}
            css={[
              panelCss,
              css`
                top: calc(100% + 10px);
                left: 50%;
                width: 720px;
                transform: translateX(-50%);
                /* Tab 으로 내려가도 칸이 아래에 붙은 버튼 줄에 가리지 않게 */
                input {
                  scroll-margin-bottom: 90px;
                }
              `,
            ]}
          >
            <OriginFields
              rows={editor.origin}
              onChange={editor.setOrigin}
              errors={editor.originErrors}
            />
            {/* 재료가 많아 칸이 길어도 [저장하기]가 늘 보인다 */}
            <div
              css={css`
                position: sticky;
                z-index: 1;
                bottom: 0;
                display: flex;
                justify-content: flex-end;
                gap: 8px;
                margin: 0 -20px -20px;
                padding: 12px 20px 20px;
                border-radius: 0 0 16px 16px;
                background: var(--background_color_02);
              `}
            >
              {footer('origin')}
            </div>
          </section>
        )}
      </div>
      {hasOrigin(editor.origin) && (
        <div
          {...{ inert: '' }}
          css={css`
            opacity: 0.38;
          `}
        >
          <OriginDate date={editor.saved.originUpdatedDate} />
        </div>
      )}
    </section>
  );

  return (
    <>
      <div
        css={css`
          box-sizing: border-box;
          width: 1242px;
          margin: 24px auto 48px;
          border: var(--border_default);
          border-radius: 18px;
          background: var(--background_color_01);
          /* 위쪽 흰 머리가 둥근 테두리 밖으로 나오지 않게 */
          header {
            border-radius: 17px 17px 0 0;
          }
          footer {
            border-radius: 0 0 17px 17px;
          }
        `}
      >
        <MainPage
          restaurant={restaurant}
          canSwitch={false}
          edit={{ restaurantId, date: today, briefing, origin, bell }}
        />
      </div>
      <GuideNotice
        editor={sourceOf(lastPart) ?? editor}
        css={css`
          top: 156px;
        `}
      />
      {next && (
        <AdminDialog
          title="저장하지 않은 내용이 있어요"
          description={
            next === 'close'
              ? '닫으면 고친 내용이 사라져요.'
              : '다른 곳을 고치면 고친 내용이 사라져요.'
          }
          confirmText={next === 'close' ? '저장 안 하고 닫기' : '저장 안 하고 나가기'}
          onCancel={() => setNext(null)}
          onConfirm={() => {
            go(next === 'close' ? null : next);
            setNext(null);
          }}
        />
      )}
    </>
  );
};

interface GuidePreviewProps {
  restaurantId: number;
  editor: GuideEditor;
  notice: NoticeEditor;
}

/** 식당 안내의 첫 탭. 편집 상태는 다른 탭과 같은 것을 쓴다 */
const GuidePreview = ({ restaurantId, ...editors }: GuidePreviewProps) => {
  const info = useQuery({ ...restaurantInfoQuery(restaurantId), ...failOffline });
  const templates = useQuery({
    queryKey: ['restaurantTemplates', restaurantId],
    queryFn: () => fetchTemplates(restaurantId),
    ...failOffline,
  });
  if (!info.data || !templates.data) {
    if (!info.error && !templates.error) return <Loading />;
    return (
      <div
        css={css`
          display: flex;
          justify-content: center;
          padding: 48px 0;
        `}
      >
        <ErrorNotice
          onRetry={() => {
            info.refetch();
            templates.refetch();
          }}
        />
      </div>
    );
  }
  const template = templates.data.find(({ defaultYn }) => defaultYn === 'Y') ?? templates.data[0];
  return (
    <PreviewEditor
      restaurantId={restaurantId}
      restaurant={{
        restaurantName: info.data.restaurantName,
        addressCode: info.data.addressCode,
        template: template?.content ?? null,
        firstRestaurantYn: 'N',
      }}
      {...editors}
    />
  );
};

export default GuidePreview;
