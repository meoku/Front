// Admin.tsx — SCR-MENU-0007 메뉴 등록. 템플릿과 같은 날 카드에 등록 안 한 날은 템플릿 빈칸, 등록한 날은 저장된 내용을 깐다.
import { css } from '@emotion/react';
import { useQuery } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { isMobile } from 'react-device-detect';
import { Navigate, useNavigate } from 'react-router-dom';
import { fetchTemplates } from '../../api/restaurantApi';
import AdminButton from '../../components/admin/AdminButton';
import AdminDialog from '../../components/admin/AdminDialog';
import AdminHeader from '../../components/admin/AdminHeader';
import AdminNotice from '../../components/admin/AdminNotice';
import InputToolbar from '../../components/admin/InputToolbar';
import MenuInputPc from '../../components/admin/MenuInputPc';
import MenuInputMobile from '../../components/admin/mobile/MenuInputMobile';
import PcNotice from '../../components/admin/mobile/PcNotice';
import RestaurantQueryError from '../../components/admin/RestaurantQueryError';
import ResumeDialog from '../../components/admin/ResumeDialog';
import TemplateSelect from '../../components/admin/TemplateSelect';
import Loading from '../../components/common/Loading';
import { useLeaveGuard } from '../../hooks/useLeaveGuard';
import { KEPT_TEXT, useMenuInput } from '../../hooks/useMenuInput';
import { isAdmin, useAdminRestaurant } from '../../hooks/useMyAccount';
import { RestaurantTemplate } from '../../type/restaurant';
import { getWeekOfMonth } from '../../utils/dateUtils';

interface MenuInputProps {
  userId: string;
  restaurantId: number;
  templates: RestaurantTemplate[];
  showPhotoUpload: boolean;
  onUnsavedChange: (unsaved: boolean, kept: boolean) => void;
}

const MenuInputView = isMobile ? MenuInputMobile : MenuInputPc;

const MenuInput = ({
  userId,
  restaurantId,
  templates,
  showPhotoUpload,
  onUnsavedChange,
}: MenuInputProps) => {
  const { dialog, ...input } = useMenuInput({ userId, restaurantId, templates, onUnsavedChange });
  const resume = dialog?.kind === 'resume' ? dialog : null;
  return (
    <>
      <MenuInputView
        input={{ ...input, dialog: dialog?.kind === 'resume' ? null : dialog }}
        templates={templates}
        showPhotoUpload={showPhotoUpload}
      />
      {resume && (
        <ResumeDialog
          key={resume.monday}
          monday={resume.monday}
          savedAt={resume.savedAt}
          onDiscard={resume.onDiscard}
          onResume={resume.onResume}
        />
      )}
    </>
  );
};

/** 템플릿을 한 번도 저장하지 않았을 때 (BR-MENU-0019, design-spec.md 6절) */
const TemplateFirst = ({ search }: { search: string }) => {
  const navigate = useNavigate();
  return (
    <>
      {/* 도구 줄은 같은 자리에 흐리게 잠가 둔다 */}
      <InputToolbar
        locked
        date={new Date()}
        week={getWeekOfMonth(new Date())}
        range=""
        canRegister={false}
        template={
          <TemplateSelect
            locked
            tabIndex={-1}
            options={[{ templateId: 0, templateName: '템플릿' }]}
            value={0}
          />
        }
      />
      <div
        css={css`
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          padding: 72px 20px 88px;
        `}
      >
        <h1
          css={css`
            font-size: var(--font_size_24);
            font-weight: var(--font_weight_bold);
            color: var(--color_06);
          `}
        >
          템플릿을 먼저 저장해 주세요
        </h1>
        <AdminButton
          type="button"
          primary
          onClick={() => navigate(`/admin/template${search}`)}
          css={css`
            height: 50px;
          `}
        >
          템플릿 만들러 가기
        </AdminButton>
      </div>
    </>
  );
};

interface MenuInputAreaProps {
  onUnsavedChange: (unsaved: boolean, kept: boolean) => void;
}

const MenuInputArea = ({ onUnsavedChange }: MenuInputAreaProps) => {
  const { me, ownId, restaurantId, search } = useAdminRestaurant();
  const { data, error, refetch } = useQuery({
    queryKey: ['restaurantTemplates', restaurantId],
    queryFn: () => fetchTemplates(restaurantId as number),
    networkMode: 'always', // 끊긴 동안 로딩만 도는 대신 바로 [다시 시도]를 보인다
    enabled: restaurantId !== undefined,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  // 최고 관리자가 식당 번호 없이 오면 식당 관리에서 고른다
  if (restaurantId === undefined) return <Navigate to="/admin/restaurants" replace />;
  if (data && me) {
    if (data.length === 0 && !isMobile) return <AdminNotice message="아직 템플릿이 없어요." />;
    // 최고 관리자도 쓰므로 /user/me 대신 템플릿 목록의 savedYn 을 본다
    if (!data.some(({ savedYn }) => savedYn === 'Y'))
      return isMobile ? (
        <PcNotice
          title="템플릿을 먼저 저장해 주세요"
          text="PC에서 먹구에 로그인해 [템플릿]을 열어 주세요."
        />
      ) : (
        <TemplateFirst search={search} />
      );
    return (
      <MenuInput
        key={restaurantId}
        userId={me.id}
        restaurantId={restaurantId}
        templates={data}
        showPhotoUpload={isAdmin(me)}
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

const Admin = () => {
  const [unsaved, setUnsaved] = useState(false);
  const [kept, setKept] = useState(false);
  const blocker = useLeaveGuard(unsaved, !kept);
  const onUnsavedChange = useCallback((nextUnsaved: boolean, nextKept: boolean) => {
    setUnsaved(nextUnsaved);
    setKept(nextKept);
  }, []);

  return (
    <div
      css={css`
        min-height: 100vh;
      `}
    >
      <AdminHeader unsaved={unsaved} />
      <MenuInputArea onUnsavedChange={onUnsavedChange} />
      {blocker.state === 'blocked' && (
        <AdminDialog
          {...(kept
            ? { ...KEPT_TEXT, confirmText: '나가기' }
            : {
                title: '저장하지 않은 내용이 있어요',
                description: '이 화면을 나가면 입력한 내용이 사라져요.',
                confirmText: '저장 안 하고 나가기',
              })}
          closeOnBack={false}
          onCancel={blocker.reset}
          onConfirm={blocker.proceed}
        />
      )}
    </div>
  );
};

export default Admin;
