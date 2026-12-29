// 탭 하나를 이용자에게 보이고 감춘다. 누르면 바로 바뀌고 저장된다 (BR-COMMUNITY-0002)
import { css } from '@emotion/react';
import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { isMobile } from 'react-device-detect';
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
  ${isMobile && 'height: 48px; gap: 8px; white-space: nowrap;'}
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
  const queryKey = ['communitySettings', restaurantId];
  const [notice, setNotice] = useState<{ id: number; text: string } | null>(null);
  // 누른 값들과 보내는 중인지. 탭을 옮겨도 이어진다
  const wanted = useRef<Partial<CommunitySettings>>({});
  const sending = useRef(false);
  const on = settings[field] === 'Y';

  /** 화면을 먼저 바꾸고 보낸다. 응답 전에 또 누르면 마지막 값까지 보내고, 실패하면 저장된 값으로 되돌린다 */
  const press = async () => {
    // 읽던 옛 값이 늦게 와서 덮지 않게 한다
    queryClient.cancelQueries({ queryKey });
    const changed = { [field]: on ? 'N' : 'Y' };
    wanted.current = { ...wanted.current, ...changed };
    queryClient.setQueryData(queryKey, { ...settings, ...changed });
    if (sending.current) return;
    sending.current = true;

    let saved = settings;
    let failed = false;
    try {
      let sent: Partial<CommunitySettings>;
      do {
        sent = wanted.current;
        // 그사이 다른 관리자가 바꾼 것을 옛 값으로 되돌리지 않게 다시 읽고 누른 것만 바꾼다
        const latest = await fetchCommunitySettings(restaurantId);
        saved = await saveCommunitySettings(restaurantId, { ...latest, ...sent });
      } while (sent !== wanted.current);
    } catch (error) {
      failed = true;
      setNotice({
        id: Date.now(),
        text: getErrorMessage(error, '저장하지 못했어요. 다시 시도해 주세요.'),
      });
    }
    wanted.current = {};
    sending.current = false;
    queryClient.cancelQueries({ queryKey });
    queryClient.setQueryData(queryKey, saved);
    // 저장됐는데 응답만 끊겼을 수 있다
    if (failed) queryClient.invalidateQueries({ queryKey });
    // 이용자 화면의 탭도 새 값으로
    queryClient.invalidateQueries({ queryKey: ['publicRestaurant'] });
  };

  return (
    <>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={`${name} 이용자에게 보이기`}
        onClick={press}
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
