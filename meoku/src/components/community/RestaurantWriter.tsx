// 식당이 쓴 댓글과 답의 이름. 동그란 먹구와 테마색으로 회원과 구분한다 (BR-COMMUNITY-0004)
import { css } from '@emotion/react';
import meokuFace from '../../assets/meoku_floating_button.png';
import { RESTAURANT_WRITER } from '../../utils/postText';

const RestaurantWriter = () => (
  <b
    css={css`
      && {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: var(--font_size_14);
        font-weight: var(--font_weight_bold);
        color: var(--color_01);
        white-space: nowrap;
      }
    `}
  >
    <img
      src={meokuFace}
      alt=""
      width={28}
      height={28}
      css={css`
        flex: none;
        border-radius: 50%;
      `}
    />
    {RESTAURANT_WRITER}
  </b>
);

export default RestaurantWriter;
