import { css } from '@emotion/react';
import { privacy } from '../../legal/privacy';
import { terms } from '../../legal/terms';
import { cardCss, cardRowCss } from './authStyles';
import Checkbox from './Checkbox';
import LegalPopup from './LegalPopup';
import LegalSections from './LegalSections';

interface AgreementsProps {
  termsAgreed: boolean;
  over14: boolean;
  onChange: (changes: { termsAgreed?: boolean; over14?: boolean }) => void;
}

/** 아직 체크하지 않은 필수 동의를 알리는 말. 다 했으면 빈 글자 */
export const missingAgreement = ({
  termsAgreed,
  over14,
}: Pick<AgreementsProps, 'termsAgreed' | 'over14'>) =>
  !termsAgreed ? '이용약관에 동의해 주세요.' : !over14 ? '만 14세 이상인지 체크해 주세요.' : '';

/** 필수 동의 둘 (BR-AUTH-0013). 전문은 창으로 연다 */
const Agreements = ({ termsAgreed, over14, onChange }: AgreementsProps) => (
  <div>
    <div css={cardCss}>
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
          만 14세 이상 (필수)
        </Checkbox>
      </div>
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
      적은 정보는 로그인, 계정 찾기, 내 식당 글쓰기에 써요.{' '}
      <LegalPopup title={privacy.title} trigger={privacy.title}>
        <LegalSections sections={privacy.versions[0].sections} />
      </LegalPopup>
    </p>
  </div>
);

export default Agreements;
