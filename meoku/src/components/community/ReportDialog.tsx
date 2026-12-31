// SCR-COMMUNITY-0006 신고 창. 이유를 하나 고른다 (BR-COMMUNITY-0017)
import { css } from '@emotion/react';
import { useState } from 'react';
import { isMobile } from 'react-device-detect';
import { ReportReason } from '../../api/communityApi';
import { REPORT_REASONS } from '../../utils/postText';
import CommunityDialog, { dialogButtonsCss } from './CommunityDialog';
import { buttonCss, primaryButtonCss } from './communityStyles';

interface ReportDialogProps {
  pending: boolean;
  onCancel: () => void;
  onReport: (reason: ReportReason) => void;
}

const ReportDialog = ({ pending, onCancel, onReport }: ReportDialogProps) => {
  const [reason, setReason] = useState<ReportReason | null>(null);
  return (
    <CommunityDialog title="신고하는 이유를 골라 주세요" pending={pending} onClose={onCancel}>
      <div
        role="radiogroup"
        aria-label="신고 이유"
        css={css`
          margin-top: 12px;
        `}
      >
        {(Object.keys(REPORT_REASONS) as ReportReason[]).map((key) => (
          <label
            key={key}
            css={css`
              display: flex;
              align-items: center;
              gap: 12px;
              box-sizing: border-box;
              height: 48px;
              padding: 0 2px;
              border-bottom: 1px solid var(--color_02);
              font-size: var(--font_size_16);
              font-weight: ${reason === key
                ? 'var(--font_weight_bold)'
                : 'var(--font_weight_regular)'};
              color: #000;
              cursor: pointer;
              input {
                appearance: none;
                box-sizing: border-box;
                flex: none;
                width: 20px;
                height: 20px;
                margin: 0;
                border: 2px solid var(--color_04);
                border-radius: 50%;
                background: var(--background_color_02);
                cursor: pointer;
              }
              input:checked {
                border: 6px solid var(--color_01);
              }
              input:focus-visible {
                outline: 2px solid var(--color_06);
                outline-offset: 2px;
              }
            `}
          >
            <input
              type="radio"
              name="report-reason"
              checked={reason === key}
              onChange={() => setReason(key)}
            />
            {REPORT_REASONS[key]}
          </label>
        ))}
      </div>
      <div data-bottom-bar css={dialogButtonsCss}>
        {/* 휴대폰은 창의 X로 닫는다 */}
        {!isMobile && (
          <button type="button" disabled={pending} onClick={onCancel} css={buttonCss}>
            취소
          </button>
        )}
        <button
          type="button"
          disabled={!reason || pending}
          onClick={() => reason && onReport(reason)}
          css={[buttonCss, primaryButtonCss]}
        >
          신고하기
        </button>
      </div>
    </CommunityDialog>
  );
};

export default ReportDialog;
