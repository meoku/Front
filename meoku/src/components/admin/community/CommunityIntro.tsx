// 꺼진 탭의 소개와 이용자 화면 예시. 켰는데 아직 글이 없을 때는 할 일만 남는다 (시안 2-9a)
import { css } from '@emotion/react';
import { Heart, MessageSquare } from 'lucide-react';
import { isMobile } from 'react-device-detect';
import { CommunitySettings } from '../../../api/communityAdminApi';
import { PostKind } from '../../../api/communityApi';
import {
  answerCss,
  buttonCss,
  primaryButtonCss,
  segmentCss,
  suggestionNameCss,
  suggestionReasonCss,
  tagCss,
  themeTagCss,
} from '../../community/communityStyles';
import { RESTAURANT_WRITER } from '../../../utils/postText';
import { panelCss } from '../adminStyles';

const TEXT = {
  SUGGESTION: {
    intro: '이용자가 먹고 싶은 메뉴를 적고,\n다른 이용자가 좋아요를 눌러요.',
    todo: '이 탭에 제안이 모여요.\n검토 중, 반영 예정, 어려워요 중 하나로 답해요.',
    // 이용자 화면에서 쓰는 탭 이름
    userTab: '메뉴 제안',
  },
  BOARD: {
    intro: '이용자가 식당에 하고 싶은 말이나\n질문을 자유롭게 써요.',
    todo: '이 탭에 글이 모여요.\n식당 관리자로 댓글을 달고, 문제가 있는 글은 숨겨요.',
    userTab: '게시판',
  },
};

const headCss = css`
  font-size: var(--font_size_14);
  font-weight: var(--font_weight_bold);
  line-height: 20px;
  color: var(--color_05);
  p + & {
    margin-top: 28px;
  }
`;

const textCss = css`
  margin-top: 4px;
  font-size: var(--font_size_16);
  line-height: 1.6;
  color: var(--color_06);
  white-space: pre-line;
`;

/** 식당이 할 일과 이용자에게 보이는 곳 */
export const CommunityGuide = ({ kind, on }: { kind: PostKind; on: boolean }) => {
  const { todo, userTab } = TEXT[kind];
  return (
    <>
      <h2 css={headCss}>식당이 할 일</h2>
      <p css={textCss}>{todo}</p>
      <h2 css={headCss}>이용자에게 보이는 곳</h2>
      <p css={textCss}>
        {on
          ? `이용자 화면의 [주간 식단] 옆에 [${userTab}] 탭이 보여요.`
          : `켜면 이용자 화면의 [주간 식단] 옆에 [${userTab}] 탭이 생겨요.`}
      </p>
    </>
  );
};

const previewCss = css`
  margin-top: 8px;
  border: var(--border_default);
  border-radius: 12px;
  background: var(--background_color_01);
  overflow: hidden;
  line-height: 1.5;
  color: var(--color_05);
  pointer-events: none;
  user-select: none;
`;

const previewTabsCss = css`
  display: flex;
  align-items: stretch;
  gap: 28px;
  height: 48px;
  padding: 0 20px;
  border-bottom: var(--border_default);
  background: var(--background_color_02);
  font-size: var(--font_size_16);
  white-space: nowrap;
  span {
    position: relative;
    display: flex;
    align-items: center;
  }
  span[data-on] {
    font-weight: var(--font_weight_bold);
    color: var(--color_01);
  }
  span[data-on]::after {
    content: '';
    position: absolute;
    right: 0;
    bottom: -1px;
    left: 0;
    height: 2px;
    background: var(--color_01);
  }
  ${isMobile && 'gap: 20px; padding: 0 16px;'}
  b {
    ${isMobile && 'display: none;'}
    align-self: center;
    min-width: 0;
    margin-left: auto;
    overflow: hidden;
    text-overflow: ellipsis;
    font-weight: var(--font_weight_bold);
    color: var(--color_06);
  }
`;

const previewCardCss = css`
  margin: ${isMobile ? '12px' : '12px 20px 16px'};
  border: var(--border_default);
  border-radius: var(--radius_card);
  background: var(--background_color_02);
  > div + div {
    border-top: 1px solid var(--color_02);
  }
`;

const toolCss = css`
  display: flex;
  align-items: center;
  gap: 8px;
  margin: ${isMobile ? '12px 12px 0' : '12px 20px 0'};
`;

const SUGGESTIONS = [
  {
    name: '들깨수제비',
    planned: true,
    text: '날이 추워지니까 고소한 게 생각나요.',
    answer: '10월 셋째 주 점심에 준비할게요.',
    writer: '쫄깃한수제비',
    likes: 32,
  },
  {
    name: '치즈돈까스',
    planned: false,
    text: '치즈가 들어간 것도 먹고 싶어요!',
    answer: '재료를 알아보고 있어요.',
    writer: '바삭한돈까스',
    likes: 19,
  },
];

const POSTS = [
  {
    title: '오늘 훈제오리 맛있었어요',
    answered: true,
    writer: '바삭한돈까스',
    likes: 14,
    comments: 2,
  },
  {
    title: '샐러드팩은 몇 시까지 받나요?',
    answered: true,
    writer: '느긋한우동',
    likes: 3,
    comments: 1,
  },
  {
    title: '12시 30분 줄이 너무 길어요',
    answered: false,
    writer: '든든한비빔밥',
    likes: 21,
    comments: 3,
  },
  { title: '식혜 리필되나요', answered: false, writer: '고소한참깨죽', likes: 2, comments: 0 },
];

const SuggestionPreview = () => (
  <>
    <div css={toolCss}>
      <span css={[segmentCss, pickedCss]}>인기순</span>
      <span css={[segmentCss, segmentTextCss]}>최신순</span>
      <span css={[buttonCss, primaryButtonCss, endCss]}>제안하기</span>
    </div>
    <div css={previewCardCss}>
      {SUGGESTIONS.map(({ name, planned, text, answer, writer, likes }) => (
        <div
          key={name}
          css={css`
            display: flex;
            gap: ${isMobile ? 10 : 16}px;
            padding: ${isMobile ? '14px 12px 10px' : '14px 20px 10px'};
          `}
        >
          <div
            css={css`
              flex: 1;
              min-width: 0;
            `}
          >
            <span css={suggestionNameCss}>{name}</span>{' '}
            <span
              css={[
                planned ? themeTagCss : tagCss,
                css`
                  margin-left: 6px;
                `,
              ]}
            >
              {planned ? '반영 예정' : '검토 중'}
            </span>
            <p css={suggestionReasonCss}>{text}</p>
            <p
              css={[
                answerCss,
                css`
                  margin-top: 8px;
                  padding: 8px 14px;
                `,
              ]}
            >
              <b>{RESTAURANT_WRITER}</b>
              {answer}
            </p>
            <p
              css={css`
                margin-top: 6px;
                font-size: var(--font_size_14);
              `}
            >
              {writer}
            </p>
          </div>
          <span
            css={css`
              box-sizing: border-box;
              display: flex;
              flex: none;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              gap: 6px;
              width: 64px;
              height: 64px;
              border: var(--border_default);
              border-radius: 12px;
              font-size: var(--font_size_14);
              font-weight: var(--font_weight_bold);
              line-height: 1;
            `}
          >
            <Heart size={20} />
            {likes}
          </span>
        </div>
      ))}
    </div>
  </>
);

const pickedCss = css`
  box-sizing: border-box;
  display: flex;
  align-items: center;
  border-color: var(--color_06);
  background: var(--background_color_02);
  font-weight: var(--font_weight_bold);
  color: #000;
`;

const segmentTextCss = css`
  box-sizing: border-box;
  display: flex;
  align-items: center;
`;

const endCss = css`
  margin-left: auto;
`;

const countCss = css`
  display: inline-flex;
  align-items: center;
  gap: 5px;
`;

const BoardPreview = () => (
  <>
    <div css={toolCss}>
      <span css={[buttonCss, primaryButtonCss, endCss]}>글쓰기</span>
    </div>
    <div css={previewCardCss}>
      {POSTS.map(({ title, answered, writer, likes, comments }) => (
        <div
          key={title}
          css={css`
            display: grid;
            grid-template-columns: minmax(0, 1fr) 84px 36px 32px;
            column-gap: 12px;
            align-items: center;
            height: 60px;
            padding: 0 20px;
            font-size: var(--font_size_14);
            ${isMobile &&
            `
              display: flex;
              flex-wrap: wrap;
              column-gap: 10px;
              height: auto;
              padding: 10px 12px;
              > :first-of-type {
                flex: 0 0 100%;
                flex-wrap: wrap;
              }
            `}
          `}
        >
          <span
            css={css`
              display: flex;
              align-items: center;
              gap: 10px;
              font-size: var(--font_size_16);
              color: #000;
            `}
          >
            {title}
            {answered && <span css={themeTagCss}>식당 답변</span>}
          </span>
          <span>{writer}</span>
          <span css={countCss}>
            <Heart size={16} />
            {likes}
          </span>
          <span css={countCss}>
            <MessageSquare size={16} />
            {comments}
          </span>
        </div>
      ))}
    </div>
  </>
);

interface CommunityIntroProps {
  kind: PostKind;
  settings: CommunitySettings;
  restaurantName: string;
}

const CommunityIntro = ({ kind, settings, restaurantName }: CommunityIntroProps) => {
  const shown = {
    SUGGESTION: kind === 'SUGGESTION' || settings.suggestionYn === 'Y',
    BOARD: kind === 'BOARD' || settings.boardYn === 'Y',
  };
  return (
    <section
      aria-label="소개"
      css={[
        panelCss,
        css`
          display: flex;
          gap: 48px;
          width: 100%;
          padding: 28px 32px 32px;
          ${isMobile &&
          `
            flex-direction: column;
            gap: 28px;
            padding: 20px 16px;
            border-radius: var(--radius_mobile);
            line-height: 1.5;
            word-break: keep-all;
          `}
        `,
      ]}
    >
      <div
        css={css`
          flex: 1;
          min-width: 0;
        `}
      >
        <p
          css={css`
            font-size: var(--font_size_20);
            font-weight: var(--font_weight_bold);
            line-height: 1.5;
            color: #000;
            white-space: pre-line;
          `}
        >
          {TEXT[kind].intro}
        </p>
        <CommunityGuide kind={kind} on={false} />
      </div>
      <div
        css={css`
          flex: 0 1 ${isMobile ? 'auto' : '720px'};
          min-width: 0;
        `}
      >
        <h2 css={headCss}>이용자 화면 예시</h2>
        <div
          aria-hidden="true"
          css={[
            previewCss,
            // 휴대폰에서는 진짜 버튼으로 보이지 않게 흐리다 (시안 VoiceM-off)
            isMobile &&
              css`
                & > * {
                  opacity: 0.38;
                }
              `,
          ]}
        >
          <div css={previewTabsCss}>
            <span>주간 식단</span>
            {(['SUGGESTION', 'BOARD'] as const).map(
              (key) =>
                shown[key] && (
                  <span key={key} data-on={key === kind || undefined}>
                    {TEXT[key].userTab}
                  </span>
                ),
            )}
            <b>{restaurantName}</b>
          </div>
          {kind === 'SUGGESTION' ? <SuggestionPreview /> : <BoardPreview />}
        </div>
      </div>
    </section>
  );
};

export default CommunityIntro;
