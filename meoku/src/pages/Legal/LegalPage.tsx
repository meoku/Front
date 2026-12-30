// 이용약관 (SCR-AUTH-0011), 개인정보 처리방침 (SCR-AUTH-0012)
import { css } from '@emotion/react';
import { useState } from 'react';
import AuthLayout from '../../components/auth/AuthLayout';
import { MOBILE, titleCss, viewCss } from '../../components/auth/authStyles';
import LegalSections from '../../components/auth/LegalSections';
import SelectBox from '../../components/common/SelectBox';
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
          <SelectBox
            label="이전 글 보기"
            options={versions.map((version, i) => ({
              value: i,
              label: i === 0 ? '지금 글' : version.effectiveDate,
            }))}
            value={index}
            onChange={setIndex}
            buttonCss={css`
              ${viewCss};
              gap: 8px;
              font-size: var(--font_size_16);
              ${MOBILE} {
                height: 44px;
              }
            `}
            listCss={css`
              left: auto;
              right: 0;
            `}
          />
        )}
      </div>
      <LegalSections sections={sections} />
    </AuthLayout>
  );
};

export default LegalPage;
