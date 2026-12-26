import { css } from '@emotion/react';
import { LegalDocument } from '../../legal/types';

/** 약관 본문. 페이지와 창이 같이 쓴다 */
const LegalSections = ({ sections }: Pick<LegalDocument['versions'][number], 'sections'>) => (
  <>
    {sections.map(({ heading, body }) => (
      <section key={heading}>
        <h2
          css={css`
            margin-top: 32px;
            font-size: var(--font_size_16);
            font-weight: var(--font_weight_bold);
            color: var(--color_06);
          `}
        >
          {heading}
        </h2>
        <p
          css={css`
            margin-top: 8px;
            font-size: var(--font_size_14);
            line-height: 1.6;
            white-space: pre-line;
            overflow-wrap: anywhere;
            color: var(--color_06);
          `}
        >
          {body}
        </p>
      </section>
    ))}
  </>
);

export default LegalSections;
