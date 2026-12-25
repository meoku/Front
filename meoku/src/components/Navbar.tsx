import { css } from '@emotion/react';
import icNav from '../assets/icNav.svg';
import { Link, useNavigate } from 'react-router-dom';
import { ReactNode, useState } from 'react';
import ServicePrepareModal from './modal/ServicePrepareModal';
import Dim from './common/Dim';
import { useMember } from '../hooks/useMember';
import { homePathOf } from '../hooks/useMyAccount';
import { rememberReturnTo } from '../utils/returnTo';

// 본문 카드와 좌우 끝이 같다 (폭 1200, 안쪽 여백 10)
const innerCss = css`
  box-sizing: border-box;
  display: flex;
  align-items: center;
  max-width: var(--layout_content_width);
  height: 100%;
  margin: 0 auto;
  padding: 0 10px;
`;

const menuItemCss = css`
  display: flex;
  align-items: center;
  height: 44px;
  padding: 0;
  border: 0;
  background: none;
  font-family: inherit;
  font-size: var(--font_size_20);
  white-space: nowrap;
  color: var(--color_06);
`;

const onCss = css`
  font-weight: var(--font_weight_bold);
  color: var(--color_01);
`;

/** 맨 윗줄 오른쪽의 로그인 자리 */
const accountCss = css`
  max-width: 200px;
  font-size: var(--font_size_16);
  color: var(--color_05);
  text-decoration: none;
`;

/** 흐리게 묶어도 한 줄로 놓인다 */
const rowCss = css`
  display: flex;
  align-items: center;
`;

const menuButtonCss = css`
  cursor: pointer;
  &:hover {
    color: var(--color_01);
  }
`;

interface NavbarProps {
  /** 탭 줄 오른쪽 끝의 식당 이름. 식당 고르기 화면에는 없고, 그때는 탭 줄도 없다 */
  children?: ReactNode;
  /** 로그인 왼쪽의 나팔. 식당 화면에만 있다 */
  bell?: ReactNode;
  /** 관리자 메인 화면 고치기: 나팔만 또렷하고 나머지는 흐리다 */
  dim?: boolean;
}

const Navbar = ({ children, bell, dim = false }: NavbarProps) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const navigate = useNavigate();
  const { status, me } = useMember();
  // 메인 화면 고치기의 미리보기는 늘 비로그인 모습이다
  const account = dim ? 'guest' : status;

  const goLogin = () => {
    rememberReturnTo();
    navigate('/login');
  };

  return (
    <header
      css={css`
        background: var(--background_color_02);
      `}
    >
      <div
        css={css`
          box-sizing: border-box;
          height: 80px;
          border-bottom: 1px solid rgba(0, 0, 0, 0.2);
        `}
      >
        {/* 메인 화면 고치기의 공지 칸이 이 줄 아래에 붙는다 */}
        <div
          css={[
            innerCss,
            css`
              position: relative;
            `,
          ]}
        >
          <Dim on={dim} css={rowCss}>
            <Link to="/">
              <img
                // 그림 안쪽 여백만큼 당겨 로고 왼쪽 끝을 카드와 맞춘다
                css={css`
                  display: block;
                  width: 252px;
                  height: 60px;
                  margin-left: -5px;
                `}
                src={icNav}
                alt="먹어요 구내식당 홈"
              />
            </Link>
            <nav
              aria-label="대메뉴"
              css={css`
                display: flex;
                gap: 48px;
                margin-left: 72px;
              `}
            >
              <span aria-current="page" css={[menuItemCss, onCss]}>
                구내식당표
              </span>
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                css={[
                  menuItemCss,
                  css`
                    color: var(--color_04);
                    cursor: pointer;
                  `,
                ]}
              >
                맛집지도
              </button>
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                css={[menuItemCss, menuButtonCss]}
              >
                AI추천
              </button>
            </nav>
          </Dim>
          <div
            css={css`
              display: flex;
              align-items: center;
              gap: 16px;
              margin-left: auto;
            `}
          >
            {bell}
            <Dim on={dim} css={rowCss}>
              <div
                css={css`
                  display: flex;
                  gap: 20px;
                `}
              >
                {account === 'guest' && (
                  <>
                    <button
                      type="button"
                      onClick={goLogin}
                      css={[menuItemCss, menuButtonCss, accountCss]}
                    >
                      로그인
                    </button>
                    {/* 가입 화면을 만들면 잇는다 (R-023 Slice 2) */}
                    <button
                      type="button"
                      onClick={() => setIsModalOpen(true)}
                      css={[menuItemCss, menuButtonCss, accountCss]}
                    >
                      회원가입
                    </button>
                  </>
                )}
                {/* 내 정보 화면을 만들면 잇는다 (R-023 Slice 3) */}
                {account === 'member' && (
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(true)}
                    css={[menuItemCss, menuButtonCss, accountCss]}
                  >
                    {me?.nickname}
                  </button>
                )}
                {account === 'admin' && me && (
                  <Link to={homePathOf(me)} css={[menuItemCss, menuButtonCss, accountCss]}>
                    관리 화면
                  </Link>
                )}
              </div>
            </Dim>
          </div>
        </div>
      </div>
      {children && (
        <div
          css={css`
            box-sizing: border-box;
            height: 52px;
            border-bottom: var(--border_default);
          `}
        >
          <Dim
            on={dim}
            css={css`
              height: 100%;
            `}
          >
            <div css={innerCss}>
              <nav
                aria-label="구내식당표 메뉴"
                css={css`
                  display: flex;
                  gap: 32px;
                  height: 100%;
                `}
              >
                {/* 탭은 화면이 바뀌는 것만 둔다 (design.md 2절). 월간 식단 등은 화면을 만들면 넣는다 */}
                <span
                  aria-current="page"
                  css={[
                    onCss,
                    css`
                      display: flex;
                      align-items: center;
                      padding: 0 2px;
                      font-size: var(--font_size_16);
                      box-shadow: inset 0 -2px 0 var(--color_01);
                    `,
                  ]}
                >
                  주간 식단
                </span>
              </nav>
              <div
                css={css`
                  max-width: 360px;
                  margin-left: auto;
                `}
              >
                {children}
              </div>
            </div>
          </Dim>
        </div>
      )}
      <ServicePrepareModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </header>
  );
};
export default Navbar;
