import { css } from '@emotion/react';
import { useId, useLayoutEffect, useRef } from 'react';
import { isMobile } from 'react-device-detect';
import { createPortal } from 'react-dom';
import { RestaurantSearchItem } from '../../api/publicApi';
import { usePopupBack } from '../../hooks/usePopupBack';
import AdminButton from '../admin/AdminButton';
import { dialogCss, dialogTitleCss } from '../admin/AdminDialog';
import { SearchSheet } from '../restaurant/RestaurantName';
import RestaurantSearch from '../restaurant/RestaurantSearch';

interface RestaurantPickerProps {
  currentCode?: string;
  onPick: (restaurant: RestaurantSearchItem) => void;
  onClose: () => void;
}

const PcPicker = ({ currentCode, onPick, onClose }: RestaurantPickerProps) => {
  const ref = useRef<HTMLDialogElement>(null);
  usePopupBack(onClose);
  const id = useId();

  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  // form 밖에 그린다. 안에 두면 검색 칸에서 Enter 를 누를 때 가입·저장이 돼 버린다
  return createPortal(
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      css={dialogCss}
    >
      <h2
        id={id}
        css={[
          dialogTitleCss,
          css`
            margin-bottom: 16px;
          `,
        ]}
      >
        내 식당 고르기
      </h2>
      <RestaurantSearch
        autoFocus
        currentCode={currentCode}
        currentLabel="내 식당"
        onSelect={onPick}
      />
      <div
        css={css`
          display: flex;
          justify-content: flex-end;
          margin-top: 16px;
        `}
      >
        <AdminButton type="button" onClick={onClose}>
          취소
        </AdminButton>
      </div>
    </dialog>,
    document.body,
  );
};

/** 내 식당 고르기 창. 같은 화면 위에 떠서 적던 값이 그대로 남는다. 휴대폰은 다른 식당 찾기와 같은 창 */
const RestaurantPicker = (props: RestaurantPickerProps) =>
  isMobile ? (
    createPortal(
      <SearchSheet
        title="내 식당 고르기"
        currentCode={props.currentCode}
        currentLabel="내 식당"
        onSelect={props.onPick}
        onClose={props.onClose}
      />,
      document.body,
    )
  ) : (
    <PcPicker {...props} />
  );

export default RestaurantPicker;
