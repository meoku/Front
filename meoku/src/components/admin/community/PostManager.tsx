// 관리 화면의 글과 메뉴 제안: 왼쪽 목록, 오른쪽 고른 글. 숨긴 것도 모두 보인다 (BR-COMMUNITY-0006)
import { css } from '@emotion/react';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AdminPost,
  clearPostReports,
  CommunitySettings,
  fetchAdminPost,
  fetchAdminPosts,
  Report,
  reportsQuery,
  setPostHidden,
} from '../../../api/communityAdminApi';
import { PostKind, SuggestionType } from '../../../api/communityApi';
import { getErrorMessage, getErrorStatus } from '../../../utils/apiError';
import {
  ANSWER_STATUS,
  emptySuggestions,
  postDay,
  postTime,
  REPORT_REASONS,
  TYPE_PARAMS,
  typeOfParam,
  writerName,
} from '../../../utils/postText';
import ErrorNotice from '../../common/ErrorNotice';
import Loading from '../../common/Loading';
import { emptyCss, metaCss, tagCss, themeTagCss } from '../../community/communityStyles';
import EncoreLine from '../../community/EncoreLine';
import SuggestionTypeSelect from '../../community/SuggestionTypeSelect';
import AdminButton from '../AdminButton';
import Toast from '../Toast';
import { dotCss, panelCss, toolbarCss, toolTabCss } from '../adminStyles';
import AdminComments from './AdminComments';
import AnswerForm from './AnswerForm';
import CommunityIntro, { CommunityGuide } from './CommunityIntro';
import CommunitySwitch from './CommunitySwitch';
import ReactionPanel from './ReactionPanel';
import ReportStrip, { reportTotal } from './ReportStrip';

const listItemCss = css`
  display: block;
  box-sizing: border-box;
  width: 100%;
  height: 76px;
  padding: 0 20px;
  border: 0;
  border-bottom: 1px solid var(--color_02);
  background: none;
  font-family: inherit;
  text-align: left;
  color: #000;
  cursor: pointer;
  &:last-child {
    border-bottom: 0;
  }
  &:hover {
    background: var(--background_color_01);
  }
  &[aria-current='true'] {
    background: var(--color_02);
  }
  &:focus-visible {
    outline: 2px solid var(--color_06);
    outline-offset: -2px;
  }
  &:disabled {
    background: none;
    color: var(--color_05);
    cursor: default;
  }
`;

interface ListItemProps {
  post: AdminPost;
  kind: PostKind;
  selected: boolean;
  onSelect: () => void;
}

const ListItem = ({ post, kind, selected, onSelect }: ListItemProps) => (
  <button
    type="button"
    aria-current={selected}
    disabled={post.locked}
    onClick={onSelect}
    css={listItemCss}
  >
    <span
      css={css`
        display: flex;
        align-items: center;
        gap: 8px;
        height: 24px;
      `}
    >
      <span
        css={css`
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          font-size: var(--font_size_16);
          font-weight: ${selected ? 'var(--font_weight_bold)' : 'var(--font_weight_regular)'};
        `}
      >
        {post.locked ? `운영자가 숨긴 ${kind === 'BOARD' ? '글' : '제안'}` : post.title}
      </span>
      {post.hiddenBy && !post.locked && <span css={tagCss}>숨김</span>}
      {post.restaurantAnswered && <span css={themeTagCss}>식당 답변</span>}
      {post.answerStatus && (
        <span css={post.answerStatus === 'PLANNED' ? themeTagCss : tagCss}>
          {ANSWER_STATUS[post.answerStatus]}
        </span>
      )}
    </span>
    <span
      css={css`
        display: flex;
        gap: 10px;
        margin-top: 4px;
        font-size: var(--font_size_12);
        line-height: 18px;
        color: var(--color_05);
      `}
    >
      {post.suggestionType === 'ENCORE' && (
        <b
          css={css`
            font-weight: var(--font_weight_bold);
            color: var(--color_06);
          `}
        >
          앵콜
        </b>
      )}
      {!post.locked && <span>{writerName(post.nickname)}</span>}
      <span>{postDay(post.createdDate)}</span>
      {!post.locked && <span>좋아요 {post.likeCount}</span>}
      {!post.locked && kind === 'BOARD' && <span>댓글 {post.commentCount}</span>}
    </span>
  </button>
);

const listTitleCss = css`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const ReportItem = ({
  report,
  selected,
  onSelect,
}: {
  report: Report;
  selected: boolean;
  onSelect: () => void;
}) => (
  <button type="button" aria-current={selected} onClick={onSelect} css={listItemCss}>
    <span
      css={css`
        display: flex;
        align-items: center;
        gap: 8px;
        height: 24px;
        font-size: var(--font_size_16);
      `}
    >
      <span
        css={[
          listTitleCss,
          selected &&
            css`
              font-weight: var(--font_weight_bold);
            `,
        ]}
      >
        {report.text}
      </span>
      {report.hiddenBy && <span css={tagCss}>숨김</span>}
    </span>
    <span
      css={css`
        display: flex;
        gap: 10px;
        margin-top: 4px;
        font-size: var(--font_size_12);
        line-height: 18px;
        color: var(--color_05);
      `}
    >
      <span>{report.commentId !== null ? '댓글' : report.kind === 'BOARD' ? '글' : '제안'}</span>
      <span>신고 {reportTotal(report.reports)}</span>
      {report.reports.map(({ reason, count }) => (
        <span key={reason}>
          {REPORT_REASONS[reason]} {count}
        </span>
      ))}
    </span>
  </button>
);

interface PostDetailProps {
  restaurantId: number;
  restaurantName: string;
  writer: string;
  kind: PostKind;
  postId: number;
  /** 실패한 이유 */
  notify: (text: string) => void;
  /** 신고 목록에서 고른 댓글 */
  focusId: number | null;
  /** 신고를 처리했다 */
  onHandled: () => void;
  /** 처음부터 없는 글이다 */
  onMissing: () => void;
}

const PostDetail = ({
  restaurantId,
  restaurantName,
  kind,
  postId,
  notify,
  writer,
  focusId,
  onHandled,
  onMissing,
}: PostDetailProps) => {
  const what = kind === 'BOARD' ? '글' : '제안';
  const queryClient = useQueryClient();
  const queryKey = ['adminCommunity', restaurantId, 'post', postId];
  const {
    data: post,
    error,
    refetch,
  } = useQuery({ queryKey, queryFn: () => fetchAdminPost(restaurantId, postId) });
  const [pending, setPending] = useState(false);
  // 그사이 지워졌거나 최고 관리자가 숨겼으면 왼쪽의 두 목록도 다시 읽는다
  const lost = getErrorStatus(error) === 404 || post?.locked === true;
  useEffect(() => {
    if (!lost) return;
    queryClient.invalidateQueries({ queryKey: ['adminCommunity', restaurantId, 'posts'] });
    queryClient.invalidateQueries({ queryKey: ['adminCommunity', restaurantId, 'reports'] });
  }, [lost, queryClient, restaurantId]);

  const missing = !post && getErrorStatus(error) === 404;
  useEffect(() => {
    if (missing) onMissing();
  }, [missing, onMissing]);

  if (getErrorStatus(error) === 404) return <p css={emptyCss}>쓴 사람이 지운 {what}이에요</p>;
  if (!post) return error ? <ErrorNotice onRetry={() => refetch()} /> : <Loading clickThrough />;
  // 보는 사이에 최고 관리자가 숨겼다
  if (post.locked) return <p css={emptyCss}>운영자가 숨긴 {what}이에요</p>;

  /** 숨기기·되돌리기·[문제없음]. 답하기는 신고를 처리한 것이 아니다 */
  const change = async (task: () => Promise<unknown>, handles = true) => {
    if (pending) return;
    setPending(true);
    try {
      // 저장하기 전에 읽던 옛 값이 늦게 와서 덮지 않게 한다
      await queryClient.cancelQueries({ queryKey });
      await task();
      await refetch();
      if (handles && post.reports.length > 0) onHandled();
    } catch (err) {
      notify(getErrorMessage(err, '저장하지 못했어요. 다시 시도해 주세요.'));
      refetch();
      queryClient.invalidateQueries({ queryKey: ['adminCommunity', restaurantId, 'reports'] });
    } finally {
      setPending(false);
      queryClient.invalidateQueries({ queryKey: ['adminCommunity', restaurantId, 'posts'] });
    }
  };

  return (
    <>
      <div
        css={css`
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 4px 10px;
        `}
      >
        <h1
          css={css`
            font-size: var(--font_size_20);
            font-weight: var(--font_weight_bold);
            line-height: 1.4;
            color: ${post.hiddenBy ? 'var(--color_05)' : '#000'};
            overflow-wrap: anywhere;
          `}
        >
          {post.title}
        </h1>
        {post.hiddenBy && <span css={tagCss}>숨김</span>}
      </div>
      {post.suggestionType === 'ENCORE' && <EncoreLine served={post.lastServed} label />}
      <div css={metaCss}>
        <b>{writerName(post.nickname)}</b>
        <span>{postTime(post.createdDate)}</span>
        {post.edited && <span>수정됨</span>}
        <span>좋아요 {post.likeCount}</span>
        {post.reports.length === 0 && (
          <AdminButton
            type="button"
            small
            aria-disabled={pending}
            onClick={() => change(() => setPostHidden(restaurantId, postId, !post.hiddenBy))}
            css={css`
              margin-left: auto;
            `}
          >
            {post.hiddenBy ? '되돌리기' : '숨기기'}
          </AdminButton>
        )}
      </div>
      <p
        css={css`
          max-width: 820px;
          margin-top: 12px;
          font-size: var(--font_size_16);
          line-height: 1.75;
          color: ${post.hiddenBy ? 'var(--color_05)' : '#000'};
          white-space: pre-line;
          overflow-wrap: anywhere;
        `}
      >
        {post.content}
      </p>
      {post.reports.length > 0 && (
        <ReportStrip
          reports={post.reports}
          hidden={post.hiddenBy !== null}
          pending={pending}
          onHide={() => change(() => setPostHidden(restaurantId, postId, true))}
          onClear={() => change(() => clearPostReports(restaurantId, post))}
        />
      )}
      {post.kind === 'SUGGESTION' ? (
        <AnswerForm
          // 다른 관리자가 답을 바꿨으면 그 답으로 다시 그린다
          key={`${post.answerStatus}:${post.answerText}`}
          restaurantId={restaurantId}
          writer={writer}
          post={post}
          pending={pending}
          onSave={(task) => change(task, false)}
        />
      ) : (
        <AdminComments
          restaurantId={restaurantId}
          restaurantName={restaurantName}
          writer={writer}
          postId={postId}
          notify={notify}
          focusId={focusId}
          onHandled={onHandled}
        />
      )}
    </>
  );
};

const listCss = [
  panelCss,
  css`
    flex: none;
    width: 420px;
    padding: 0;
    overflow: hidden;
  `,
];

interface PostManagerProps {
  restaurantId: number;
  restaurantName: string;
  /** 쓰는 관리자의 아이디 */
  writer: string;
  settings: CommunitySettings;
}

const TABS = ['suggestion', 'board', 'reaction', 'report'] as const;
type Tab = (typeof TABS)[number];
/** 글 목록이 있는 탭 */
const isPostTab = (tab: Tab | null) => tab === 'suggestion' || tab === 'board';

const isSame = (a: Report, b: Report) => a.postId === b.postId && a.commentId === b.commentId;

const PostManager = ({ restaurantId, restaurantName, writer, settings }: PostManagerProps) => {
  // 새로고침해도 보던 탭과 글이 그대로 열리게 주소에 적는다
  const [params, setParams] = useSearchParams();
  const [opened] = useState(() => ({
    tab: TABS.find((key) => key === params.get('tab')) ?? null,
    postId: Number(params.get('post')) || undefined,
    commentId: Number(params.get('comment')) || null,
  }));
  const [tab, setTab] = useState<Tab | null>(opened.tab);
  const kind: PostKind = tab === 'board' ? 'BOARD' : 'SUGGESTION';
  const [type, setType] = useState<SuggestionType | undefined>(() =>
    typeOfParam(params.get('type')),
  );
  /** 목록에 거는 종류. 게시판에는 걸지 않는다 */
  const listType = kind === 'SUGGESTION' ? type : undefined;
  const [picked, setPicked] = useState<Partial<Record<PostKind, number>>>(
    opened.postId && isPostTab(opened.tab) ? { [kind]: opened.postId } : {},
  );
  const [pickedReport, setPickedReport] = useState<Report | null>(null);
  const {
    data: reports,
    isError: reportsFailed,
    isFetchedAfterMount: reportsRead,
    refetch: refetchReports,
  } = useQuery(reportsQuery(restaurantId));
  const { boardYn, suggestionYn } = settings;
  // 처리할 신고, 켜진 첫 탭 순서로 연다. 맨 윗줄이 담아 둔 옛 수가 아니라 새로 읽은 것으로 한 번만 정한다
  useEffect(() => {
    if (!reportsRead) return;
    const first = suggestionYn === 'N' && boardYn === 'Y' ? 'board' : 'suggestion';
    setTab((prev) => prev ?? (reports?.length ? 'report' : first));
  }, [reports, reportsRead, boardYn, suggestionYn]);
  useEffect(() => {
    if (!reportsRead || !reports) return;
    const last = reports.find(
      ({ postId, commentId }) => postId === opened.postId && commentId === opened.commentId,
    );
    setPickedReport((prev) => prev ?? last ?? reports[0] ?? null);
  }, [reports, reportsRead, opened]);
  /** 보던 신고를 처리했으면 다음 신고를 연다. 아직 목록에 있으면(그사이 다른 것을 골랐거나 같은 글의 다른 신고) 그대로 둔다 */
  const openNext = async () => {
    const left = (await refetchReports()).data;
    if (left) {
      setPickedReport((prev) =>
        prev && left.some((report) => isSame(report, prev)) ? prev : (left[0] ?? null),
      );
    }
  };
  const [notice, setNotice] = useState<{ id: number; text: string } | null>(null);
  const {
    data,
    refetch,
    isError,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useInfiniteQuery({
    queryKey: ['adminCommunity', restaurantId, 'posts', kind, listType ?? 'all'],
    queryFn: ({ pageParam }) => fetchAdminPosts(restaurantId, kind, listType, pageParam),
    enabled: tab !== 'reaction',
    initialPageParam: undefined as number | undefined,
    getNextPageParam: ({ items, hasMore }) =>
      hasMore ? items[items.length - 1]?.postId : undefined,
  });

  const posts = data?.pages.flatMap(({ items }) => items);
  // 처음에는 볼 수 있는 첫 글을 연다. 새 글이 올라와도 보던 글이 바뀌지 않게 한 번만 고른다
  const first = posts?.find(({ locked }) => !locked)?.postId;
  useEffect(() => {
    if (first !== undefined) setPicked((prev) => ({ ...prev, [kind]: prev[kind] ?? first }));
  }, [first, kind]);

  // 주소에 적힌 글이 지워졌거나 다른 식당의 글이면 첫 글을 연다
  const dropOpened = useCallback(
    () =>
      setPicked((prev) =>
        opened.postId && prev[kind] === opened.postId ? { ...prev, [kind]: first } : prev,
      ),
    [opened, kind, first],
  );

  const reportList = !reports ? (
    reportsFailed ? (
      <ErrorNotice onRetry={() => refetchReports()} />
    ) : (
      <Loading clickThrough />
    )
  ) : (
    <section aria-label="처리할 신고" css={listCss}>
      {reports.length === 0 && <p css={emptyCss}>처리할 신고가 없어요</p>}
      {reports.map((report) => (
        <ReportItem
          key={`${report.postId}-${report.commentId}`}
          report={report}
          selected={pickedReport !== null && isSame(report, pickedReport)}
          onSelect={() => setPickedReport(report)}
        />
      ))}
    </section>
  );

  const postList = !posts ? (
    isError ? (
      <ErrorNotice onRetry={() => refetch()} />
    ) : (
      <Loading clickThrough />
    )
  ) : (
    <section aria-label={kind === 'BOARD' ? '글 목록' : '제안 목록'} css={listCss}>
      {posts.length === 0 && (
        <p css={emptyCss}>{kind === 'BOARD' ? '아직 글이 없어요.' : emptySuggestions(listType)}</p>
      )}
      {posts.map((post) => (
        <ListItem
          key={post.postId}
          post={post}
          kind={kind}
          selected={post.postId === picked[kind]}
          onSelect={() => setPicked((prev) => ({ ...prev, [kind]: post.postId }))}
        />
      ))}
      {hasNextPage && (
        <div
          css={css`
            display: flex;
            justify-content: center;
            padding: 12px;
          `}
        >
          <AdminButton
            type="button"
            aria-disabled={isFetchingNextPage}
            onClick={() => !isFetchingNextPage && fetchNextPage()}
          >
            {isFetchNextPageError ? '다시 시도' : '더보기'}
          </AdminButton>
        </div>
      )}
      {isFetchingNextPage && <Loading clickThrough />}
    </section>
  );

  const shownId =
    tab === 'report' ? pickedReport?.postId : tab === 'reaction' ? undefined : picked[kind];
  const commentId = tab === 'report' ? pickedReport?.commentId : null;
  useEffect(() => {
    if (tab === null) return;
    setParams(
      (prev) => {
        // 최고 관리자가 고른 식당(restaurantId)은 그대로 둔다
        prev.set('tab', tab);
        if (tab === 'suggestion' && type) prev.set('type', TYPE_PARAMS[type]);
        else prev.delete('type');
        if (shownId) prev.set('post', String(shownId));
        else prev.delete('post');
        if (commentId) prev.set('comment', String(commentId));
        else prev.delete('comment');
        return prev;
      },
      { replace: true },
    );
  }, [tab, type, shownId, commentId, setParams]);
  const shownKind = (tab === 'report' && pickedReport?.kind) || kind;
  const on = (kind === 'BOARD' ? boardYn : suggestionYn) === 'Y';
  // 종류를 골라 0개인 것은 제안이 아예 없는 것이 아니다
  const empty = isPostTab(tab) && !listType && posts?.length === 0;
  const typeShown = tab === 'suggestion' && (on || !empty);
  const tabs: { key: Tab; label: string }[] = [
    { key: 'suggestion', label: '메뉴 제안' },
    { key: 'board', label: '이용자 게시판' },
    { key: 'reaction', label: '메뉴 반응' },
  ];
  // 마지막 신고를 처리해도 보고 있는 동안에는 남는다
  if (reports?.length || tab === 'report') {
    tabs.push({ key: 'report', label: reports ? `신고 ${reports.length}` : '신고' });
  }

  return (
    <>
      <div
        css={[
          toolbarCss,
          css`
            box-sizing: border-box;
            height: 68px;
            padding: 0 40px;
          `,
        ]}
      >
        <div
          role="tablist"
          aria-label="이용자 의견"
          css={css`
            display: flex;
            gap: 24px;
            height: 100%;
          `}
        >
          {tabs.map(({ key, label }) => {
            const dot = key === 'report' && Boolean(reports?.length);
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                css={[
                  toolTabCss,
                  dot &&
                    css`
                      gap: 6px;
                      font-weight: var(--font_weight_bold);
                      color: var(--color_06);
                    `,
                ]}
              >
                {label}
                {dot && <span aria-hidden="true" css={dotCss} />}
              </button>
            );
          })}
        </div>
      </div>
      {/* [신고]에서는 자리만 남는다. 카드 높이가 같고, 저장하는 사이에 탭을 옮겨도 잠금과 실패 알림이 남는다 */}
      <div
        css={css`
          display: flex;
          align-items: center;
          gap: 20px;
          ${tab === 'reaction' ? 'height: 0;' : 'min-height: 44px; padding: 20px 40px 0;'}
          font-size: var(--font_size_14);
          color: var(--color_05);
        `}
      >
        <div
          css={css`
            display: flex;
            align-items: center;
            justify-content: space-between;
            /* 고르는 칸을 아래 목록의 오른쪽 끝에 맞춘다 */
            ${typeShown && 'width: 420px;'}
          `}
        >
          <CommunitySwitch
            restaurantId={restaurantId}
            settings={settings}
            field={kind === 'BOARD' ? 'boardYn' : 'suggestionYn'}
            name={kind === 'BOARD' ? '이용자 게시판' : '메뉴 제안'}
            hidden={!isPostTab(tab)}
          />
          {typeShown && (
            <SuggestionTypeSelect
              type={type}
              onChange={setType}
              css={css`
                height: 36px;
              `}
            />
          )}
        </div>
        {isPostTab(tab) && !on && posts && posts.length > 0 && (
          <span>
            지금은 이용자에게 안 보여요. 켜면 남은 {kind === 'BOARD' ? '글이' : '제안이'} 다시
            보여요.
          </span>
        )}
      </div>
      {tab === 'reaction' && <ReactionPanel restaurantId={restaurantId} />}
      <main
        css={css`
          display: ${tab === 'reaction' ? 'none' : 'flex'};
          align-items: flex-start;
          gap: 20px;
          padding: 12px 40px 56px;
        `}
      >
        {tab === null ? (
          <Loading clickThrough />
        ) : tab === 'report' ? (
          reportList
        ) : empty && !on ? (
          <CommunityIntro kind={kind} settings={settings} restaurantName={restaurantName} />
        ) : (
          postList
        )}
        {empty && on && (
          <section
            aria-label="안내"
            css={[
              panelCss,
              css`
                flex: 1;
                align-self: stretch;
                min-width: 0;
                padding: 28px 32px;
              `,
            ]}
          >
            <CommunityGuide kind={kind} on />
          </section>
        )}
        {tab !== null && !empty && shownId != null && (
          <section
            aria-label={shownKind === 'SUGGESTION' ? '고른 제안' : '고른 글'}
            css={[
              panelCss,
              css`
                flex: 1;
                min-width: 0;
                padding: 28px 32px;
              `,
            ]}
          >
            <PostDetail
              key={shownId}
              restaurantId={restaurantId}
              restaurantName={restaurantName}
              writer={writer}
              kind={shownKind}
              postId={shownId}
              notify={(text) => setNotice({ id: Date.now(), text })}
              focusId={tab === 'report' ? (pickedReport?.commentId ?? null) : null}
              onHandled={openNext}
              onMissing={dropOpened}
            />
          </section>
        )}
      </main>
      {notice && (
        <Toast key={notice.id} onClose={() => setNotice(null)}>
          {notice.text}
        </Toast>
      )}
    </>
  );
};

export default PostManager;
