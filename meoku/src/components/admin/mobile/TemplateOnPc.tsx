// SCR-MENU-0006 휴대폰: 템플릿은 PC에서만 만든다 (REQ-0018)
import { css } from '@emotion/react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAdminMenu } from '../../../hooks/useAdminMenu';
import { useAdminRestaurant } from '../../../hooks/useMyAccount';
import PcNotice from './PcNotice';

const TemplateOnPc = () => {
  const { restaurantId } = useAdminRestaurant();
  const { templateSaved, search } = useAdminMenu();
  const navigate = useNavigate();

  // 최고 관리자가 식당 번호 없이 오면 식당 관리에서 고른다
  if (restaurantId === undefined) return <Navigate to="/admin/restaurants" replace />;
  return (
    <PcNotice
      title="템플릿은 PC에서 만들 수 있어요"
      text="PC에서 먹구에 로그인해 [템플릿]을 열어 주세요."
    >
      {templateSaved && (
        <button
          type="button"
          onClick={() => navigate(`/admin${search}`)}
          css={css`
            height: 48px;
            margin-top: 24px;
            padding: 0 20px;
            border: 1px solid var(--color_03);
            border-radius: 10px;
            background: var(--background_color_02);
            font-family: inherit;
            font-size: 15px;
            font-weight: var(--font_weight_bold);
            color: var(--color_06);
            cursor: pointer;
          `}
        >
          메뉴 등록으로 가기
        </button>
      )}
    </PcNotice>
  );
};

export default TemplateOnPc;
