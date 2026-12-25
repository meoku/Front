// 관리자 "메인 화면" 고치기: 고칠 수 없는 곳은 흐리고 눌리지 않는다 (2-7)
import { css } from '@emotion/react';
import { ReactNode } from 'react';

interface DimProps {
  on: boolean;
  children: ReactNode;
  /** 묶은 상자의 배치. 흐리지 않을 때는 상자가 없다 */
  className?: string;
}

const Dim = ({ on, children, className }: DimProps) =>
  on ? (
    <div
      {...{ inert: '' }}
      className={className}
      css={css`
        opacity: 0.38;
      `}
    >
      {children}
    </div>
  ) : (
    <>{children}</>
  );

export default Dim;
