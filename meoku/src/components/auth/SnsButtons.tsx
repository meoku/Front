import { css } from '@emotion/react';
import { useQuery } from '@tanstack/react-query';
import { fetchSocialProviders } from '../../api/authApi';
import { SOCIAL_LABELS, startSocial } from '../../utils/social';
import { MOBILE } from './authStyles';

const ICONS = { naver: '/snsLogo/IcNaver.svg', kakao: '/snsLogo/IcKakao.svg' };

interface SnsButtonsProps {
  /** "SNS 계정으로 로그인" / "SNS 계정으로 가입" */
  verb: '로그인' | '가입';
  keep: boolean;
}

/** 키가 준비된 것만 보인다. 하나도 없거나 확인하지 못하면 자리도 없다 */
const SnsButtons = ({ verb, keep }: SnsButtonsProps) => {
  const { data } = useQuery({
    queryKey: ['socialProviders'],
    queryFn: fetchSocialProviders,
    staleTime: Infinity,
  });
  // 서버가 먼저 새 회사를 켜도 이 화면이 모르는 것은 보이지 않는다
  const providers = Array.isArray(data) ? data.filter(({ provider }) => provider in ICONS) : [];
  if (providers.length === 0) return null;

  return (
    <section
      aria-label={`SNS 계정으로 ${verb}`}
      css={css`
        margin-top: 40px;
        ${MOBILE} {
          margin-top: 32px;
        }
      `}
    >
      <p
        css={css`
          display: flex;
          align-items: center;
          gap: 16px;
          font-size: var(--font_size_14);
          white-space: nowrap;
          color: var(--color_05);
          &::before,
          &::after {
            content: '';
            flex: 1;
            height: 1px;
            background: var(--color_03);
          }
        `}
      >
        SNS 계정으로 {verb}
      </p>
      <div
        css={css`
          display: flex;
          justify-content: center;
          gap: 24px;
          margin-top: 16px;
        `}
      >
        {providers.map((provider) => (
          <button
            key={provider.provider}
            type="button"
            onClick={() => startSocial(provider, keep)}
            css={css`
              width: 56px;
              min-height: 72px;
              padding: 0;
              border: 0;
              background: none;
              font-family: inherit;
              font-size: var(--font_size_12);
              color: var(--color_05);
              cursor: pointer;
              img {
                display: block;
                width: 48px;
                height: 48px;
                margin: 0 auto 4px;
                border-radius: 50%;
              }
            `}
          >
            <img src={ICONS[provider.provider]} alt="" />
            {SOCIAL_LABELS[provider.provider]}
          </button>
        ))}
      </div>
    </section>
  );
};

export default SnsButtons;
