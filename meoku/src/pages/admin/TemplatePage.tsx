import { css } from '@emotion/react';
import { Navigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { fetchTemplates } from '../../api/restaurantApi';
import AdminDialog from '../../components/admin/AdminDialog';
import AdminHeader from '../../components/admin/AdminHeader';
import AdminNotice from '../../components/admin/AdminNotice';
import RestaurantQueryError from '../../components/admin/RestaurantQueryError';
import TemplateEditor from '../../components/admin/TemplateEditor';
import Loading from '../../components/common/Loading';
import { useLeaveGuard } from '../../hooks/useLeaveGuard';
import { useAdminRestaurant } from '../../hooks/useMyAccount';

interface TemplateContentAreaProps {
  onUnsavedChange: (unsaved: boolean) => void;
  onGuide: () => void;
}

const TemplateContentArea = ({ onUnsavedChange, onGuide }: TemplateContentAreaProps) => {
  const { ownId, restaurantId } = useAdminRestaurant();

  const { data, error, refetch } = useQuery({
    queryKey: ['restaurantTemplates', restaurantId],
    queryFn: () => fetchTemplates(restaurantId as number),
    enabled: restaurantId !== undefined,
    // 편집 중에 다시 조회하지 않고, 화면에 새로 들어올 때는 항상 서버 내용으로 시작한다
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    gcTime: 0,
  });

  // 최고 관리자가 식당 번호 없이 오면 식당 관리에서 고른다
  if (restaurantId === undefined) return <Navigate to="/admin/restaurants" replace />;
  if (data) {
    if (data.length === 0) return <AdminNotice message="아직 템플릿이 없어요." />;
    return (
      <TemplateEditor
        key={restaurantId}
        restaurantId={restaurantId}
        initialTemplates={data}
        onGuide={onGuide}
        onUnsavedChange={onUnsavedChange}
      />
    );
  }
  if (!error) return <Loading />;
  return (
    <RestaurantQueryError
      error={error}
      ownId={ownId}
      restaurantId={restaurantId}
      onRetry={refetch}
    />
  );
};

/** SCR-MENU-0006 템플릿: 템플릿 여러 개, 식사·요일·코너 편집 */
const TemplatePage = () => {
  const [unsaved, setUnsaved] = useState(false);
  // shortcut: 안내(F0020)를 붙이기 전까지 [안내 다시 보기]는 상태만 바꾼다
  const [, setGuide] = useState(false);
  const blocker = useLeaveGuard(unsaved);

  return (
    <>
      <AdminHeader unsaved={unsaved} />
      <main
        css={css`
          max-width: 1600px;
          box-sizing: border-box;
          margin: 0 auto;
          padding: 28px 40px 40px;
        `}
      >
        <TemplateContentArea onUnsavedChange={setUnsaved} onGuide={() => setGuide(true)} />
      </main>
      {blocker.state === 'blocked' && (
        <AdminDialog
          title="저장하지 않은 내용이 있어요"
          description="이 화면을 나가면 고친 내용이 사라져요."
          confirmText="저장 안 하고 나가기"
          onCancel={blocker.reset}
          onConfirm={blocker.proceed}
        />
      )}
    </>
  );
};

export default TemplatePage;
