// 이용약관 (SCR-AUTH-0011), 개인정보 처리방침 (SCR-AUTH-0012)
import { css } from '@emotion/react';
import { useState } from 'react';
import AuthLayout from '../../components/auth/AuthLayout';
import { titleCss, viewCss } from '../../components/auth/authStyles';
import { LegalDocument } from '../../legal/types';

const LegalPage = ({ document: { title, versions } }: { document: LegalDocument }) => {
  const [index, setIndex] = useState(0);
  const { effectiveDate, sections } = versions[index];

  return (
    <AuthLayout wide>
      <h1
        css={[
          titleCss,
          css`
            text-align: left;
          `,
        ]}
      >
        {title}
      </h1>
      <div
        css={css`
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          min-height: 32px;
          margin-top: 16px;
          padding-bottom: 16px;
          border-bottom: var(--border_default);
          font-size: var(--font_size_14);
          color: var(--color_05);
        `}
      >
        <span>시행일 {effectiveDate}</span>
        {versions.length > 1 && (
          <select
            aria-label="이전 글 보기"
            value={index}
            onChange={(e) => setIndex(Number(e.target.value))}
            css={viewCss}
          >
            {versions.map((version, i) => (
              <option key={version.effectiveDate} value={i}>
                {i === 0 ? '지금 글' : version.effectiveDate}
              </option>
            ))}
          </select>
        )}
      </div>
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
    </AuthLayout>
  );
};

export default LegalPage;
