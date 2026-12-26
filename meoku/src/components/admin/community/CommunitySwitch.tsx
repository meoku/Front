// 탭 하나를 이용자에게 보이고 감춘다. 누르면 바로 저장한다 (BR-COMMUNITY-0002)
import { css } from '@emotion/react';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  CommunitySettings,
  fetchCommunitySettings,
  saveCommunitySettings,
} from '../../../api/communityAdminApi';
import { getErrorMessage } from '../../../utils/apiError';
import { tagCss, themeTagCss } from '../../community/communityStyles';
import Toast from '../Toast';

const switchCss = css`
  display: flex;
  align-items: center;
  gap: 10px;
  height: 44px;
  padding: 0;
  border: 0;
  background: none;
  font-family: inherit;
  font-size: var(--font_size_16);
  font-weight: var(--font_weight_bold);
  color: #000;
  cursor: pointer;
  i {
    position: relative;
    flex: none;
    width: 40px;
    height: 20px;
    border-radius: 10px;
    background: var(--color_03);
    transition: background 0.15s;
  }
  i::after {
    content: '';
    position: absolute;
    top: 3px;
    left: 3px;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: var(--background_color_02);
    transition: transform 0.15s;
  }
  &[aria-checked='true'] i {
    background: var(--color_01);
  }
  &[aria-checked='true'] i::after {
    transform: translateX(20px);
  }
  &:focus-visible {
    outline: 2px solid var(--color_06);
    outline-offset: 2px;
  }
`;

interface CommunitySwitchProps {
  restaurantId: number;
  settings: CommunitySettings;
  field: keyof CommunitySettings;
  /** 화면을 읽어 줄 때의 탭 이름 */
  name: string;
  /** 자리만 남긴다 */
  hidden: boolean;
}

const CommunitySwitch = ({ restaurantId, settings, field, name, hidden }: CommunitySwitchProps) => {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<{ id: number; text: string } | null>(null);
  const on = settings[field] === 'Y';

  const save = async () => {
    if (pending) return;
    setPending(true);
    try {
      // 그사이 다른 관리자가 바꾼 것을 옛 값으로 되돌리지 않게 다시 읽고 하나만 바꾼다
      const latest = await fetchCommunitySettings(restaurantId);
      const saved = await saveCommunitySettings(restaurantId, {
        ...latest,
        [field]: on ? 'N' : 'Y',
      });
      // 저장하기 전에 읽던 옛 값이 늦게 와서 덮지 않게 한다
      await queryClient.cancelQueries({ queryKey: ['communitySettings', restaurantId] });
      queryClient.setQueryData(['communitySettings', restaurantId], saved);
      // 이용자 화면의 탭도 새 값으로
      queryClient.invalidateQueries({ queryKey: ['publicRestaurant'] });
    } catch (error) {
      setNotice({
        id: Date.now(),
        text: getErrorMessage(error, '저장하지 못했어요. 다시 시도해 주세요.'),
      });
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={`${name} 이용자에게 보이기`}
        onClick={save}
        css={[
          switchCss,
          hidden &&
            css`
              visibility: hidden;
            `,
        ]}
      >
        <i aria-hidden="true" />
        이용자에게 보이기
        <span
          css={[
            on ? themeTagCss : tagCss,
            css`
              font-size: var(--font_size_16);
            `,
          ]}
        >
          {on ? '켜짐' : '꺼짐'}
        </span>
      </button>
      {notice && (
        <Toast key={notice.id} onClose={() => setNotice(null)}>
          {notice.text}
        </Toast>
      )}
    </>
  );
};

export default CommunitySwitch;
