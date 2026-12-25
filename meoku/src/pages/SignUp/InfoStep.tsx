// 프로필 (SCR-AUTH-0002, BR-AUTH-0014~0017). 닉네임과 식당은 채워져 있어 그대로 [가입하기]를 눌러도 된다
import { css } from '@emotion/react';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { fetchNewNickname } from '../../api/authApi';
import {
  LAST_RESTAURANT_KEY,
  onlyRestaurantQuery,
  restaurantQuery,
} from '../../api/restaurantQueries';
import Toast from '../../components/admin/Toast';
import { bigButtonCss } from '../../components/admin/adminStyles';
import Agreements, { missingAgreement } from '../../components/auth/Agreements';
import { disabledCss, missingCss, titleCss } from '../../components/auth/authStyles';
import ProfileFields, {
  needsConsent,
  useNicknameStatus,
} from '../../components/auth/ProfileFields';
import { useSignUp } from './signUpContext';

const InfoStep = () => {
  const { values, errors, change, social, submit, submitting, failed, closeFailed } = useSignUp();
  const { status, recheck } = useNicknameStatus(values.nickname);
  const [consentMissing, setConsentMissing] = useState(false);
  // [가입하기]가 꺼져 있는 이유. 위에서부터 하나만 버튼 아래에 알린다
  const missing =
    status !== 'available' || errors.nickname
      ? '닉네임을 확인해 주세요.'
      : !values.restaurant
        ? '내 식당을 골라 주세요.'
        : missingAgreement(values);
  const ready = !missing;

  // 보던 식당을 미리 골라 둔다. 없으면 하나뿐인 공개 식당
  const [last] = useState(() => localStorage.getItem(LAST_RESTAURANT_KEY));
  const { data: seen } = useQuery({
    ...(last ? restaurantQuery(last) : onlyRestaurantQuery),
    enabled: values.restaurant === null && !submitting,
  });
  useEffect(() => {
    if (!seen || values.restaurant) return;
    const { restaurantName, addressCode } = seen;
    change({ restaurant: { restaurantName, addressCode } });
  }, [seen]);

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

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!ready) return;
        if (needsConsent(values)) setConsentMissing(true);
        else submit();
      }}
    >
      <h1
        css={[
          titleCss,
          css`
            margin-bottom: 20px;
          `,
        ]}
      >
        {social ? '회원가입' : '프로필'}
      </h1>
      <ProfileFields
        value={values}
        onChange={change}
        nicknameStatus={status}
        onRecheckNickname={recheck}
        errors={errors}
        consentMissing={consentMissing}
      />
      {social && (
        <div
          css={css`
            margin-top: 24px;
          `}
        >
          <Agreements termsAgreed={values.termsAgreed} over14={values.over14} onChange={change} />
        </div>
      )}
      <button
        type="submit"
        disabled={!ready && !submitting}
        aria-disabled={submitting}
        css={[
          bigButtonCss,
          disabledCss,
          css`
            margin-top: 24px;
          `,
        ]}
      >
        {submitting ? '가입하는 중...' : '가입하기'}
      </button>
      <p css={missingCss}>{!submitting && missing}</p>
      {failed && <Toast onClose={closeFailed}>가입하지 못했어요. 다시 시도해 주세요.</Toast>}
    </form>
  );
};

export default InfoStep;
