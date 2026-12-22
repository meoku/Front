import { css } from '@emotion/react';
import styled from '@emotion/styled';
import { ReactNode, useState } from 'react';
import { Link } from 'react-router-dom';
import icHamburger from '/icHamburger.svg';
import icNav from '../../assets/icNav.svg';
import { TextR16 } from '../common/Text';

const MobileMain = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100vw;
  border-bottom: 1px solid rgba(0, 0, 0, 0.2);
  background-color: var(--background_color_02);
  height: 44px;
  position: relative;
  z-index: 50;
`;

const NavigationMenu = styled.div<NavigationMenuProps>`
  position: absolute;
  top: 44px;
  left: 0;
  width: 100%;
  background-color: var(--background_color_02);
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.2);
  transition: max-height 0.3s ease-in-out;
  overflow: hidden;
  max-height: ${({ isOpen }) => (isOpen ? '500px' : '0')};
  z-index: 2;
  padding: 10px 0 10px 0;
`;
const MenuItem = styled.div`
  padding: 10px 0 10px 42px;
  /* border-bottom: 1px solid #f0f0f0; */

  a {
    text-decoration: none;
    color: #000;
    font-size: var(--font_size_18);
  }
`;
interface NavigationMenuProps {
  isOpen: boolean;
}

/** 모바일 맨 윗줄: 로고와 메뉴 */
const MobileTopBar = ({ children }: { children?: ReactNode }) => {
  const [isHamOpen, setIsHamOpen] = useState(false);
  const toggleHamburger = () => {
    setIsHamOpen(!isHamOpen);
  };

  return (
    <>
      <MobileMain>
        <Link to="/">
          <img
            css={css`
              display: flex;
              justify-content: center;
              align-items: center;
              width: 148px;
              height: 32px;
              white-space: nowrap;
              position: relative;
              left: 10px;
            `}
            src={icNav}
            alt="image"
          />
        </Link>
        {/* 로고 오른쪽 10에 식당 이름. 남는 폭만큼 쓴다 */}
        <div
          css={css`
            flex: 1;
            min-width: 0;
            margin-left: 20px;
          `}
        >
          {children}
        </div>
        <img
          css={css`
            display: flex;
            justify-content: center;
            align-items: center;
            white-space: nowrap;
            position: relative;
            right: 10px;
          `}
          onClick={() => {
            toggleHamburger();
          }}
          src={icHamburger}
          alt="image"
        />
      </MobileMain>
      {isHamOpen && (
        <>
          <div
            css={css`
              position: fixed;
              top: 0;
              left: 0;
              width: 100%;
              height: 100%;
              background-color: rgba(0, 0, 0, 0.6);
              z-index: 1;
            `}
            onClick={toggleHamburger}
          />
          <NavigationMenu isOpen={isHamOpen}>
            <MenuItem>
              <TextR16>구내식당표</TextR16>
              {/* <Link to="/menu1">구내식당표</Link> */}
            </MenuItem>
            <MenuItem>
              <TextR16>맛집리스트</TextR16>
              {/* <Link to="/menu2">맛집리스트</Link> */}
            </MenuItem>
            <MenuItem>
              <TextR16>AI 추천</TextR16>
              {/* <Link to="/menu3">AI 추천</Link> */}
            </MenuItem>
          </NavigationMenu>
        </>
      )}
    </>
  );
};

export default MobileTopBar;
