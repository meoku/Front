// SCR-AUTH-0006 로그인 안내 창. 보던 화면에서 바로 하는 일(좋아요, 댓글, 신고)과 쓰다가 로그인이 풀린 때 (REQ-0007)
import { css } from '@emotion/react';
import { isMobile } from 'react-device-detect';
import { useNavigate } from 'react-router-dom';
import { rememberReturnTo } from '../../utils/returnTo';
import { buttonCss, primaryButtonCss } from './communityStyles';
import CommunityDialog from './CommunityDialog';

interface LoginPromptProps {
  onClose: () => void;
  /** 글쓰기 화면: 로그인하고 돌아온 뒤 뒤로 가기에 앞의 글쓰기가 또 나오지 않게 한다 */
  replace?: boolean;
  /** 로그인하고 돌아올 주소. 없으면 지금 주소 */
  returnTo?: string;
}

const LoginPrompt = ({ onClose, replace = false, returnTo }: LoginPromptProps) => {
  const navigate = useNavigate();
  // 로그인하면 지금 보던 자리로 돌아온다 (REQ-0007)
  const go = (path: string) => {
    rememberReturnTo(returnTo);
    navigate(path, { replace });
  };
  return (
    <CommunityDialog
      title="로그인이 필요해요"
      onClose={onClose}
      css={css`
        width: ${isMobile ? 'calc(100% - 40px)' : '360px'};
        margin: auto;
        padding: 72px 20px 20px;
        border-radius: 15px;
        text-align: center;
        /* 창의 움직임이 @media 안에 있어 밖에 적으면 꺼지지 않는다 */
        @media (prefers-reduced-motion: no-preference) {
          animation: none;
        }
      `}
    >
      <img
        src="/icMain.png"
        alt=""
        css={css`
          position: absolute;
          top: 20px;
          left: 50%;
          width: 46px;
          height: 52px;
          object-fit: contain;
          transform: translateX(-50%);
        `}
      />
      <p
        css={css`
          margin-top: 10px;
          font-size: var(--font_size_14);
          line-height: 1.45;
          color: var(--color_05);
        `}
      >
        로그인한 뒤에 할 수 있어요.
      </p>
      <div
        css={css`
          display: flex;
          gap: 8px;
          margin-top: 20px;
          button {
            flex: 1;
          }
        `}
      >
        <button type="button" onClick={() => go('/signup')} css={buttonCss}>
          회원가입
        </button>
        <button type="button" onClick={() => go('/login')} css={[buttonCss, primaryButtonCss]}>
          로그인
        </button>
      </div>
      <button
        type="button"
        aria-label="닫기"
        onClick={onClose}
        css={css`
          position: absolute;
          top: 4px;
          right: 4px;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 44px;
          height: 44px;
          padding: 0;
          border: 0;
          background: none;
          cursor: pointer;
        `}
      >
        <img src="/icClose.svg" alt="" width={36} height={36} />
      </button>
    </CommunityDialog>
  );
};

export default LoginPrompt;
