// 첫 화면의 아래쪽: 닉네임, 나이대·성별, 약관 묶음. 아이디 가입과 소셜 가입이 같이 쓴다 (BR-AUTH-0013~0016)
import { css } from '@emotion/react';
import { useEffect, useRef } from 'react';
import { fetchNewNickname } from '../../api/authApi';
import Agreements, { missingAgreement } from '../../components/auth/Agreements';
import {
  AgeSexFields,
  needsConsent,
  NicknameField,
  useNicknameStatus,
} from '../../components/auth/ProfileFields';
import { useSignUp } from './signUpContext';

/** missing: [다음]이 꺼져 있는 이유. 다 됐으면 빈 글자 */
export const useProfilePart = () => {
  const { values, errors, change } = useSignUp();
  const { status, recheck } = useNicknameStatus(values.nickname);

  const latestNickname = useRef(values.nickname);
  latestNickname.current = values.nickname;
  const asked = useRef(false);
  useEffect(() => {
    if (values.nickname || asked.current) return;
    asked.current = true;
    // 뽑지 못하면 빈칸으로 두고 직접 적거나 다시 뽑게 한다
    fetchNewNickname().then(
      (nickname) => {
        // 그사이 직접 적었으면 그대로 둔다
        if (latestNickname.current === '') change({ nickname });
      },
      () => {},
    );
  }, []);

  const missing =
    status !== 'available' || errors.nickname
      ? '닉네임을 확인해 주세요.'
      : missingAgreement(values) ||
        (needsConsent(values) ? '나이대·성별의 선택 동의를 확인해 주세요.' : '');
  return { status, recheck, missing };
};

type ProfilePartProps = Pick<ReturnType<typeof useProfilePart>, 'status' | 'recheck'>;

const ProfilePart = ({ status, recheck }: ProfilePartProps) => {
  const { values, errors, change } = useSignUp();
  return (
    <>
      <div
        css={css`
          display: flex;
          flex-direction: column;
          gap: 12px;
        `}
      >
        <NicknameField
          value={values.nickname}
          onChange={(nickname) => change({ nickname })}
          status={status}
          onRecheck={recheck}
          error={errors.nickname}
        />
        <AgeSexFields value={values} onChange={change} />
      </div>
      <div
        css={css`
          margin-top: 24px;
        `}
      >
        <Agreements
          {...values}
          onChange={change}
          consentMissing={needsConsent(values)}
          onClearPicked={() => change({ ageRange: null, sex: null })}
        />
      </div>
    </>
  );
};

export default ProfilePart;
