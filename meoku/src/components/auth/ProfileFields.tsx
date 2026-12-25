// 닉네임, 내 식당, 나이대·성별. 가입의 정보 입력과 내 정보가 같이 쓴다 (SCR-AUTH-0002, SCR-AUTH-0010)
import { css } from '@emotion/react';
import { useId, useRef, useState } from 'react';
import { checkAvailable, fetchNewNickname, Profile } from '../../api/authApi';
import { AvailabilityStatus, useAvailability } from '../../hooks/useAvailability';
import { overseasNotice } from '../../legal/privacy';
import { fieldCss, inputCss, msgCss } from '../admin/adminStyles';
import { cardCss, cardRowCss, inputRowCss, secondaryCss, termBodyCss } from './authStyles';
import Checkbox from './Checkbox';
import Expandable from './Expandable';
import RestaurantPicker from './RestaurantPicker';

const AGES = ['14~19세', '20대', '30대', '40대', '50대', '60대 이상', null];
const SEXES = [
  { value: 'M', label: '남성' },
  { value: 'F', label: '여성' },
  { value: null, label: '선택 안 함' },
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
  return { status: mine ? ('available' as const) : status, recheck };
};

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
  &:disabled {
    cursor: not-allowed;
  }
  &:disabled:not([aria-pressed='true']) {
    border-color: var(--color_02);
    background: var(--color_02);
    color: var(--color_04);
  }
`;

const labelCss = css`
  font-size: var(--font_size_14);
  font-weight: var(--font_weight_bold);
  line-height: 20px;
  color: var(--color_06);
`;

interface ProfileFieldsProps {
  value: Profile;
  onChange: (changes: Partial<Profile>) => void;
  nicknameStatus: AvailabilityStatus;
  onRecheckNickname: () => void;
  /** 저장할 때 서버가 알려 준 이유 */
  errors: { nickname?: string; restaurant?: string };
}

const ProfileFields = ({
  value,
  onChange,
  nicknameStatus,
  onRecheckNickname,
  errors,
}: ProfileFieldsProps) => {
  const id = useId();
  const [picking, setPicking] = useState(false);
  const [rolling, setRolling] = useState(false);
  const [rollFailed, setRollFailed] = useState(false);
  const consented = value.optionalConsent && value.overseasConsent;

  // 늦게 온 새 이름이 그사이 직접 적은 이름을 덮지 않게 한다
  const latestNickname = useRef(value.nickname);
  latestNickname.current = value.nickname;

  const reroll = async () => {
    if (rolling) return;
    const before = value.nickname;
    setRolling(true);
    setRollFailed(false);
    try {
      const nickname = await fetchNewNickname();
      if (latestNickname.current === before) onChange({ nickname });
    } catch {
      setRollFailed(true);
    }
    setRolling(false);
  };

  // 동의를 풀면 고른 값도 지운다 (BR-AUTH-0016)
  const setConsent = (changes: Partial<Profile>) => {
    const next = { ...value, ...changes };
    const both = next.optionalConsent && next.overseasConsent;
    onChange(both ? changes : { ...changes, ageRange: null, sex: null });
  };

  const nicknameError =
    errors.nickname ??
    (nicknameStatus === 'invalid' || nicknameStatus === 'idle'
      ? '2~12자 한글·영문·숫자로 적어 주세요.'
      : nicknameStatus === 'taken'
        ? '이미 쓰고 있는 닉네임이에요.'
        : undefined);
  // 처음 이름을 뽑는 동안에는 빈칸이어도 틀렸다고 하지 않는다
  const showNicknameError = nicknameError && !(value.nickname === '' && !errors.nickname);

  return (
    <>
      <div css={fieldCss}>
        <label htmlFor={`${id}-nickname`}>닉네임</label>
        <div css={inputRowCss}>
          <input
            id={`${id}-nickname`}
            autoComplete="off"
            maxLength={12}
            value={value.nickname}
            onChange={(e) => onChange({ nickname: e.target.value })}
            aria-invalid={Boolean(showNicknameError)}
            aria-describedby={`${id}-nickname-msg`}
            css={[
              inputCss(showNicknameError ? 'err' : undefined),
              css`
                flex: 1;
                min-width: 0;
              `,
            ]}
          />
          {nicknameStatus === 'failed' ? (
            <button type="button" onClick={onRecheckNickname} css={secondaryCss}>
              다시 확인
            </button>
          ) : (
            <button type="button" onClick={reroll} css={secondaryCss}>
              다시 뽑기
            </button>
          )}
        </div>
        <p
          id={`${id}-nickname-msg`}
          aria-live="polite"
          css={msgCss(showNicknameError ? 'err' : undefined)}
        >
          {showNicknameError
            ? nicknameError
            : nicknameStatus === 'failed'
              ? '확인하지 못했어요. 다시 확인해 주세요.'
              : rollFailed
                ? '새 이름을 뽑지 못했어요. 직접 적거나 다시 눌러 주세요.'
                : '실명은 쓰지 말아 주세요.'}
        </p>
      </div>

      <div
        role="group"
        aria-labelledby={`${id}-restaurant`}
        css={[
          fieldCss,
          css`
            margin-top: 12px;
          `,
        ]}
      >
        <p id={`${id}-restaurant`} css={labelCss}>
          내 식당
        </p>
        <div css={inputRowCss}>
          <p
            css={[
              inputCss(errors.restaurant ? 'err' : undefined),
              css`
                flex: 1;
                min-width: 0;
                overflow: hidden;
                line-height: 48px;
                text-overflow: ellipsis;
                white-space: nowrap;
              `,
            ]}
          >
            {value.restaurant?.restaurantName}
          </p>
          <button type="button" onClick={() => setPicking(true)} css={secondaryCss}>
            {value.restaurant ? '바꾸기' : '고르기'}
          </button>
        </div>
        <p aria-live="polite" css={msgCss('err')}>
          {errors.restaurant}
        </p>
      </div>

      <div
        role="group"
        aria-labelledby={`${id}-optional`}
        css={css`
          margin-top: 4px;
        `}
      >
        <p id={`${id}-optional`} css={labelCss}>
          나이대와 성별{' '}
          <span
            css={css`
              font-size: var(--font_size_12);
              font-weight: var(--font_weight_regular);
              color: var(--color_05);
            `}
          >
            선택
          </span>
        </p>
        <div
          css={[
            cardCss,
            css`
              margin-top: 8px;
            `,
          ]}
        >
          <div css={cardRowCss}>
            <Checkbox
              checked={value.optionalConsent}
              onChange={(optionalConsent) => setConsent({ optionalConsent })}
            >
              수집·이용 동의 (선택)
            </Checkbox>
          </div>
          <div css={termBodyCss}>
            {
              '이용 목적: 메뉴 선호도 조사와 메뉴 반영\n받는 정보: 나이대, 성별\n보관: 탈퇴하거나 동의를 풀 때까지\n동의하지 않아도 가입할 수 있어요.'
            }
          </div>
          <Expandable label="국외 이전 안내" body={overseasNotice}>
            <Checkbox
              checked={value.overseasConsent}
              onChange={(overseasConsent) => setConsent({ overseasConsent })}
            >
              국외 이전 동의 (선택)
            </Checkbox>
          </Expandable>
        </div>
      </div>

      <div
        role="group"
        aria-labelledby={`${id}-age`}
        css={[
          fieldCss,
          css`
            margin-top: 12px;
          `,
        ]}
      >
        <p id={`${id}-age`} css={labelCss}>
          나이대
        </p>
        <div css={chipsCss(4)}>
          {AGES.map((ageRange) => (
            <button
              key={ageRange}
              type="button"
              disabled={!consented}
              aria-pressed={value.ageRange === ageRange}
              onClick={() => onChange({ ageRange })}
              css={chipCss}
            >
              {ageRange ?? '선택 안 함'}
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
            margin-top: 12px;
          `,
        ]}
      >
        <p id={`${id}-sex`} css={labelCss}>
          성별
        </p>
        <div css={chipsCss(3)}>
          {SEXES.map(({ value: sex, label }) => (
            <button
              key={label}
              type="button"
              disabled={!consented}
              aria-pressed={value.sex === sex}
              onClick={() => onChange({ sex })}
              css={chipCss}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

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
    </>
  );
};

export default ProfileFields;
