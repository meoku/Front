// 회원가입 둘째 화면: 내 식당 (SCR-AUTH-0002, BR-AUTH-0017). 보던 식당이 채워져 있어 그대로 [가입하기]를 눌러도 된다
import { css } from '@emotion/react';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import {
  LAST_RESTAURANT_KEY,
  onlyRestaurantQuery,
  restaurantQuery,
} from '../../api/restaurantQueries';
import Toast from '../../components/admin/Toast';
import { bigButtonCss } from '../../components/admin/adminStyles';
import { disabledCss, missingCss, titleCss } from '../../components/auth/authStyles';
import { RestaurantField } from '../../components/auth/ProfileFields';
import { useSignUp } from './signUpContext';

const RestaurantStep = () => {
  const { values, errors, change, submit, submitting, failed, closeFailed } = useSignUp();
  const ready = values.restaurant !== null;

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

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) submit();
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
        회원가입
      </h1>
      <RestaurantField
        value={values.restaurant}
        onChange={(restaurant) => change({ restaurant })}
        error={errors.restaurant}
      />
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
      <p css={missingCss}>{!ready && !submitting && '내 식당을 골라 주세요.'}</p>
      {failed && <Toast onClose={closeFailed}>{failed}</Toast>}
    </form>
  );
};

export default RestaurantStep;
