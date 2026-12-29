// SCR-NOTICE-0007 휴대폰의 미리보기 탭: 이용자의 휴대폰 식단표를 그대로 놓고, 고칠 세 곳을 누르면 그 탭으로 간다
import { css } from '@emotion/react';
import { useQuery } from '@tanstack/react-query';
import { ReactNode, useState } from 'react';
import { fetchCornerLikes } from '../../../api/communityApi';
import { fetchCommunitySettings } from '../../../api/communityAdminApi';
import { fetchTemplates, restaurantInfoQuery } from '../../../api/restaurantApi';
import { failOffline } from '../../../hooks/useCommunity';
import { GuideEditor, GuidePart } from '../../../hooks/useGuideEditor';
import { weekDates } from '../../../utils/menuWeek';
import ErrorNotice from '../../common/ErrorNotice';
import Loading from '../../common/Loading';
import MobileBriefing from '../../guide/MobileBriefing';
import { hasOrigin, OriginDate, OriginPairs, originTextCss } from '../../guide/OriginNote';
import MobileApp from '../../mobile/MobileApp';
import { BellIcon, bellButtonCss } from '../../notice/NoticeBell';

/** 고칠 수 있는 곳: 점선. 꼬리표는 그 위에 걸친다 */
const hotCss = css`
  position: relative;
  padding: 0;
  border: 0;
  background: none;
  font-family: inherit;
  cursor: pointer;
  outline: 2px dashed var(--color_04);
  &:focus-visible {
    outline: 2px solid var(--color_06);
  }
`;

const Chip = ({ children, className }: { children: ReactNode; className?: string }) => (
  <span
    className={className}
    css={css`
      position: absolute;
      z-index: 1;
      display: inline-flex;
      align-items: center;
      height: 26px;
      padding: 0 10px;
      border-radius: 13px;
      background: var(--color_06);
      font-size: var(--font_size_12);
      font-weight: var(--font_weight_bold);
      line-height: 1;
      color: var(--background_color_02);
      white-space: nowrap;
    `}
  >
    {children}
  </span>
);

interface GuidePreviewMobileProps {
  restaurantId: number;
  editor: GuideEditor;
  onPick: (part: GuidePart | 'notice') => void;
}

const GuidePreviewMobile = ({ restaurantId, editor, onPick }: GuidePreviewMobileProps) => {
  // 연 날의 주를 보여 준다
  const [today] = useState(() => new Date());
  const info = useQuery({ ...restaurantInfoQuery(restaurantId), ...failOffline });
  const templates = useQuery({
    queryKey: ['restaurantTemplates', restaurantId],
    queryFn: () => fetchTemplates(restaurantId),
    ...failOffline,
  });
  // 탭 줄과 코너의 추천 수도 이용자처럼 보인다. 못 받으면 그 자리만 빠진다
  const settings = useQuery({
    queryKey: ['communitySettings', restaurantId],
    queryFn: () => fetchCommunitySettings(restaurantId),
    ...failOffline,
  });
  const addressCode = info.data?.addressCode;
  const week = weekDates(today);
  const likes = useQuery({
    queryKey: ['previewCornerLikes', addressCode, week[0]],
    queryFn: () => fetchCornerLikes(addressCode as string, week[0], week[6]),
    enabled: addressCode !== undefined,
    ...failOffline,
  });
  // 설정을 기다린다. 탭 줄이 늦게 끼어들면 식단표가 밀린다
  if (!info.data || !templates.data || settings.isPending) {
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

  const bell = (
    <button
      type="button"
      aria-label="공지 고치기"
      data-guide-hot="notice"
      onClick={() => onPick('notice')}
      css={[
        bellButtonCss,
        hotCss,
        css`
          width: 48px;
          height: 48px;
          margin: -2px;
          border-radius: 12px;
          outline-offset: -2px;
        `,
      ]}
    >
      <Chip
        css={css`
          top: -22px;
          left: 50%;
          transform: translateX(-50%);
        `}
      >
        고치기
      </Chip>
      <BellIcon />
    </button>
  );

  const briefing = (
    <div
      css={css`
        position: relative;
        width: 90px;
        height: 48px;
      `}
    >
      {/* 이용자에게 보이는 모습 그대로. 누르는 것은 위에 덮은 버튼이 받는다 */}
      <div {...{ inert: '' }}>
        <MobileBriefing sheets={editor.sheets} />
      </div>
      <button
        type="button"
        aria-label="메인 게시판 고치기"
        onClick={() => onPick('briefing')}
        css={[
          hotCss,
          css`
            position: absolute;
            inset: 0;
            width: 100%;
            border-radius: var(--radius_mobile_sm);
            outline-offset: -2px;
          `,
        ]}
      >
        <Chip
          css={css`
            top: -24px;
            right: 2px;
          `}
        >
          {editor.sheets.length > 0 ? '고치기' : '+ 메인 게시판'}
        </Chip>
      </button>
    </div>
  );

  const origin = (
    <section
      aria-label="원산지"
      css={css`
        margin: 32px 0 0;
        padding: 0 20px;
      `}
    >
      <button
        type="button"
        aria-label="원산지 표기 고치기"
        onClick={() => onPick('origin')}
        css={[
          originTextCss,
          hotCss,
          css`
            display: block;
            box-sizing: border-box;
            width: 100%;
            min-height: 48px;
            padding: 4px;
            border-radius: 12px;
          `,
        ]}
      >
        <Chip
          css={css`
            top: -22px;
            right: 6px;
          `}
        >
          {hasOrigin(editor.origin) ? '고치기' : '+ 원산지 표기'}
        </Chip>
        {hasOrigin(editor.origin) && <OriginPairs rows={editor.origin} />}
      </button>
      {hasOrigin(editor.origin) && (
        <div
          {...{ inert: '' }}
          css={css`
            opacity: 0.38;
          `}
        >
          <OriginDate date={editor.saved.originUpdatedDate} mobile />
        </div>
      )}
    </section>
  );

  return (
    // 식단표 맨 윗줄의 겹침 순서가 붙어 있는 탭 줄 위로 올라오지 않게 한 겹으로 묶고, 위에는 꼬리표 자리를 둔다
    <div
      css={css`
        position: relative;
        z-index: 0;
        overflow-x: clip;
        padding-top: 32px;
      `}
    >
      <MobileApp
        restaurant={{
          restaurantName: info.data.restaurantName,
          addressCode: info.data.addressCode,
          template: template?.content ?? null,
          firstRestaurantYn: 'N',
          boardYn: settings.data?.boardYn,
          suggestionYn: settings.data?.suggestionYn,
        }}
        canSwitch={false}
        // 흐리고 눌리지 않는 자리라 누르는 일은 없다
        corners={{
          open: () => undefined,
          like: (corner) => ({
            count:
              likes.data &&
              (likes.data.find(
                (row) =>
                  row.menuDate === corner.menuDate &&
                  row.mealName === corner.mealName &&
                  row.cornerName === corner.cornerName,
              )?.likeCount ??
                0),
            liked: false,
          }),
        }}
        edit={{ restaurantId, date: today, briefing, origin, bell }}
      />
    </div>
  );
};

export default GuidePreviewMobile;
