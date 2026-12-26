import { css } from '@emotion/react';
import { useQuery } from '@tanstack/react-query';
import { fetchSocialProviders } from '../../api/authApi';
import { SOCIAL_LABELS, startSocial } from '../../utils/social';
import { dividerCss } from './authStyles';

const ICONS = { naver: '/snsLogo/IcNaver.svg', kakao: '/snsLogo/IcKakao.svg' };

interface SnsButtonsProps {
  /** 로그인: 폼 아래. 가입: 폼 위에 두고 아래 칸들과 선으로 나눈다 */
  verb: '로그인' | '가입';
  keep: boolean;
}

/** 키가 준비된 것만 보인다. 하나도 없거나 확인하지 못하면 자리도 없다 */
const SnsButtons = ({ verb, keep }: SnsButtonsProps) => {
  const { data, isPending } = useQuery({
    queryKey: ['socialProviders'],
    queryFn: fetchSocialProviders,
    staleTime: Infinity,
  });
  const onTop = verb === '가입';
  // 확인하는 동안 자리를 비워 두어 아래 칸이 밀리지 않게 한다
  if (isPending) return <div css={{ height: onTop ? 149 : 0 }} />;
  // 서버가 먼저 새 회사를 켜도 이 화면이 모르는 것은 보이지 않는다
  const providers = Array.isArray(data) ? data.filter(({ provider }) => provider in ICONS) : [];
  if (providers.length === 0) return null;

  return (
    <section
      aria-label={`SNS 계정으로 ${verb}`}
      css={css`
        margin-top: ${onTop ? 0 : 56}px;
      `}
    >
      <p
        css={
          onTop
            ? css`
                font-size: var(--font_size_14);
                line-height: 20px;
                text-align: center;
                color: var(--color_04);
              `
            : dividerCss
        }
      >
        SNS 계정으로 {verb}
      </p>
      <div
        css={css`
          display: flex;
          justify-content: center;
          gap: 24px;
          margin-top: ${onTop ? 12 : 16}px;
        `}
      >
        {providers.map((provider) => (
          <button
            key={provider.provider}
            type="button"
            onClick={() => startSocial(provider, keep)}
            css={css`
              width: 56px;
              height: 72px;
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
      {onTop && (
        <p
          css={[
            dividerCss,
            css`
              margin: 12px 0;
            `,
          ]}
        >
          아이디로 가입
        </p>
      )}
    </section>
  );
};

export default SnsButtons;
