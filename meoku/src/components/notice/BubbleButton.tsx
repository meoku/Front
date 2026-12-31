// 먹구 말풍선의 글. 긴 공지는 접어 두고, 누르면 다 보인다. 다 보일 때 누르면 공지 창이 열린다 (BR-NOTICE-0011)
import { css } from '@emotion/react';
import { Ref, useLayoutEffect, useRef, useState } from 'react';
import { PublicNotice } from '../../api/publicApi';
import { srOnlyCss } from '../admin/guideStyles';
import BubbleText, { LINE_HEIGHT } from './BubbleText';
import { BellIcon } from './NoticeBell';

/** 접으면 두 줄과 [더 보기]라, 내용이 세 줄까지면 접어도 줄지 않는다 */
const FOLD_OVER = LINE_HEIGHT * 3;

interface BubbleButtonProps {
  notice: PublicNotice;
  buttonRef: Ref<HTMLButtonElement>;
  onOpen: () => void;
}

/** 공지가 바뀌면 key 를 바꿔 새로 접는다 */
const BubbleButton = ({ notice, buttonRef, onOpen }: BubbleButtonProps) => {
  /** 접을 만큼 길지 않으면 short */
  const [fold, setFold] = useState<'short' | 'folded' | 'open'>('short');
  const folded = fold === 'folded';
  const contentRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (contentRef.current!.offsetHeight > FOLD_OVER) setFold('folded');
  }, []);

  return (
    <button
      type="button"
      ref={buttonRef}
      data-bubble-open
      aria-haspopup={folded ? undefined : 'dialog'}
      aria-expanded={fold === 'short' ? undefined : !folded}
      onClick={(e) => {
        if (folded) setFold('open');
        // 두 번 눌러 펼치면 둘째 누르기가 말풍선을 닫지 않게 한다
        else if (e.detail < 2) onOpen();
      }}
      css={css`
        position: relative;
        box-sizing: border-box;
        display: block;
        width: 100%;
        padding: 14px 40px;
        border: 0;
        border-radius: 12px;
        background: none;
        font-family: inherit;
        color: var(--color_06);
        cursor: pointer;
        &:focus-visible {
          outline: 2px solid var(--color_06);
          outline-offset: -2px;
        }
        > svg {
          position: absolute;
          top: 14.5px;
          left: 12px;
          width: 20px;
          height: 20px;
        }
      `}
    >
      <BellIcon />
      <span css={srOnlyCss}>공지: </span>
      <BubbleText {...notice} folded={folded} contentRef={contentRef} />
    </button>
  );
};

export default BubbleButton;
