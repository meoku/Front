// SCR-MENU-0018 사진 전체 보기. 메뉴 상세 위에 열리고 닫으면 상세로 돌아간다 (REQ-0021)
import { css, Global } from '@emotion/react';
import { useLayoutEffect, useRef } from 'react';
import { usePopupBack } from '../../hooks/usePopupBack';
import MenuPhoto from '../common/MenuPhoto';
import { closeCss } from '../community/CommunityDialog';

const dialogCss = css`
  width: 100%;
  max-width: none;
  height: 100%;
  max-height: none;
  margin: 0;
  padding: 0;
  border: 0;
  outline: none;
  background: #000;
`;

const photoCss = css`
  width: 100%;
  height: 100%;
  background: #000;
  font-size: var(--font_size_14);
  color: #fff;
`;

interface PhotoViewerProps {
  src: string;
  alt: string;
  onClose: () => void;
}

const PhotoViewer = ({ src, alt, onClose }: PhotoViewerProps) => {
  const ref = useRef<HTMLDialogElement>(null);
  usePopupBack(onClose);

  useLayoutEffect(() => {
    const dialog = ref.current;
    // showModal 이 없는 옛 브라우저는 그냥 연다
    if (dialog?.showModal) dialog.showModal();
    else dialog?.setAttribute('open', '');
    // 그대로 두면 X에 초점이 가 테두리가 보인다
    dialog?.focus();
    return () => dialog?.close?.();
  }, []);

  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      aria-label={alt}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      css={dialogCss}
    >
      {/* 뒤 화면은 움직이지 않고, PC는 뒤 화면의 스크롤 막대가 보이지 않는다 */}
      <Global styles={{ ':root': { overflow: 'hidden', scrollbarGutter: 'auto' } }} />
      <MenuPhoto whole labeled src={src} alt={alt} css={photoCss} />
      <button type="button" aria-label="닫기" onClick={onClose} css={closeCss}>
        <img src="/icClose.svg" alt="" width={36} height={36} />
      </button>
    </dialog>
  );
};

export default PhotoViewer;
