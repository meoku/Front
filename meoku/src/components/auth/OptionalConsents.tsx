// 나이대·성별의 선택 동의 두 줄. 법에 따라 따로 받는다 (BR-AUTH-0016). cardCss 안에 넣는다
import { css } from '@emotion/react';
import { useId } from 'react';
import { Profile } from '../../api/authApi';
import { overseasNotice } from '../../legal/privacy';
import { cardRowCss, MOBILE } from './authStyles';
import Checkbox from './Checkbox';
import LegalPopup from './LegalPopup';

type Consents = Pick<Profile, 'optionalConsent' | 'overseasConsent'>;

interface OptionalConsentsProps extends Consents {
  onChange: (changes: Partial<Consents>) => void;
  /** 이미 가입한 사람에게 보인다 (내 정보) */
  member?: boolean;
}

const OptionalConsents = ({
  optionalConsent,
  overseasConsent,
  onChange,
  member = false,
}: OptionalConsentsProps) => {
  const id = useId();
  return (
    <>
      <div css={cardRowCss}>
        <div>
          <Checkbox
            checked={optionalConsent}
            describedBy={id}
            onChange={(checked) => onChange({ optionalConsent: checked })}
          >
            나이대·성별 수집·이용 동의 (선택)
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
            메뉴 선호도 조사와 메뉴 반영에 써요. <strong>탈퇴하거나 동의를 풀 때까지</strong>{' '}
            보관해요. 동의하지 않아도 {member ? '먹구를 쓸' : '가입할'} 수 있어요.
          </p>
        </div>
      </div>
      <div css={cardRowCss}>
        <Checkbox
          checked={overseasConsent}
          onChange={(checked) => onChange({ overseasConsent: checked })}
        >
          나이대·성별 국외 이전 동의 (선택)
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
    </>
  );
};

export default OptionalConsents;
