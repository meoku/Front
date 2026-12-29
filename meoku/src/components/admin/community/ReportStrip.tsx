// 처리할 신고: 이유별 수와 [숨기기]·[문제없음] (BR-COMMUNITY-0017)
import { css } from '@emotion/react';
import { isMobile } from 'react-device-detect';
import { ReasonCount } from '../../../api/communityAdminApi';
import { REPORT_REASONS } from '../../../utils/postText';
import AdminButton from '../AdminButton';

export const reportTotal = (reports: ReasonCount[]) =>
  reports.reduce((sum, { count }) => sum + count, 0);

interface ReportStripProps {
  reports: ReasonCount[];
  /** 신고가 모여 이미 숨었다 */
  hidden: boolean;
  pending: boolean;
  onHide: () => void;
  onClear: () => void;
}

const ReportStrip = ({ reports, hidden, pending, onHide, onClear }: ReportStripProps) => (
  <div
    css={css`
      display: flex;
      align-items: center;
      gap: 12px;
      margin-top: 12px;
      padding: 10px 12px 10px 16px;
      border-radius: 10px;
      background: var(--background_color_01);
      font-size: var(--font_size_14);
      color: var(--color_06);
      ${isMobile &&
      `
        flex-wrap: wrap;
        gap: 8px 12px;
        padding: 12px;
        > button {
          flex: 1 1 0;
          min-height: 48px;
        }
      `}
    `}
  >
    <b
      css={css`
        font-weight: var(--font_weight_bold);
      `}
    >
      신고 {reportTotal(reports)}
    </b>
    {reports.map(({ reason, count }) => (
      <span key={reason}>
        {REPORT_REASONS[reason]} {count}
      </span>
    ))}
    {/* 휴대폰은 버튼 둘이 아랫줄을 반씩 쓴다 */}
    {isMobile && <i css={{ flexBasis: '100%', height: 0, marginTop: -8 }} />}
    <AdminButton
      type="button"
      small
      aria-disabled={pending}
      onClick={onHide}
      css={css`
        margin-left: ${isMobile ? 0 : 'auto'};
      `}
    >
      {hidden ? '계속 숨기기' : '숨기기'}
    </AdminButton>
    <AdminButton type="button" small aria-disabled={pending} onClick={onClear}>
      문제없음
    </AdminButton>
  </div>
);

export default ReportStrip;
