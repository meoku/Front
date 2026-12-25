import { ReactNode, useId, useState } from 'react';
import { cardRowCss, termBodyCss, viewCss } from './authStyles';

interface ExpandableProps {
  /** 줄 왼쪽: 동의 칸이나 제목 */
  children: ReactNode;
  /** [보기] 버튼의 화면 읽기 이름. "이용약관" → "이용약관 보기" */
  label: string;
  body: ReactNode;
}

/** 카드 안의 한 줄. [보기]를 누르면 그 자리에서 글이 펼쳐진다 */
const Expandable = ({ children, label, body }: ExpandableProps) => {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <>
      <div css={cardRowCss}>
        {children}
        <button
          type="button"
          aria-label={`${label} 보기`}
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
          css={viewCss}
        >
          {open ? '접기' : '보기'}
        </button>
      </div>
      {open && (
        <div id={id} tabIndex={0} role="region" aria-label={label} css={termBodyCss}>
          {body}
        </div>
      )}
    </>
  );
};

export default Expandable;
