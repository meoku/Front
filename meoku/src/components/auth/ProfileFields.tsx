// 닉네임, 내 식당, 나이대·성별 칸. 가입과 내 정보가 같이 쓴다 (SCR-AUTH-0002, SCR-AUTH-0010)
import { css } from '@emotion/react';
import { ChevronRight, RefreshCw, X } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { checkAvailable, fetchNewNickname, Profile } from '../../api/authApi';
import { AvailabilityStatus, useAvailability } from '../../hooks/useAvailability';
import { getErrorMessage } from '../../utils/apiError';
import { overLimit } from '../../utils/textLimit';
import { fieldCss, msgCss } from '../admin/adminStyles';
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

/** 다시 뽑기를 한 번 누르면 이만큼 다시 못 누른다 */
const REROLL_WAIT_MS = 1000;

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

/** 나이대나 성별을 골랐는데 선택 동의가 모자란다. 이대로는 저장할 수 없다 (BR-AUTH-0016) */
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

interface NicknameFieldProps {
  value: string;
  onChange: (nickname: string) => void;
  status: AvailabilityStatus;
  /** 이미 내가 쓰는 닉네임 그대로다 */
  mine?: boolean;
  onRecheck: () => void;
  /** 저장할 때 서버가 알려 준 이유 */
  error?: string;
}

export const NicknameField = ({
  value,
  onChange,
  status,
  mine = false,
  onRecheck,
  error,
}: NicknameFieldProps) => {
  const [rolling, setRolling] = useState(false);
  const [rollFailed, setRollFailed] = useState('');

  // 늦게 온 새 이름이 그사이 직접 적은 이름을 덮지 않게 한다
  const latestNickname = useRef(value);
  latestNickname.current = value;

  const reroll = async () => {
    if (rolling) return;
    const before = value;
    setRolling(true);
    setRollFailed('');
    const wait = new Promise((resolve) => setTimeout(resolve, REROLL_WAIT_MS));
    try {
      const nickname = await fetchNewNickname();
      if (latestNickname.current === before) onChange(nickname);
    } catch (err) {
      setRollFailed(getErrorMessage(err, '새 이름을 뽑지 못했어요. 직접 적어 주세요.'));
    }
    await wait;
    setRolling(false);
  };

  const nicknameError =
    overLimit(value, 12) ??
    error ??
    (status === 'taken'
      ? '이미 쓰고 있는 닉네임이에요.'
      : status === 'invalid'
        ? '2~12자 한글·영문·숫자로 적어 주세요.'
        : undefined);
  const failed = status === 'failed';
  const usable = status === 'available' && !mine;

  return (
    <TextField
      label="닉네임"
      autoComplete="off"
      value={value}
      onChange={(e) => {
        setRollFailed('');
        onChange(e.target.value);
      }}
      state={nicknameError || failed || rollFailed ? 'err' : usable ? 'good' : undefined}
      message={
        nicknameError ??
        (failed
          ? '확인하지 못했어요. 오른쪽을 눌러 다시 확인해 주세요.'
          : rollFailed
            ? rollFailed
            : !value
              ? '닉네임을 적어 주세요.'
              : usable
                ? '사용할 수 있는 닉네임입니다. 실명은 쓰지 말아 주세요.'
                : '실명은 쓰지 말아 주세요.')
      }
      icon={
        <button
          type="button"
          aria-label={failed ? '닉네임 다시 확인' : '닉네임 다시 뽑기'}
          aria-disabled={rolling && !failed}
          onClick={failed ? onRecheck : reroll}
          css={iconButtonCss}
        >
          <RefreshCw size={20} aria-hidden="true" />
        </button>
      }
    />
  );
};

interface RestaurantFieldProps {
  value: Profile['restaurant'];
  onChange: (restaurant: Profile['restaurant']) => void;
  error?: string;
  /** 알릴 것이 없는 동안 칸 아래에 보인다 */
  hint?: string;
}

/** 안 골라도 된다 (BR-AUTH-0017) */
export const RestaurantField = ({ value, onChange, error, hint }: RestaurantFieldProps) => {
  const id = useId();
  const [picking, setPicking] = useState(false);
  const box = useRef<HTMLButtonElement>(null);
  return (
    <>
      <div
        css={css`
          position: relative;
        `}
      >
        <button
          ref={box}
          type="button"
          onClick={() => setPicking(true)}
          aria-describedby={`${id}-restaurant-msg`}
          css={[
            boxCss(Boolean(error)),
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
          <span css={[textLabelCss, value && floatedCss]}>내 식당 (선택)</span>{' '}
          {value?.restaurantName}
          {!value && <ChevronRight size={20} aria-hidden="true" />}
        </button>
        {value && (
          <button
            type="button"
            aria-label="내 식당 비우기"
            onClick={() => {
              onChange(null);
              // 누른 버튼이 사라지므로 칸으로 옮긴다
              box.current?.focus();
            }}
            css={iconButtonCss}
          >
            <X size={20} aria-hidden="true" />
          </button>
        )}
        <p
          id={`${id}-restaurant-msg`}
          aria-live="polite"
          css={[
            msgCss(error ? 'err' : undefined),
            css`
              /* 알릴 것이 없으면 자리도 없다. 있을 때만 생긴다 */
              height: auto;
              margin-top: ${error || hint ? 3 : 0}px;
              white-space: normal;
              word-break: keep-all;
            `,
          ]}
        >
          {error ?? hint}
        </p>
      </div>

      {picking && (
        <RestaurantPicker
          currentCode={value?.addressCode}
          onClose={() => setPicking(false)}
          onPick={(restaurant) => {
            setPicking(false);
            onChange(restaurant);
          }}
        />
      )}
    </>
  );
};

interface AgeSexFieldsProps {
  value: Pick<Profile, 'ageRange' | 'sex'>;
  onChange: (changes: Partial<Pick<Profile, 'ageRange' | 'sex'>>) => void;
}

/** 안 골라도 된다. 다시 누르면 고른 것을 푼다 */
export const AgeSexFields = ({ value, onChange }: AgeSexFieldsProps) => {
  const id = useId();
  return (
    <>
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
              onClick={() => onChange({ ageRange: value.ageRange === ageRange ? null : ageRange })}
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
              onClick={() => onChange({ sex: value.sex === sex ? null : sex })}
              css={chipCss}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </>
  );
};
