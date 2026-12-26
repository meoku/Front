// 나이대·성별의 선택 동의 두 줄. 법에 따라 따로 받는다 (BR-AUTH-0016). cardCss 안에 넣는다
import { css } from '@emotion/react';
import { useId, useRef } from 'react';
import { Profile } from '../../api/authApi';
import { consentText } from '../../legal/consents';
import { cardRowCss, MOBILE, viewCss } from './authStyles';
import Checkbox from './Checkbox';
import LegalPopup from './LegalPopup';

type Consents = Pick<Profile, 'optionalConsent' | 'overseasConsent'>;

interface OptionalConsentsProps extends Consents {
  onChange: (changes: Partial<Consents>) => void;
  /** 나이대나 성별을 골랐는데 동의가 모자란다 */
  missing: boolean;
  /** 고른 나이대와 성별을 푼다 */
  onClearPicked: () => void;
  /** 이미 가입한 사람에게 보인다 (내 정보) */
  member?: boolean;
}

const OptionalConsents = ({
  optionalConsent,
  overseasConsent,
  onChange,
  missing,
  onClearPicked,
  member = false,
}: OptionalConsentsProps) => {
  const id = useId();
  const place = member ? 'member' : 'join';
  const { ageSex, ageSexNotice, overseas, overseasTitle, overseasNotice } = consentText;

  const first = useRef<HTMLDivElement>(null);
  const clearPicked = () => {
    onClearPicked();
    // 누른 버튼이 사라지므로 바로 위의 동의 칸으로 옮긴다
    first.current?.querySelector('input')?.focus();
  };
  return (
    <>
      <div css={cardRowCss}>
        <div ref={first}>
          <Checkbox
            checked={optionalConsent}
            describedBy={id}
            onChange={(checked) => onChange({ optionalConsent: checked })}
          >
            {ageSex}
          </Checkbox>
          {/* 동의받을 때 꼭 알려야 하는 내용이라 늘 보인다. 보관 기간은 눈에 띄게 한다 */}
          <p
            id={id}
            css={css`
              margin-top: 4px;
              padding-left: 29px;
              font-size: 13px;
              line-height: 20px;
              word-break: keep-all;
              color: var(--color_05);
              strong {
                font-weight: var(--font_weight_bold);
                color: var(--color_06);
              }
              ${MOBILE} {
                margin: -4px 0 8px;
                padding-left: 31px;
              }
            `}
          >
            {ageSexNotice.purpose} <strong>{ageSexNotice.period}</strong> {ageSexNotice.rest[place]}
          </p>
        </div>
      </div>
      <div css={cardRowCss}>
        <Checkbox
          checked={overseasConsent}
          onChange={(checked) => onChange({ overseasConsent: checked })}
        >
          {overseas}
        </Checkbox>
        <LegalPopup title={overseasTitle}>
          {overseasNotice.map(({ text, strong }) => {
            const shown = typeof text === 'string' ? text : text[place];
            return (
              <p
                key={shown}
                css={
                  strong &&
                  css`
                    font-weight: var(--font_weight_bold);
                  `
                }
              >
                {shown}
              </p>
            );
          })}
        </LegalPopup>
      </div>
      {/* 저절로 체크하지도, 말없이 버리지도 않는다. 글 자리는 늘 있어야 화면 읽기가 바뀐 것을 읽는다 */}
      <div
        css={
          missing && [
            cardRowCss,
            css`
              border-top: 1px solid var(--color_02);
              border-radius: 0 0 var(--radius_widget) var(--radius_widget);
              background: #fff5eb;
            `,
          ]
        }
      >
        <p
          role="status"
          css={css`
            font-size: 13px;
            line-height: 20px;
            word-break: keep-all;
            color: var(--color_06);
          `}
        >
          {missing && '나이대·성별을 저장하려면 선택 동의 2개에 체크해 주세요.'}
        </p>
        {missing && (
          <button type="button" onClick={clearPicked} css={viewCss}>
            선택 안 함
          </button>
        )}
      </div>
    </>
  );
};

export default OptionalConsents;
