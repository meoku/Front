// 게시판과 메뉴 제안을 켜고 끈다. 누르면 바로 저장한다 (BR-COMMUNITY-0002)
import { css } from '@emotion/react';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  CommunitySettings,
  fetchCommunitySettings,
  saveCommunitySettings,
} from '../../../api/communityAdminApi';
import { getErrorMessage } from '../../../utils/apiError';
import Toast from '../Toast';

const SWITCHES: { key: keyof CommunitySettings; name: string }[] = [
  { key: 'boardYn', name: '게시판' },
  { key: 'suggestionYn', name: '메뉴 제안' },
];

const switchCss = css`
  display: flex;
  align-items: center;
  gap: 10px;
  height: 44px;
  padding: 0;
  border: 0;
  background: none;
  font-family: inherit;
  font-size: var(--font_size_14);
  font-weight: var(--font_weight_bold);
  color: var(--color_06);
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

interface CommunitySwitchesProps {
  restaurantId: number;
  settings: CommunitySettings;
}

const CommunitySwitches = ({ restaurantId, settings }: CommunitySwitchesProps) => {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<{ id: number; text: string } | null>(null);

  const save = async ({ key }: (typeof SWITCHES)[number], value: 'Y' | 'N') => {
    if (pending) return;
    setPending(true);
    try {
      // 그사이 다른 관리자가 바꾼 것을 옛 값으로 되돌리지 않게 다시 읽고 하나만 바꾼다
      const latest = await fetchCommunitySettings(restaurantId);
      const saved = await saveCommunitySettings(restaurantId, { ...latest, [key]: value });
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
    <div
      css={css`
        display: flex;
        gap: 28px;
      `}
    >
      {SWITCHES.map((item) => {
        const on = settings[item.key] === 'Y';
        return (
          <button
            key={item.key}
            type="button"
            role="switch"
            aria-checked={on}
            onClick={() => save(item, on ? 'N' : 'Y')}
            css={switchCss}
          >
            {item.name}
            <i aria-hidden="true" />
          </button>
        );
      })}
      {notice && (
        <Toast key={notice.id} onClose={() => setNotice(null)}>
          {notice.text}
        </Toast>
      )}
    </div>
  );
};

export default CommunitySwitches;
