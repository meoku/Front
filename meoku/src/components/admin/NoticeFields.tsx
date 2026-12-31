// 공지 고치는 칸 (SCR-NOTICE-0005). 식당 안내(2-12 공지 탭)와 미리보기(2-10)가 같이 쓴다
import { css } from '@emotion/react';
import { ChevronLeft, MessageCircle, Plus } from 'lucide-react';
import {
  lazy,
  ReactNode,
  Suspense,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { isMobile } from 'react-device-detect';
import { useMoreFocus, useShown } from '../../hooks/useMore';
import { NOTICE_MAX, NoticeEditor } from '../../hooks/useNoticeEditor';
import { usePopupBack } from '../../hooks/usePopupBack';
import { BUBBLE_LINES, BUBBLE_MAX, bubbleProblem } from '../../utils/bubble';
import { dotDate } from '../../utils/briefing';
import { formatDate } from '../../utils/dateUtils';
import { isEnded } from '../../utils/noticeEnd';
import ErrorNotice from '../common/ErrorNotice';
import { FieldNote } from '../common/LimitText';
import Loading from '../common/Loading';
import ToggleSwitch from '../common/ToggleSwitch';
import { noticeDateCss, PinMark } from '../notice/NoticeBell';
import AdminDialog from './AdminDialog';
import AdminMore from './AdminMore';
import BubbleField, { BESIDE } from './BubbleField';
import EndDatePicker from './EndDatePicker';
import GuideCard, { guideFooterCss } from './GuideCard';
import {
  focusGuideField,
  guideAddCss,
  guideButtonCss,
  guideDangerCss,
  guideInputCss,
  guideNoteCss,
} from './guideStyles';

// 편집기는 공지를 쓰는 화면에서만 받는다
const RichTextEditor = lazy(() =>
  import('./RichTextEditor').catch(() => ({
    default: () => <ErrorNotice onRetry={() => window.location.reload()} />,
  })),
);

interface NoticeFieldsProps {
  editor: NoticeEditor;
  /** 미리보기의 고치는 칸: 좁은 목록, 설정은 내용 아래에 */
  panel?: boolean;
  /** PC: [이 공지 삭제] 오른쪽에 놓는 [저장하기] (미리보기는 [취소]도) */
  footer?: ReactNode;
  /** 휴대폰: onWriting 을 넘기면 목록과 쓰기를 나눠 그린다 */
  writing?: boolean;
  onWriting?: (writing: boolean) => void;
}

const columnCss = css`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;
const listWidthCss = css`
  flex: none;
  width: 280px;
`;
const formWidthCss = css`
  flex: 1;
  min-width: 0;
`;

/** 묶음의 한 줄: 왼쪽에 이름, 오른쪽 끝에 고르는 것 */
const lineCss = css`
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 28px;
  font-size: var(--font_size_14);
  font-weight: var(--font_weight_bold);
  color: var(--color_06);
  /* 이름만. 스위치도 label 이다 */
  label[for] {
    flex: 1;
    line-height: 28px;
    cursor: pointer;
  }
`;

/** 휴대폰에서는 누르는 곳이 48 이상이다 */
const tallCss = css`
  height: 48px;
`;

/** 칸에 바로 붙는 안내 줄 */
const noteCss = css`
  ${guideNoteCss};
  margin: -8px 0;
`;

/** 식당 안내(PC): 왼쪽에 쓰는 칸, 오른쪽에 말풍선 보기. 줄마다 두 칸의 위와 아래가 같다. 오른쪽이 340 까지 먼저 준다 */
const besideCss = css`
  display: flex;
  flex-direction: column;
  gap: 12px;
  ${BESIDE} {
    display: grid;
    grid-template-columns: minmax(0, 1fr) clamp(340px, calc(100% - 608px), 410px);
    gap: 0 24px;
    /* 글자 수 */
    > p {
      grid-area: 3 / 1;
      margin: 4px 0 0;
    }
  }
`;

/** 종료일·고정, 말풍선 스위치의 한 줄 상자. 아래 빈 곳 24(좁을 때는 줄 사이 12 와 합쳐서)에 종료일 안내가 들어간다 */
const wideBoxCss = css`
  position: relative;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 32px;
  height: 48px;
  margin-bottom: 12px;
  padding: 0 14px;
  border: var(--border_default);
  border-radius: 10px;
  > div {
    gap: 12px;
  }
  ${BESIDE} {
    margin-bottom: 24px;
  }
`;

const contentCellCss = css`
  display: grid;
  ${BESIDE} {
    grid-area: 2 / 1;
  }
`;

const NoticeFields = ({
  editor,
  panel = false,
  footer,
  writing = false,
  onWriting,
}: NoticeFieldsProps) => {
  const id = useId();
  const split = Boolean(onWriting);
  // 식당 안내(PC)의 공지 탭
  const wide = !panel && !split;
  const listing = split && !writing;
  const contentHeight = panel ? 180 : split ? 240 : 296;
  const [pending, setPending] = useState<number | 'new' | 'list' | null>(null);
  const [deleting, setDeleting] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);
  // 새 공지 줄은 맨 위에 생긴다. 목록을 내린 채 눌러도 보이게 한다
  useEffect(() => {
    if (editor.selected === 'new') listRef.current?.scrollTo({ top: 0 });
  }, [editor.selected]);
  // [목록]과 뒤로 가기는 같다
  const goList = () => {
    // 저장 중이거나 화면을 나갈지 묻는 창(뒤로 가기를 받지 않는다)이 떠 있으면 아무것도 열지 않는다
    if (editor.saving || document.querySelector('dialog[open]')) return;
    if (editor.changed) setPending('list');
    else onWriting?.(false);
  };
  usePopupBack(goList, split && writing);
  // 뒤로 갈 때 브라우저가 자리를 덮어쓰지 않게 직접 되살린다 (이용자 의견과 같다)
  useEffect(() => {
    if (!split) return;
    const before = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => {
      window.history.scrollRestoration = before;
    };
  }, [split]);
  // 목록과 쓰기를 오가면 누른 버튼이 사라진다. 화면 읽기가 자리를 잃지 않게 초점을 옮긴다
  const wasWriting = useRef(writing);
  const deleted = useRef(false);
  const listY = useRef(0);
  useLayoutEffect(() => {
    if (wasWriting.current === writing) return;
    wasWriting.current = writing;
    const viewed = deleted.current ? 'new' : editor.selected;
    deleted.current = false;
    // 새 공지를 쓸 때는 제목으로 간다 (open)
    if (writing && viewed === 'new') return;
    const target = document.querySelector<HTMLElement>(
      writing ? '[data-notice-back]' : `[data-notice="${viewed}"]`,
    );
    // 목록은 보던 자리로. 고정해서 줄이 옮겨 갔으면 그 줄이 보이는 데까지 넘긴다
    if (!writing) window.scrollTo(0, listY.current);
    target?.focus({ preventScroll: true });
    if (!writing && viewed !== 'new') target?.scrollIntoView({ block: 'nearest' });
  }, [writing, editor.selected]);
  // 지우기에 성공해 그 공지가 없어지면 목록으로 간다. 실패하면 남는다
  const removing = useRef<number | null>(null);
  useEffect(() => {
    if (removing.current === null) return;
    if (!editor.list.some((notice) => notice.noticeId === removing.current)) onWriting?.(false);
    else if (editor.saving) return;
    else deleted.current = false;
    removing.current = null;
  }, [editor.list, editor.saving, onWriting]);
  // 휴대폰은 저장이 되면 목록으로 간다. 저장 버튼은 밖에 있어 완료 알림으로 안다.
  // 보낸 글이 목록에 들어와 고친 것이 없어진 뒤에 옮긴다. 실패하면 쓰는 화면에 남는다
  const seenToast = useRef(editor.toast?.id);
  useEffect(() => {
    if (!editor.toast?.done || editor.toast.id === seenToast.current || editor.changed) return;
    seenToast.current = editor.toast.id;
    onWriting?.(false);
  }, [editor.toast, editor.changed, onWriting]);
  const errorOf = (field: string) => editor.errors.find((e) => e.field === field);

  // 새 공지를 누르면 바로 제목을 쓰게 한다
  const open = (target: number | 'new') => {
    editor.select(target);
    if (target === 'new') focusGuideField('n-title');
  };
  // 안 저장한 것이 있으면 다른 글을 고르거나 새 공지를 쓰기 전에 묻는다
  // 저장·지우기 중에는 다른 글로 옮기지 않는다 (응답이 다른 글에 덮이지 않게)
  const pick = (target: number | 'new') => {
    if (editor.saving) return;
    if (listing) {
      // 목록에는 고치던 것이 없다. 있다면 버리지 않고 그대로 보인다
      listY.current = window.scrollY;
      if (!editor.changed) open(target);
      onWriting?.(true);
      window.scrollTo(0, 0);
      return;
    }
    if (target === editor.selected) {
      if (target === 'new') focusGuideField('n-title');
      return;
    }
    if (editor.changed) setPending(target);
    else open(target);
  };

  // 올린 공지는 20개씩. 고른 것이 밖이면 거기까지
  const { shown, showMore } = useShown(
    editor.list.findIndex(({ noticeId }) => noticeId === editor.selected),
  );
  const hasMore = editor.list.length > shown;
  const keepFocus = useMoreFocus('[data-notice]', hasMore);

  if (editor.query.isError && !editor.query.data)
    return <ErrorNotice onRetry={() => editor.query.refetch()} />;
  if (editor.selected === null) return <Loading />;

  const removeButton = editor.current && (
    <button
      type="button"
      aria-disabled={editor.saving}
      onClick={() => !editor.saving && setDeleting(true)}
      css={[guideDangerCss, split && tallCss]}
    >
      이 공지 삭제
    </button>
  );

  // 새로 쓰는 공지도 목록 맨 위에 골라진 줄로 보인다
  const rows: {
    noticeId: number | 'new';
    title: string;
    date: string;
    pinned: boolean;
    bubble: boolean;
    ended: boolean;
  }[] = [
    ...(editor.selected === 'new' && !listing
      ? [
          {
            noticeId: 'new' as const,
            title: editor.draft.title.trim() || '새 공지',
            date: dotDate(formatDate(new Date())),
            pinned: false,
            bubble: false,
            ended: false,
          },
        ]
      : []),
    ...editor.list.slice(0, shown).map((notice) => {
      const { noticeId, title, createdDate, pinnedYn, bubbleYn, endDate } = notice;
      const ended = isEnded(endDate, editor.today);
      return {
        noticeId,
        title,
        date: dotDate(createdDate),
        // 핀과 말풍선 그림은 지금 이용자에게 보이는 공지에만 붙는다
        pinned: pinnedYn === 'Y' && !ended,
        bubble: bubbleYn === 'Y' && !ended,
        ended,
      };
    }),
  ];

  const { draft } = editor;
  const endError = errorOf('end')?.message;
  // 말풍선 때문에 넘친 까닭은 말풍선 아래에 적는다. 내용 아래에는 얼마나 줄일지만 보인다
  const bubbleCount =
    draft.bubbleOn && bubbleProblem(draft.content)
      ? editor.contentText.length > BUBBLE_MAX
        ? `${editor.contentText.length.toLocaleString()}/${BUBBLE_MAX}자 (말풍선을 켠 동안)`
        : `${editor.contentText.split('\n').length}/${BUBBLE_LINES}줄 (말풍선을 켠 동안)`
      : undefined;
  const endLine = (
    <div css={lineCss}>
      공지 종료일
      <EndDatePicker
        // 다른 공지를 고르면 열린 달력을 닫는다
        key={editor.loads}
        value={draft.endDate}
        today={editor.today}
        describedBy={`${id}-end`}
        alignLeft={wide}
        onChange={(endDate) => editor.setDraft((prev) => ({ ...prev, endDate }))}
      />
    </div>
  );
  const endHint = isEnded(draft.endDate, editor.today)
    ? '종료일이 지나 이용자에게 안 보여요. 날짜를 바꾸면 다시 보여요.'
    : wide && draft.bubbleOn && !draft.endDate
      ? '종료일이 없어서 직접 끌 때까지 계속 보여요.'
      : undefined;
  // 줄 사이의 빈 곳에 들어가 아래 줄을 밀지 않는다
  const endNote = (
    <div
      id={`${id}-end`}
      aria-live="polite"
      css={
        // 휴대폰은 안내가 두 줄이 될 수 있어 제자리에 둔다
        !split &&
        css`
          position: absolute;
          top: ${wide ? 48 : 46}px;
          left: 14px;
        `
      }
    >
      {(endError || endHint) && (
        <FieldNote
          error={endError}
          hint={endHint}
          css={css`
            padding: 0;
            ${split &&
            `
              height: auto;
              white-space: normal;
              word-break: keep-all;
            `}
          `}
        />
      )}
    </div>
  );
  const pinLine = (
    <div css={lineCss}>
      <label htmlFor={`${id}-pin`}>상단 고정</label>
      <ToggleSwitch
        id={`${id}-pin`}
        checked={draft.pinnedYn === 'Y'}
        onToggle={(on) => editor.setDraft((prev) => ({ ...prev, pinnedYn: on ? 'Y' : 'N' }))}
      />
    </div>
  );
  const bubbleLine = (
    <div css={lineCss}>
      <label htmlFor={`${id}-bubble`}>먹구 말풍선으로도 알리기</label>
      <ToggleSwitch
        id={`${id}-bubble`}
        checked={draft.bubbleOn}
        onToggle={(bubbleOn) => editor.setDraft((prev) => ({ ...prev, bubbleOn }))}
      />
    </div>
  );
  const bubble = (wide || draft.bubbleOn) && (
    <BubbleField
      title={draft.title}
      content={draft.content}
      other={editor.otherBubble?.title}
      replaces={!endError && !bubbleCount}
      endless={!draft.endDate}
      reserve={panel}
      beside={wide}
      on={draft.bubbleOn}
    />
  );

  // 아래 빈 곳 20 에 오류 문구가 들어가 아래를 밀지 않는다
  const titleField = (
    <div
      css={css`
        position: relative;
        margin-bottom: 8px;
      `}
    >
      <input
        data-guide-field="n-title"
        aria-label="제목"
        placeholder="제목을 적어 주세요"
        aria-invalid={Boolean(errorOf('title'))}
        aria-describedby={`${id}-count-title ${id}-err-title`}
        value={editor.draft.title}
        onChange={(e) => editor.setDraft({ ...editor.draft, title: e.target.value })}
        css={[
          guideInputCss(Boolean(errorOf('title'))),
          css`
            padding-right: 76px;
            font-weight: var(--font_weight_bold);
          `,
          isMobile &&
            css`
              height: 48px;
              font-size: var(--font_size_16);
            `,
        ]}
      />
      {/* 글자 수가 한 줄을 차지하지 않게 칸 안에 둔다 */}
      <span
        id={`${id}-count-title`}
        css={css`
          position: absolute;
          top: 0;
          right: 14px;
          line-height: ${isMobile ? 48 : 44}px;
          font-size: var(--font_size_12);
          color: var(--color_05);
          pointer-events: none;
        `}
      >
        {editor.draft.title.trim().length.toLocaleString()}/{NOTICE_MAX.title.toLocaleString()}자
      </span>
      <FieldNote
        id={`${id}-err-title`}
        error={errorOf('title')?.message}
        css={css`
          position: absolute;
          top: 100%;
          left: 0;
          padding: 0 14px;
        `}
      />
    </div>
  );
  const contentField = (
    <Suspense
      fallback={
        <div
          css={[
            guideInputCss(),
            css`
              height: ${contentHeight}px;
            `,
          ]}
        />
      }
    >
      <RichTextEditor
        key={editor.loads}
        field="n-content"
        label="내용"
        placeholder="내용을 적어 주세요"
        height={contentHeight}
        invalid={Boolean(errorOf('content'))}
        describedBy={`${id}-err-content`}
        initialValue={editor.draft.content}
        onChange={(content) => editor.setDraft((prev) => ({ ...prev, content }))}
      />
    </Suspense>
  );
  const contentNote = (
    <FieldNote
      id={`${id}-err-content`}
      error={bubbleCount ?? errorOf('content')?.message}
      hint={`${editor.contentText.length.toLocaleString()}/${(draft.bubbleOn ? BUBBLE_MAX : NOTICE_MAX.content).toLocaleString()}자`}
      css={noteCss}
    />
  );
  const buttons = (
    <div
      css={
        wide
          ? guideFooterCss
          : css`
              display: flex;
              align-items: center;
              gap: 8px;
              min-height: 44px;
              margin-top: 12px;
            `
      }
    >
      <span
        css={css`
          margin-right: auto;
        `}
      >
        {removeButton}
      </span>
      {footer}
    </div>
  );

  const form = wide ? (
    <>
      {titleField}
      <div css={besideCss}>
        <div css={wideBoxCss}>
          {endLine}
          {pinLine}
          {endNote}
        </div>
        <div
          css={[
            wideBoxCss,
            css`
              ${BESIDE} {
                grid-area: 1 / 2;
              }
            `,
          ]}
        >
          {bubbleLine}
        </div>
        <div css={contentCellCss}>{contentField}</div>
        {contentNote}
        {bubble}
      </div>
      {buttons}
    </>
  ) : (
    <>
      {titleField}
      {contentField}
      {contentNote}
      {/* 공지가 이용자에게 어떻게 보일지 정하는 묶음 */}
      <div>
        <div
          css={css`
            position: relative;
            box-sizing: border-box;
            display: flex;
            flex-direction: column;
            gap: ${split ? 4 : 28}px;
            padding: ${split ? '8px 14px' : '16px 14px'};
            border: var(--border_default);
            border-radius: 10px;
            ${split &&
            css`
              > div:not([id]) {
                height: 48px;
                label[for] {
                  line-height: 48px;
                }
              }
            `}
          `}
        >
          {endLine}
          {endNote}
          {pinLine}
          {bubbleLine}
        </div>
        {bubble}
      </div>
      {buttons}
    </>
  );

  const list = (
    <>
      <button
        type="button"
        data-notice="new"
        aria-disabled={editor.saving}
        onClick={() => pick('new')}
        css={[
          guideAddCss,
          css`
            width: 100%;
          `,
          split && tallCss,
        ]}
      >
        <Plus size={16} strokeWidth={2} aria-hidden="true" />새 공지
      </button>
      {/* 글이 많으면 목록만 스크롤된다 */}
      <ul
        ref={listRef}
        aria-label="공지 목록"
        css={css`
          max-height: ${panel ? '192px' : split ? 'none' : '320px'};
          overflow-y: auto;
        `}
      >
        {rows.map(({ noticeId, title, date, pinned, bubble, ended }) => (
          <li key={noticeId}>
            <button
              type="button"
              data-notice={noticeId}
              aria-current={(!listing && noticeId === editor.selected) || undefined}
              aria-disabled={editor.saving}
              onClick={() => pick(noticeId)}
              css={css`
                /* 휴대폰: 위에 붙은 탭 줄에 가리지 않게 */
                ${split && 'scroll-margin: 60px 0 16px;'}
                box-sizing: border-box;
                display: flex;
                flex-direction: column;
                justify-content: center;
                gap: 6px;
                width: 100%;
                height: 64px;
                padding: 0 12px;
                border: 0;
                border-bottom: var(--border_default);
                background: none;
                font-family: inherit;
                text-align: left;
                cursor: pointer;
                b {
                  width: 100%;
                  overflow: hidden;
                  text-overflow: ellipsis;
                  white-space: nowrap;
                  font-size: var(--font_size_14);
                  font-weight: var(--font_weight_regular);
                  color: var(--color_06);
                }
                span {
                  font-size: var(--font_size_12);
                  color: var(--color_05);
                }
                &[aria-current='true'] {
                  background: var(--color_02);
                }
                &[aria-current='true'] b {
                  font-weight: var(--font_weight_bold);
                  color: #000;
                }
                &[aria-disabled='true'] {
                  cursor: not-allowed;
                }
                &:focus-visible {
                  outline: 2px solid var(--color_06);
                  outline-offset: -2px;
                }
              `}
            >
              <b style={ended ? { color: 'var(--color_05)' } : undefined}>{title}</b>
              <span css={noticeDateCss}>
                {date}
                {ended && (
                  <strong
                    css={css`
                      margin-left: 4px;
                      font-weight: var(--font_weight_bold);
                    `}
                  >
                    끝남
                  </strong>
                )}
                {pinned && <PinMark />}
                {bubble && (
                  <MessageCircle size={14} strokeWidth={2} role="img" aria-label="먹구 말풍선" />
                )}
              </span>
            </button>
          </li>
        ))}
        {hasMore && (
          <li>
            <AdminMore
              onClick={() => {
                keepFocus();
                showMore();
              }}
            />
          </li>
        )}
      </ul>
    </>
  );

  return (
    <>
      <div
        css={css`
          display: flex;
          align-items: flex-start;
          gap: 20px;
        `}
      >
        {split ? (
          <div css={[columnCss, formWidthCss]}>
            {listing ? (
              <GuideCard title="올린 공지">{list}</GuideCard>
            ) : (
              <>
                <button
                  type="button"
                  data-notice-back
                  aria-disabled={editor.saving}
                  onClick={goList}
                  css={[
                    guideButtonCss(),
                    css`
                      display: flex;
                      align-self: flex-start;
                      align-items: center;
                      gap: 6px;
                      height: 48px;
                      padding: 0 16px 0 12px;
                    `,
                  ]}
                >
                  <ChevronLeft size={18} strokeWidth={2} aria-hidden="true" />
                  목록
                </button>
                <GuideCard title={editor.current ? '공지 고치기' : '공지 쓰기'}>{form}</GuideCard>
              </>
            )}
          </div>
        ) : panel ? (
          <>
            <div css={[columnCss, listWidthCss]}>{list}</div>
            <div css={[columnCss, formWidthCss]}>{form}</div>
          </>
        ) : (
          <>
            <GuideCard title="올린 공지" css={listWidthCss}>
              {list}
            </GuideCard>
            <GuideCard title={editor.current ? '공지 고치기' : '공지 쓰기'} css={formWidthCss}>
              {form}
            </GuideCard>
          </>
        )}
      </div>
      {pending !== null && (
        <AdminDialog
          title="저장하지 않은 내용이 있어요"
          description={
            pending === 'list'
              ? '목록으로 가면 고친 내용이 사라져요.'
              : pending === 'new'
                ? '새 공지를 쓰면 고친 내용이 사라져요.'
                : '다른 공지를 고르면 고친 내용이 사라져요.'
          }
          confirmText="저장 안 하고 나가기"
          onCancel={() => setPending(null)}
          onConfirm={() => {
            if (pending === 'list') {
              editor.reset();
              onWriting?.(false);
            } else open(pending);
            setPending(null);
          }}
        />
      )}
      {deleting && (
        <AdminDialog
          title="이 공지를 삭제할까요?"
          description={
            editor.current?.bubbleYn === 'Y' && !isEnded(editor.current.endDate, editor.today)
              ? '삭제하면 되살릴 수 없어요. 먹구 말풍선도 같이 내려가요.'
              : '삭제하면 되살릴 수 없어요.'
          }
          confirmText="삭제"
          danger
          onCancel={() => setDeleting(false)}
          onConfirm={() => {
            setDeleting(false);
            if (split) {
              removing.current = editor.current?.noticeId ?? null;
              deleted.current = true;
            }
            editor.remove();
          }}
        />
      )}
    </>
  );
};

export default NoticeFields;
