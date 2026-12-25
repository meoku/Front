import { css } from '@emotion/react';
import { useNavigate } from 'react-router-dom';
import { bigButtonCss } from '../../components/admin/adminStyles';
import { disabledCss, MOBILE, secondaryCss } from '../../components/auth/authStyles';

interface StepActionsProps {
  next: string;
  disabled: boolean;
  pending?: boolean;
}

/** 단계 아래의 [이전] [다음]. 다음은 form 의 제출이다 */
const StepActions = ({ next, disabled, pending = false }: StepActionsProps) => {
  const navigate = useNavigate();
  return (
    <div
      css={css`
        display: flex;
        gap: 8px;
        margin-top: 28px;
      `}
    >
      <button
        type="button"
        onClick={() => navigate(-1)}
        css={[
          secondaryCss,
          css`
            width: 120px;
            font-size: var(--font_size_16);
            ${MOBILE} {
              width: 96px;
            }
          `,
        ]}
      >
        이전
      </button>
      <button
        type="submit"
        disabled={disabled}
        aria-disabled={pending}
        css={[
          bigButtonCss,
          disabledCss,
          css`
            flex: 1;
            width: auto;
          `,
        ]}
      >
        {next}
      </button>
    </div>
  );
};

export default StepActions;
