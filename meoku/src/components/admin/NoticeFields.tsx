// 공지 고치는 칸 (SCR-NOTICE-0005). 식당 안내(2-12 공지 탭)와 미리보기(2-10)가 같이 쓴다
import { css } from '@emotion/react';
import { MessageCircle, Plus } from 'lucide-react';
import { lazy, ReactNode, Suspense, useId, useState } from 'react';
import { NOTICE_MAX, NoticeEditor } from '../../hooks/useNoticeEditor';
import { dotDate } from '../../utils/briefing';
import { formatDate } from '../../utils/dateUtils';
import ErrorNotice from '../common/ErrorNotice';
import { FieldNote } from '../common/LimitText';
import Loading from '../common/Loading';
import ToggleSwitch from '../common/ToggleSwitch';
import { noticeDateCss, PinMark } from '../notice/NoticeBell';
import AdminDialog from './AdminDialog';
import BubbleField from './BubbleField';
import GuideCard from './GuideCard';
import { focusGuideField, guideAddCss, guideDangerCss, guideInputCss } from './guideStyles';

// 편집기는 공지를 쓰는 화면에서만 받는다
const RichTextEditor = lazy(() =>
  import('./RichTextEditor').catch(() => ({
    default: () => <ErrorNotice onRetry={() => window.location.reload()} />,
  })),
);

interface NoticeFieldsProps {
  editor: NoticeEditor;
  /** 미리보기: 좁은 목록, 내용 아래에 [취소]·[저장하기] */
  footer?: ReactNode;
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

/** 칸에 바로 붙는 안내 줄 */
const noteCss = css`
  margin: -8px 0;
  padding: 0 14px;
`;

const NoticeFields = ({ editor, footer }: NoticeFieldsProps) => {
  const id = useId();
  const panel = Boolean(footer);
  const contentHeight = panel ? 180 : 240;
  const [pending, setPending] = useState<number | 'new' | null>(null);
  const [deleting, setDeleting] = useState(false);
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
    if (target === editor.selected) {
      if (target === 'new') focusGuideField('n-title');
      return;
    }
    if (editor.changed) setPending(target);
    else open(target);
  };

  if (editor.query.isError && !editor.query.data)
    return <ErrorNotice onRetry={() => editor.query.refetch()} />;
  if (editor.selected === null) return <Loading />;

  const removeButton = editor.current && (
    <button
      type="button"
      aria-disabled={editor.saving}
      onClick={() => !editor.saving && setDeleting(true)}
      css={guideDangerCss}
    >
      이 공지 지우기
    </button>
  );

  // 새로 쓰는 공지도 목록 맨 위에 골라진 줄로 보인다
  const rows: {
    noticeId: number | 'new';
    title: string;
    date: string;
    pinned: boolean;
    bubble: boolean;
  }[] = [
    ...(editor.selected === 'new'
      ? [
          {
            noticeId: 'new' as const,
            title: editor.draft.title.trim() || '새 공지',
            date: dotDate(formatDate(new Date())),
            pinned: false,
            bubble: false,
          },
        ]
      : []),
    ...editor.list.map(({ noticeId, title, createdDate, pinnedYn, bubbleText }) => ({
      noticeId,
      title,
      date: dotDate(createdDate),
      pinned: pinnedYn === 'Y',
      bubble: Boolean(bubbleText),
    })),
  ];

  // 지우기와 떨어뜨려 카드 머리 줄에 둔다. 미리보기 칸은 머리 줄이 없어 제목 아래 줄 끝에 둔다
  const pinSwitch = (
    <div
      css={css`
        display: flex;
        flex: none;
        align-items: center;
        font-size: var(--font_size_14);
        font-weight: var(--font_weight_bold);
        color: var(--color_06);
      `}
    >
      <label
        htmlFor={`${id}-pin`}
        css={css`
          padding-right: 8px;
          line-height: 24px;
          cursor: pointer;
        `}
      >
        상단 고정
      </label>
      <ToggleSwitch
        id={`${id}-pin`}
        checked={editor.draft.pinnedYn === 'Y'}
        onToggle={(on) => editor.setDraft({ ...editor.draft, pinnedYn: on ? 'Y' : 'N' })}
      />
    </div>
  );
  const titleNote = (
    <FieldNote
      id={`${id}-err-title`}
      error={errorOf('title')?.message}
      hint={`${editor.draft.title.trim().length.toLocaleString()}/${NOTICE_MAX.title.toLocaleString()}자`}
      css={[
        noteCss,
        panel &&
          css`
            margin: 0;
          `,
      ]}
    />
  );

  const form = (
    <>
      <input
        data-guide-field="n-title"
        aria-label="제목"
        placeholder="제목을 적어 주세요"
        aria-invalid={Boolean(errorOf('title'))}
        aria-describedby={`${id}-err-title`}
        value={editor.draft.title}
        onChange={(e) => editor.setDraft({ ...editor.draft, title: e.target.value })}
        css={[
          guideInputCss(Boolean(errorOf('title'))),
          css`
            font-weight: var(--font_weight_bold);
          `,
        ]}
      />
      {panel ? (
        <div
          css={css`
            display: flex;
            align-items: center;
            justify-content: space-between;
            height: 24px;
            margin: -4px 0;
          `}
        >
          {titleNote}
          {pinSwitch}
        </div>
      ) : (
        titleNote
      )}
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
      <FieldNote
        id={`${id}-err-content`}
        error={errorOf('content')?.message}
        hint={`${editor.contentText.length.toLocaleString()}/${NOTICE_MAX.content.toLocaleString()}자`}
        css={noteCss}
      />
      <BubbleField
        // 다른 공지를 고르면 앞 공지에서 뜬 안내를 버린다
        key={editor.selected}
        value={editor.draft.bubbleText}
        onChange={(bubbleText) => editor.setDraft((prev) => ({ ...prev, bubbleText }))}
        replacing={editor.otherBubble?.title}
      />
      <div
        css={css`
          display: flex;
          align-items: center;
          gap: 8px;
          margin-top: 12px;
        `}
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
    </>
  );

  const list = (
    <>
      <button
        type="button"
        aria-disabled={editor.saving}
        onClick={() => pick('new')}
        css={[
          guideAddCss,
          css`
            width: 100%;
          `,
        ]}
      >
        <Plus size={16} strokeWidth={2} aria-hidden="true" />새 공지
      </button>
      {/* 글이 많으면 목록만 스크롤된다 */}
      <ul
        aria-label="공지 목록"
        css={css`
          max-height: ${panel ? 192 : 320}px;
          overflow-y: auto;
        `}
      >
        {rows.map(({ noticeId, title, date, pinned, bubble }) => (
          <li key={noticeId}>
            <button
              type="button"
              aria-current={noticeId === editor.selected || undefined}
              aria-disabled={editor.saving}
              onClick={() => pick(noticeId)}
              css={css`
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
              <b>{title}</b>
              <span css={noticeDateCss}>
                {date}
                {pinned && <PinMark />}
                {bubble && (
                  <MessageCircle size={14} strokeWidth={2} role="img" aria-label="먹구 말풍선" />
                )}
              </span>
            </button>
          </li>
        ))}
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
        {panel ? (
          <>
            <div css={[columnCss, listWidthCss]}>{list}</div>
            <div css={[columnCss, formWidthCss]}>{form}</div>
          </>
        ) : (
          <>
            <GuideCard title="올린 공지" css={listWidthCss}>
              {list}
            </GuideCard>
            <GuideCard title="공지 쓰기" action={pinSwitch} css={formWidthCss}>
              {form}
            </GuideCard>
          </>
        )}
      </div>
      {pending !== null && (
        <AdminDialog
          title="저장하지 않은 내용이 있어요"
          description={
            pending === 'new'
              ? '새 공지를 쓰면 고친 내용이 사라져요.'
              : '다른 공지를 고르면 고친 내용이 사라져요.'
          }
          confirmText="저장 안 하고 이동"
          onCancel={() => setPending(null)}
          onConfirm={() => {
            open(pending);
            setPending(null);
          }}
        />
      )}
      {deleting && (
        <AdminDialog
          title="이 공지를 지울까요?"
          description="지우면 되살릴 수 없어요."
          confirmText="지우기"
          danger
          onCancel={() => setDeleting(false)}
          onConfirm={() => {
            setDeleting(false);
            editor.remove();
          }}
        />
      )}
    </>
  );
};

export default NoticeFields;
