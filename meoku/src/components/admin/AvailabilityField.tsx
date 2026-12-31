import { css, keyframes } from '@emotion/react';
import { Check, LoaderCircle } from 'lucide-react';
import { InputHTMLAttributes, ReactNode, useId } from 'react';
import { AvailabilityStatus } from '../../hooks/useAvailability';
import AdminButton from './AdminButton';
import { fieldCss, inputCss, msgCss } from './adminStyles';

const spin = keyframes`
  to { transform: rotate(360deg); }
`;

const COMMON = {
  checking: '쓸 수 있는지 확인하고 있어요...',
  failed: '확인하지 못했어요. 다시 확인해 주세요.',
};

const TEXTS = {
  managerId: {
    ...COMMON,
    idle: '5~20자, 영문·숫자·하이픈(-)',
    invalid: '영문·숫자·하이픈(-)으로 5~20자만 쓸 수 있어요.',
    available: '쓸 수 있는 아이디예요.',
    taken: '이미 있는 아이디예요. 다른 아이디를 적어 주세요.',
  },
  restaurantName: {
    ...COMMON,
    idle: '',
    invalid: '식당 이름을 적어 주세요.',
    available: '쓸 수 있는 이름이에요.',
    taken: '이미 있는 이름이에요.',
  },
};

interface AvailabilityFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  kind: keyof typeof TEXTS;
  status: AvailabilityStatus;
  /** 저장할 때 서버가 알려준 이유. 있으면 안내 줄에 먼저 보인다 */
  error?: string | null;
  onRecheck: () => void;
  /** 칸 오른쪽에 붙는 버튼 */
  button?: ReactNode;
}

/** 자동 중복 확인이 붙은 입력칸. 어떤 상태든 높이가 같다 (design-spec.md 3절) */
const AvailabilityField = ({
  label,
  kind,
  status,
  error,
  onRecheck,
  button,
  ...inputProps
}: AvailabilityFieldProps) => {
  const id = useId();
  const bad = Boolean(error) || status === 'taken' || status === 'invalid';
  const state = bad ? 'err' : status === 'available' ? 'ok' : undefined;
  const failed = !error && status === 'failed';

  return (
    <div css={fieldCss}>
      <label htmlFor={id}>{label}</label>
      <div
        css={css`
          display: flex;
          gap: var(--space_2);
        `}
      >
        <div
          css={css`
            position: relative;
            flex: 1;
            min-width: 0;
            & > svg {
              position: absolute;
              top: 14px;
              right: 14px;
            }
          `}
        >
          <input
            id={id}
            autoComplete="off"
            aria-invalid={bad}
            aria-describedby={`${id}-msg`}
            {...inputProps}
            css={[
              inputCss(state),
              css`
                padding-right: ${failed && !button ? 96 : 54}px;
              `,
            ]}
          />
          {!error && status === 'checking' && (
            <LoaderCircle
              size={22}
              aria-hidden="true"
              css={css`
                color: var(--color_05);
                animation: ${spin} 1s linear infinite;
              `}
            />
          )}
          {!error && status === 'available' && (
            <Check size={22} color="var(--color_06)" aria-hidden="true" />
          )}
          {/* 오른쪽 버튼이 없는 칸은 칸 안에 둔다. 칸 폭이 변하지 않는다 */}
          {failed && !button && (
            <AdminButton
              type="button"
              dark
              small
              onClick={onRecheck}
              css={css`
                position: absolute;
                top: 7px;
                right: 7px;
              `}
            >
              다시 확인
            </AdminButton>
          )}
        </div>
        {/* 확인에 실패하면 오른쪽 버튼 자리를 [다시 확인]이 대신한다. 두 버튼을 같은 칸에 겹쳐 폭이 그대로다 */}
        {button && (
          <div
            css={css`
              display: grid;
              flex: none;
              & > * {
                grid-area: 1 / 1;
              }
            `}
          >
            <div
              css={css`
                display: flex;
                visibility: ${failed ? 'hidden' : 'visible'};
                /* [다시 확인]보다 좁은 버튼도 채워 오른쪽 끝을 맞춘다 */
                & > * {
                  flex: 1;
                }
              `}
            >
              {button}
            </div>
            <AdminButton
              type="button"
              dark
              onClick={onRecheck}
              css={css`
                height: 50px;
                visibility: ${failed ? 'visible' : 'hidden'};
              `}
            >
              다시 확인
            </AdminButton>
          </div>
        )}
      </div>
      <p id={`${id}-msg`} aria-live="polite" css={msgCss(state)}>
        {error ?? TEXTS[kind][status]}
      </p>
    </div>
  );
};

export default AvailabilityField;
