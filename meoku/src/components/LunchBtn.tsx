import { css } from '@emotion/react';
import { useState } from 'react';
import shareBtn from '../assets/shareBtn.svg';
import ShareModal from './modal/ShareModal';

const LunchBtn = ({ addressCode }: { addressCode: string }) => {
  const [position, setPosition] = useState<{ top: number; right: number } | null>(null);

  return (
    <>
      <button
        type="button"
        aria-label="공유하기"
        onClick={(e) => {
          // 버튼 바로 아래에 오른쪽 끝을 맞춰 연다
          const rect = e.currentTarget.getBoundingClientRect();
          setPosition({
            top: rect.bottom + 16,
            right: document.documentElement.clientWidth - rect.right,
          });
        }}
        css={css`
          padding: 0;
          border: 0;
          background: none;
          cursor: pointer;
          img {
            display: block;
            width: 104px;
            height: 68px;
          }
        `}
      >
        <img src={shareBtn} alt="" />
      </button>
      {position && (
        <ShareModal
          addressCode={addressCode}
          position={position}
          onClose={() => setPosition(null)}
        />
      )}
    </>
  );
};

export default LunchBtn;
