// SCR-NOTICE-0007 식당 안내: 미리보기에서 눌러 고치거나, 탭을 골라 넓게 고친다 (REQ-12, 2-7·2-12)
import { css } from '@emotion/react';
import { useEffect, useState } from 'react';
import { isMobile } from 'react-device-detect';
import { Navigate } from 'react-router-dom';
import { RestaurantGuide } from '../../api/restaurantApi';
import AdminButton from '../../components/admin/AdminButton';
import AdminDialog from '../../components/admin/AdminDialog';
import AdminHeader from '../../components/admin/AdminHeader';
import BriefingFields from '../../components/admin/BriefingFields';
import OriginFields from '../../components/admin/OriginFields';
import GuidePreviewMobile from '../../components/admin/mobile/GuidePreviewMobile';
import { bottomBarCss } from '../../components/admin/mobile/mobileStyles';
import NoticeFields from '../../components/admin/NoticeFields';
import RestaurantQueryError from '../../components/admin/RestaurantQueryError';
import GuideCard from '../../components/admin/GuideCard';
import GuideNotice from '../../components/admin/GuideNotice';
import { toolbarCss, toolPrimaryCss, toolTabCss } from '../../components/admin/adminStyles';
import Loading from '../../components/common/Loading';
import { briefingBoxCss, BriefingPreview } from '../../components/guide/BriefingBox';
import OriginNote, {
  hasOrigin,
  OriginPairs,
  originTextCss,
} from '../../components/guide/OriginNote';
import { GuidePart, useGuideEditor, useGuideQuery } from '../../hooks/useGuideEditor';
import { useKeyboard } from '../../hooks/useKeyboard';
import { useLeaveGuard } from '../../hooks/useLeaveGuard';
import { useNoticeEditor } from '../../hooks/useNoticeEditor';
import { useAdminRestaurant } from '../../hooks/useMyAccount';
import GuidePreview from './GuidePreview';

type GuideTab = 'preview' | GuidePart | 'notice';

const TABS: { part: GuideTab; label: string }[] = [
  { part: 'preview', label: '미리보기' },
  { part: 'briefing', label: '메인 게시판' },
  { part: 'origin', label: '원산지 표기' },
  { part: 'notice', label: '공지' },
];

interface GuideEditorViewProps {
  restaurantId: number;
  initial: RestaurantGuide;
  onUnsavedChange: (unsaved: boolean) => void;
}

const GuideEditorView = ({ restaurantId, initial, onUnsavedChange }: GuideEditorViewProps) => {
  const editor = useGuideEditor(restaurantId, initial);
  const notice = useNoticeEditor(restaurantId);
  const [tab, setTab] = useState<GuideTab>('preview');
  const [leaving, setLeaving] = useState<GuideTab | null>(null);
  // 휴대폰의 공지 탭은 목록과 쓰기가 나뉜다. 목록에는 [저장하기]가 없다
  const [writing, setWriting] = useState(false);
  // 저장 안 한 것은 지금 탭에만 있다. 옮길 때 묻고 되돌린다
  const unsaved = editor.changed.briefing || editor.changed.origin || notice.changed;
  const saving = editor.saving || notice.saving;
  const canSave = unsaved && !saving;
  const save = () => {
    if (tab === 'notice') notice.submit();
    else if (tab !== 'preview') editor.submit(tab);
  };

  useEffect(() => {
    onUnsavedChange(unsaved);
    return () => onUnsavedChange(false);
  }, [unsaved, onUnsavedChange]);

  // 아이폰은 키보드가 올라와도 화면 높이가 그대로다. 48 은 붙어 있는 탭 줄의 높이
  const keyboard = useKeyboard(48);

  const goTab = (next: GuideTab) => {
    setTab(next);
    setWriting(false);
    if (isMobile) window.scrollTo(0, 0);
  };

  // 저장 중에는 탭을 옮기지 않는다 (응답이 되돌린 칸을 덮지 않게)
  const pick = (next: GuideTab) => {
    if (saving || next === tab) return;
    if (unsaved) setLeaving(next);
    else goTab(next);
  };

  const tabButtons = TABS.map(({ part, label }) => (
    <button
      key={part}
      type="button"
      role="tab"
      aria-selected={tab === part}
      onClick={() => pick(part)}
      css={toolTabCss}
    >
      {label}
    </button>
  ));

  return (
    <>
      {isMobile ? (
        <div role="tablist" aria-label="식당 안내" css={mobileTabsCss}>
          {tabButtons}
        </div>
      ) : (
        // 재료가 많아 길어져도 [저장하기]가 늘 보인다
        <div
          css={[
            toolbarCss,
            css`
              position: sticky;
              top: 0;
              z-index: 10;
            `,
          ]}
        >
          <div
            css={css`
              display: flex;
              align-items: center;
              justify-content: space-between;
              height: 68px;
              padding: 0 40px;
            `}
          >
            <div
              role="tablist"
              aria-label="식당 안내"
              css={css`
                display: flex;
                gap: 24px;
                height: 100%;
              `}
            >
              {tabButtons}
            </div>
            {/* 미리보기는 고치는 칸 안에 [저장하기]가 있다. 바뀐 것이 있을 때만 켜진다. disabled 로 막으면 키보드 초점이 버튼을 떠난다 */}
            {tab !== 'preview' && (
              <AdminButton
                type="button"
                primary
                aria-disabled={!canSave}
                onClick={() => canSave && save()}
                css={[
                  toolPrimaryCss,
                  css`
                    &[aria-disabled='true'] {
                      color: var(--color_05);
                    }
                  `,
                ]}
              >
                {saving ? '저장 중' : '저장하기'}
              </AdminButton>
            )}
          </div>
        </div>
      )}
      {tab === 'preview' ? (
        isMobile ? (
          <GuidePreviewMobile restaurantId={restaurantId} editor={editor} onPick={pick} />
        ) : (
          <GuidePreview restaurantId={restaurantId} editor={editor} notice={notice} />
        )
      ) : (
        <main
          css={[
            css`
              display: flex;
              flex-direction: column;
              gap: 20px;
              box-sizing: border-box;
              /* 카드의 양 끝이 도구 줄의 탭, [저장하기]와 같다 */
              padding: 28px 40px 48px;
            `,
            isMobile &&
              css`
                gap: 16px;
                padding: 16px 16px calc(108px + ${keyboard}px);
                /* 초점이 저절로 옮겨진 칸이 탭 줄이나 고정 줄 뒤에 남지 않게 */
                input,
                textarea,
                [contenteditable] {
                  scroll-margin: 60px 0 120px;
                }
              `,
          ]}
        >
          {tab === 'briefing' && (
            <>
              <GuideCard title="식단표 위에 보이는 모습">
                {editor.sheets.length > 0 ? (
                  <div
                    css={[
                      briefingBoxCss,
                      isMobile &&
                        css`
                          width: 100%;
                          max-width: 324px;
                        `,
                    ]}
                  >
                    <BriefingPreview sheets={editor.sheets} index={editor.sheetIndex} />
                  </div>
                ) : (
                  <p css={emptyCss}>아직 적은 내용이 없어요</p>
                )}
              </GuideCard>
              <GuideCard title="메인 게시판 적기">
                <BriefingFields
                  sheets={editor.sheets}
                  index={editor.sheetIndex}
                  onIndex={editor.setSheetIndex}
                  onChange={editor.setSheets}
                  errors={editor.sheetErrors}
                  monday={editor.monday}
                />
              </GuideCard>
            </>
          )}
          {tab === 'origin' && (
            <>
              <GuideCard title="식단표 아래에 보이는 모습">
                {hasOrigin(editor.origin) && isMobile ? (
                  // 이용자의 휴대폰 식단표가 그리는 그대로. 바깥 여백은 카드의 것을 쓴다
                  <div
                    css={css`
                      section {
                        margin: 0;
                        padding: 0;
                      }
                    `}
                  >
                    <OriginNote rows={editor.origin} date={editor.saved.originUpdatedDate} mobile />
                  </div>
                ) : hasOrigin(editor.origin) ? (
                  <p
                    css={[
                      originTextCss,
                      css`
                        text-align: left;
                      `,
                    ]}
                  >
                    <OriginPairs rows={editor.origin} />
                  </p>
                ) : (
                  <p css={emptyCss}>적은 원산지가 없어요</p>
                )}
              </GuideCard>
              <GuideCard title="재료별 원산지 적기">
                <OriginFields
                  rows={editor.origin}
                  onChange={editor.setOrigin}
                  errors={editor.originErrors}
                />
              </GuideCard>
            </>
          )}
          {tab === 'notice' && (
            <NoticeFields editor={notice} {...(isMobile && { writing, onWriting: setWriting })} />
          )}
        </main>
      )}
      {tab !== 'preview' && (
        <GuideNotice
          editor={tab === 'notice' ? notice : editor}
          // 도구 줄을 가리지 않게 그 아래에 뜬다. 휴대폰은 Toast 의 자리를 그대로 쓴다
          css={
            isMobile
              ? undefined
              : css`
                  top: 156px;
                `
          }
        />
      )}
      {isMobile && tab !== 'preview' && (tab !== 'notice' || writing) && (
        <div data-bottom-bar css={bottomBarCss}>
          <button
            type="button"
            data-primary
            aria-disabled={!canSave}
            onClick={() => canSave && save()}
          >
            {saving ? '저장 중' : '저장하기'}
          </button>
        </div>
      )}
      {leaving && (
        <AdminDialog
          title="저장하지 않은 내용이 있어요"
          description="이동하면 고친 내용이 사라져요."
          confirmText="저장 안 하고 나가기"
          onCancel={() => setLeaving(null)}
          onConfirm={() => {
            if (editor.changed.briefing) editor.reset('briefing');
            if (editor.changed.origin) editor.reset('origin');
            if (notice.changed) notice.reset();
            goTab(leaving);
            setLeaving(null);
          }}
        />
      )}
    </>
  );
};

/** 휴대폰의 탭 줄 (시안 admin-m.css .mt). 폭이 좁으면 남는 폭을 나눠 넷이 한 줄에 선다 */
const mobileTabsCss = css`
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  gap: 4px;
  height: 48px;
  margin-top: 4px;
  padding: 0 6px;
  border-bottom: var(--border_default);
  background: var(--background_color_01);
  button {
    min-width: 48px;
    padding: 0 10px;
    justify-content: center;
  }
  button[aria-selected='true']::after {
    right: 10px;
    left: 10px;
  }
  @media (max-width: 374px) {
    gap: 0;
    button {
      flex: 1 1 auto;
      padding: 0;
    }
    button[aria-selected='true']::after {
      right: 4px;
      left: 4px;
    }
  }
`;

const emptyCss = css`
  font-size: var(--font_size_14);
  color: var(--color_05);
`;

const GuidePage = () => {
  const [unsaved, setUnsaved] = useState(false);
  const blocker = useLeaveGuard(unsaved);
  const { me, ownId, restaurantId } = useAdminRestaurant();
  const { data, error, refetch } = useGuideQuery(restaurantId);

  let content: JSX.Element;
  // 최고 관리자가 식당 번호 없이 오면 식당 관리에서 고른다
  if (restaurantId === undefined)
    content = me ? <Navigate to="/admin/restaurants" replace /> : <Loading />;
  else if (data)
    content = (
      <GuideEditorView
        key={restaurantId}
        restaurantId={restaurantId}
        initial={data}
        onUnsavedChange={setUnsaved}
      />
    );
  else if (error)
    content = (
      <RestaurantQueryError
        error={error}
        ownId={ownId}
        restaurantId={restaurantId}
        onRetry={refetch}
      />
    );
  else content = <Loading />;

  return (
    <>
      <AdminHeader unsaved={unsaved} />
      {content}
      {blocker.state === 'blocked' && (
        <AdminDialog
          title="저장하지 않은 내용이 있어요"
          description="이 화면을 나가면 고친 내용이 사라져요."
          confirmText="저장 안 하고 나가기"
          closeOnBack={false}
          onCancel={blocker.reset}
          onConfirm={blocker.proceed}
        />
      )}
    </>
  );
};

export default GuidePage;
