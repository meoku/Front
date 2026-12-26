import { css } from '@emotion/react';
import { consentText } from '../../legal/consents';
import { privacy } from '../../legal/privacy';
import { terms } from '../../legal/terms';
import { cardCss, cardRowCss } from './authStyles';
import Checkbox from './Checkbox';
import LegalPopup from './LegalPopup';
import LegalSections from './LegalSections';
import OptionalConsents from './OptionalConsents';

// 동의 내역에 남는 버전의 약관을 보인다
const shownTerms = terms.versions.find(({ version }) => version === consentText.termsVersion)!;

interface Agreed {
  termsAgreed: boolean;
  over14: boolean;
  optionalConsent: boolean;
  overseasConsent: boolean;
}

interface AgreementsProps extends Agreed {
  onChange: (changes: Partial<Agreed>) => void;
  /** 나이대나 성별을 골랐는데 선택 동의가 모자란다 */
  consentMissing: boolean;
  onClearPicked: () => void;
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
  consentMissing,
  onClearPicked,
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
            <strong>{consentText.all}</strong> {consentText.allNote}
          </span>
        </Checkbox>
      </div>
      <div css={cardRowCss}>
        <Checkbox checked={termsAgreed} onChange={(value) => onChange({ termsAgreed: value })}>
          {consentText.terms}
        </Checkbox>
        <LegalPopup title={terms.title} onAgree={() => onChange({ termsAgreed: true })}>
          <LegalSections sections={shownTerms.sections} />
        </LegalPopup>
      </div>
      <div css={cardRowCss}>
        <Checkbox checked={over14} onChange={(value) => onChange({ over14: value })}>
          {consentText.over14}
        </Checkbox>
      </div>
      <OptionalConsents
        optionalConsent={optionalConsent}
        overseasConsent={overseasConsent}
        onChange={onChange}
        missing={consentMissing}
        onClearPicked={onClearPicked}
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
