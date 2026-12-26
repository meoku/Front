// 닉네임, 내 식당, 나이대·성별. 가입과 내 정보가 같이 쓴다 (SCR-AUTH-0002, SCR-AUTH-0010)
import { css } from '@emotion/react';
import { ChevronRight, RefreshCw } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { checkAvailable, fetchNewNickname, Profile } from '../../api/authApi';
import { AvailabilityStatus, useAvailability } from '../../hooks/useAvailability';
import { overseasNotice } from '../../legal/privacy';
import { getErrorMessage } from '../../utils/apiError';
import { fieldCss, msgCss } from '../admin/adminStyles';
import { cardCss, cardRowCss } from './authStyles';
import Checkbox from './Checkbox';
import LegalPopup from './LegalPopup';
import RestaurantPicker from './RestaurantPicker';
import TextField, {
  boxCss,
  floatedCss,
  iconButtonCss,
  labelCss as textLabelCss,
} from './TextField';

const AGES = ['14~19세', '20대', '30대', '40대', '50대', '60대 이상'];
const SEXES = [
  { value: 'M', label: '남성' },
  { value: 'F', label: '여성' },
] as const;

const isNickname = (value: string) => /^[가-힣A-Za-z0-9]{2,12}$/.test(value);

/** savedNickname: 이미 내가 쓰는 닉네임. 겹치는지 묻지 않는다 */
export const useNicknameStatus = (nickname: string, savedNickname?: string) => {
  // 대소문자만 바꾼 것도 나와 겹치는 것이라 괜찮다
  const mine =
    nickname !== '' &&
    (nickname === savedNickname ||
      (isNickname(nickname) && nickname.toLowerCase() === savedNickname?.toLowerCase()));
  const { status, recheck } = useAvailability(
    nickname,
    isNickname(nickname) && !mine,
    'nickname',
    (value) => checkAvailable('nickname', value),
  );
  return { status: mine ? ('available' as const) : status, mine, recheck };
};

/** 나이대나 성별을 골랐으면 두 동의가 있어야 저장할 수 있다 (BR-AUTH-0016) */
export const needsConsent = ({ ageRange, sex, optionalConsent, overseasConsent }: Profile) =>
  (ageRange !== null || sex !== null) && !(optionalConsent && overseasConsent);

const chipsCss = (columns: number) => css`
  display: grid;
  grid-template-columns: repeat(${columns}, minmax(0, 1fr));
  gap: var(--space_2);
`;

const chipCss = css`
  height: 44px;
  padding: 0;
  border: var(--border_default);
  border-radius: var(--radius_mobile);
  background: var(--background_color_02);
  font-family: inherit;
  font-size: var(--font_size_14);
  color: var(--color_06);
  cursor: pointer;
  &[aria-pressed='true'] {
    border-color: var(--color_01);
    background: #fff5eb;
    font-weight: var(--font_weight_bold);
  }
`;

const labelCss = css`
  font-size: var(--font_size_14);
  font-weight: var(--font_weight_bold);
  line-height: 20px;
  color: var(--color_06);
  small {
    margin-left: 4px;
    font-size: var(--font_size_12);
    font-weight: var(--font_weight_regular);
    color: var(--color_05);
  }
`;

const consentTextCss = css`
  height: auto;
  margin-top: 6px;
  white-space: normal;
  word-break: keep-all;
  strong {
    font-weight: var(--font_weight_bold);
    color: var(--color_06);
  }
  &:empty {
    display: none;
  }
`;

interface ProfileFieldsProps {
  value: Profile;
  onChange: (changes: Partial<Profile>) => void;
  nicknameStatus: AvailabilityStatus;
  /** 이미 내가 쓰는 닉네임 그대로다 */
  nicknameMine?: boolean;
  onRecheckNickname: () => void;
  /** 저장할 때 서버가 알려 준 이유 */
  errors: { nickname?: string; restaurant?: string };
  /** 동의하지 않고 저장하려고 했다 */
  consentMissing: boolean;
}

const ProfileFields = ({
  value,
  onChange,
  nicknameStatus,
  nicknameMine = false,
  onRecheckNickname,
  errors,
  consentMissing,
}: ProfileFieldsProps) => {
  const id = useId();
  const [picking, setPicking] = useState(false);
  const [rolling, setRolling] = useState(false);
  const [rollFailed, setRollFailed] = useState('');

  // 늦게 온 새 이름이 그사이 직접 적은 이름을 덮지 않게 한다
  const latestNickname = useRef(value.nickname);
  latestNickname.current = value.nickname;

  const reroll = async () => {
    if (rolling) return;
    const before = value.nickname;
    setRolling(true);
    setRollFailed('');
    try {
      const nickname = await fetchNewNickname();
      if (latestNickname.current === before) onChange({ nickname });
    } catch (err) {
      setRollFailed(getErrorMessage(err, '새 이름을 뽑지 못했어요. 직접 적어 주세요.'));
    }
    setRolling(false);
  };

  // 다시 누르면 고른 것을 푼다. 둘 다 풀면 동의도 필요 없다
  const pick = (changes: Pick<Partial<Profile>, 'ageRange' | 'sex'>) => {
    const { ageRange, sex } = { ...value, ...changes };
    const none = ageRange === null && sex === null;
    onChange(none ? { ...changes, optionalConsent: false, overseasConsent: false } : changes);
  };

  const nicknameError =
    errors.nickname ??
    (nicknameStatus === 'taken'
      ? '이미 쓰고 있는 닉네임이에요.'
      : nicknameStatus === 'invalid'
        ? '2~12자 한글·영문·숫자로 적어 주세요.'
        : undefined);
  const failed = nicknameStatus === 'failed';
  const usable = nicknameStatus === 'available' && !nicknameMine;

  return (
    <div
      css={css`
        display: flex;
        flex-direction: column;
        gap: 12px;
      `}
    >
      <TextField
        label="닉네임"
        autoComplete="off"
        maxLength={12}
        value={value.nickname}
        onChange={(e) => {
          setRollFailed('');
          onChange({ nickname: e.target.value });
        }}
        state={nicknameError || failed || rollFailed ? 'err' : usable ? 'good' : undefined}
        message={
          nicknameError ??
          (failed
            ? '확인하지 못했어요. 오른쪽을 눌러 다시 확인해 주세요.'
            : rollFailed
              ? rollFailed
              : !value.nickname
                ? '닉네임을 적어 주세요.'
                : usable
                  ? '사용할 수 있는 닉네임입니다. 실명은 쓰지 말아 주세요.'
                  : '실명은 쓰지 말아 주세요.')
        }
        icon={
          <button
            type="button"
            aria-label={failed ? '닉네임 다시 확인' : '닉네임 다시 뽑기'}
            onClick={failed ? onRecheckNickname : reroll}
            css={iconButtonCss}
          >
            <RefreshCw size={20} aria-hidden="true" />
          </button>
        }
      />

      <div>
        <button
          type="button"
          onClick={() => setPicking(true)}
          aria-describedby={`${id}-restaurant-msg`}
          css={[
            boxCss(Boolean(errors.restaurant)),
            css`
              position: relative;
              padding-right: 54px;
              overflow: hidden;
              text-align: left;
              text-overflow: ellipsis;
              white-space: nowrap;
              cursor: pointer;
              svg {
                position: absolute;
                top: 17px;
                right: 14px;
                color: var(--color_05);
              }
            `,
          ]}
        >
          <span css={[textLabelCss, value.restaurant && floatedCss]}>내 식당</span>{' '}
          {value.restaurant?.restaurantName}
          <ChevronRight size={20} aria-hidden="true" />
        </button>
        <p
          id={`${id}-restaurant-msg`}
          aria-live="polite"
          css={[
            msgCss('err'),
            css`
              /* 알릴 것이 없으면 자리도 없다. 있을 때만 생긴다 */
              height: auto;
              margin-top: ${errors.restaurant ? 3 : 0}px;
            `,
          ]}
        >
          {errors.restaurant}
        </p>
      </div>

      <div
        role="group"
        aria-labelledby={`${id}-age`}
        css={[
          fieldCss,
          css`
            margin-top: var(--space_2);
          `,
        ]}
      >
        <p id={`${id}-age`} css={labelCss}>
          나이대<small>선택</small>
        </p>
        <div css={chipsCss(3)}>
          {AGES.map((ageRange) => (
            <button
              key={ageRange}
              type="button"
              aria-pressed={value.ageRange === ageRange}
              onClick={() => pick({ ageRange: value.ageRange === ageRange ? null : ageRange })}
              css={chipCss}
            >
              {ageRange}
            </button>
          ))}
        </div>
      </div>

      <div
        role="group"
        aria-labelledby={`${id}-sex`}
        css={[
          fieldCss,
          css`
            margin-top: var(--space_2);
          `,
        ]}
      >
        <p id={`${id}-sex`} css={labelCss}>
          성별<small>선택</small>
        </p>
        <div css={chipsCss(2)}>
          {SEXES.map(({ value: sex, label }) => (
            <button
              key={sex}
              type="button"
              aria-pressed={value.sex === sex}
              onClick={() => pick({ sex: value.sex === sex ? null : sex })}
              css={chipCss}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 고른 사람에게만 보인다. 두 동의는 법에 따라 따로 받는다 (BR-AUTH-0016) */}
      {(value.ageRange !== null || value.sex !== null) && (
        <div
          role="group"
          aria-label="나이대·성별 동의"
          css={css`
            margin-top: var(--space_2);
          `}
        >
          <div css={cardCss}>
            <div css={cardRowCss}>
              <Checkbox
                checked={value.optionalConsent}
                onChange={(optionalConsent) => onChange({ optionalConsent })}
              >
                나이대·성별 수집·이용 동의 (선택)
              </Checkbox>
            </div>
            <div css={cardRowCss}>
              <Checkbox
                checked={value.overseasConsent}
                onChange={(overseasConsent) => onChange({ overseasConsent })}
              >
                국외 이전 동의 (선택)
              </Checkbox>
              <LegalPopup title="국외 이전 안내">
                {overseasNotice.map(({ text, strong }) => (
                  <p
                    key={text}
                    css={
                      strong &&
                      css`
                        font-weight: var(--font_weight_bold);
                      `
                    }
                  >
                    {text}
                  </p>
                ))}
              </LegalPopup>
            </div>
          </div>
          {/* 동의받을 때 꼭 알려야 하는 내용이라 늘 보인다. 보관 기간은 눈에 띄게 한다 */}
          <p css={[msgCss(undefined), consentTextCss]}>
            메뉴 선호도 조사와 메뉴 반영에 쓰고, <strong>탈퇴하거나 풀 때까지 보관</strong>해요.
            동의하지 않아도 가입할 수 있어요.
          </p>
          <p aria-live="polite" css={[msgCss('err'), consentTextCss]}>
            {consentMissing &&
              needsConsent(value) &&
              '저장하려면 둘 다 동의하거나, 고른 것을 다시 눌러 풀어 주세요.'}
          </p>
        </div>
      )}

      {picking && (
        <RestaurantPicker
          currentCode={value.restaurant?.addressCode}
          onClose={() => setPicking(false)}
          onPick={(restaurant) => {
            setPicking(false);
            onChange({ restaurant });
          }}
        />
      )}
    </div>
  );
};

export default ProfileFields;
