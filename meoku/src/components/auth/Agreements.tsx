import { css } from '@emotion/react';
import { privacy } from '../../legal/privacy';
import { terms } from '../../legal/terms';
import { cardCss, cardRowCss } from './authStyles';
import Checkbox from './Checkbox';
import LegalPopup from './LegalPopup';
import LegalSections from './LegalSections';
import OptionalConsents from './OptionalConsents';

interface Agreed {
  termsAgreed: boolean;
  over14: boolean;
  optionalConsent: boolean;
  overseasConsent: boolean;
}

interface AgreementsProps extends Agreed {
  onChange: (changes: Partial<Agreed>) => void;
}

/** 아직 체크하지 않은 필수 동의를 알리는 말. 다 했으면 빈 글자 */
export const missingAgreement = ({
  termsAgreed,
  over14,
}: Pick<Agreed, 'termsAgreed' | 'over14'>) =>
  !termsAgreed ? '이용약관에 동의해 주세요.' : !over14 ? '만 14세 이상인지 체크해 주세요.' : '';

/** 가입의 동의 한 묶음 (BR-AUTH-0013, BR-AUTH-0016). 전문은 창으로 연다 */
const Agreements = ({
  termsAgreed,
  over14,
  optionalConsent,
  overseasConsent,
  onChange,
}: AgreementsProps) => (
  <div>
    <div css={cardCss} role="group" aria-label="약관 동의">
      <div css={cardRowCss}>
        <Checkbox
          checked={termsAgreed && over14 && optionalConsent && overseasConsent}
          onChange={(all) =>
            onChange({
              termsAgreed: all,
              over14: all,
              optionalConsent: all,
              overseasConsent: all,
            })
          }
        >
          <span
            css={css`
              color: var(--color_06);
              strong {
                font-weight: var(--font_weight_bold);
              }
            `}
          >
            <strong>전체 동의</strong> (선택 동의 포함)
          </span>
        </Checkbox>
      </div>
      <div css={cardRowCss}>
        <Checkbox checked={termsAgreed} onChange={(value) => onChange({ termsAgreed: value })}>
          이용약관 동의 (필수)
        </Checkbox>
        <LegalPopup title={terms.title} onAgree={() => onChange({ termsAgreed: true })}>
          <LegalSections sections={terms.versions[0].sections} />
        </LegalPopup>
      </div>
      <div css={cardRowCss}>
        <Checkbox checked={over14} onChange={(value) => onChange({ over14: value })}>
          만 14세 이상입니다. (필수)
        </Checkbox>
      </div>
      <OptionalConsents
        optionalConsent={optionalConsent}
        overseasConsent={overseasConsent}
        onChange={onChange}
      />
    </div>
    <p
      css={css`
        margin-top: 8px;
        font-size: var(--font_size_12);
        line-height: 1.5;
        text-align: center;
        color: var(--color_05);
      `}
    >
      <LegalPopup title={privacy.title} trigger={privacy.title}>
        <LegalSections sections={privacy.versions[0].sections} />
      </LegalPopup>
    </p>
  </div>
);

export default Agreements;
