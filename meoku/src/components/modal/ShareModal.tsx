import { css } from '@emotion/react';
import Modal from './Modal';
import { TextB20 } from '../common/Text';
import icClose from '/icClose.svg';
import { shortAddress, userAddress } from '../../utils/restaurantAddress';

interface ShareModalProps {
  addressCode: string;
  onClose: () => void;
  /** 없으면 화면 가운데 (모바일) */
  position?: { top: number; right: number };
}

/** 식당 주소를 보여 주고 복사하는 창. PC·모바일이 같이 쓴다 */
const ShareModal = ({ addressCode, onClose, position }: ShareModalProps) => (
  <Modal
    isOpen
    onClose={onClose}
    width="min(372px, calc(100vw - 32px))"
    height="164px"
    position={position}
  >
    <div
      css={css`
        padding: 42px 24px 0;
        text-align: center;
      `}
    >
      <TextB20
        css={css`
          color: var(--color_06);
        `}
      >
        공유하기
      </TextB20>
      <div
        css={css`
          box-sizing: border-box;
          display: flex;
          height: 42px;
          margin-top: 18px;
          border: var(--border_default);
          border-radius: 6px;
          font-size: var(--font_size_14);
          color: var(--color_05);
        `}
      >
        <span
          css={css`
            flex: 1;
            min-width: 0;
            padding: 0 12px;
            overflow: hidden;
            line-height: 40px;
            text-align: left;
            text-overflow: ellipsis;
            white-space: nowrap;
          `}
        >
          {shortAddress(addressCode)}
        </span>
        <button
          type="button"
          onClick={() => navigator.clipboard.writeText(userAddress(addressCode))}
          css={css`
            flex: none;
            width: 60px;
            border: 0;
            border-left: var(--border_default);
            border-radius: 0 5px 5px 0;
            background: var(--color_02);
            font: inherit;
            color: inherit;
            cursor: pointer;
          `}
        >
          복사
        </button>
      </div>
    </div>
    <button
      type="button"
      aria-label="닫기"
      onClick={onClose}
      css={css`
        position: absolute;
        top: 6px;
        right: 6px;
        width: 44px;
        height: 44px;
        padding: 4px;
        border: 0;
        background: none;
        cursor: pointer;
        img {
          display: block;
        }
      `}
    >
      <img src={icClose} alt="" />
    </button>
  </Modal>
);

export default ShareModal;
