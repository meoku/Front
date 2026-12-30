// 회원가입 둘째 화면: 내 식당 (SCR-AUTH-0002, BR-AUTH-0017). 보던 식당이 채워져 있고, 비워도 가입된다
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
import { disabledCss, titleCss } from '../../components/auth/authStyles';
import { RestaurantField } from '../../components/auth/ProfileFields';
import { useSignUp } from './signUpContext';

const RestaurantStep = () => {
  const { values, errors, change, submit, submitting, failed, closeFailed } = useSignUp();
  // 보던 식당을 미리 골라 둔다. 없으면 하나뿐인 공개 식당
  const [last] = useState(() => localStorage.getItem(LAST_RESTAURANT_KEY));
  const { data: seen, isLoading } = useQuery({
    ...(last ? restaurantQuery(last) : onlyRestaurantQuery),
    enabled: !values.restaurantTouched && !submitting,
  });
  useEffect(() => {
    if (!seen || values.restaurantTouched) return;
    const { restaurantName, addressCode } = seen;
    change({ restaurant: { restaurantName, addressCode }, restaurantTouched: true });
  }, [seen]);
  // 채우기 전에 눌러 보던 식당 없이 가입되지 않게 한다. 못 불러오면 비운 채로 둔다
  const filling = isLoading && !values.restaurantTouched;

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!filling) submit();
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
        onChange={(restaurant) => change({ restaurant, restaurantTouched: true })}
        error={errors.restaurant}
        hint="안 골라도 가입돼요. 나중에 내 정보에서 고를 수 있어요."
      />
      <button
        type="submit"
        disabled={filling}
        aria-disabled={submitting}
        css={[
          bigButtonCss,
          disabledCss,
          css`
            margin-top: 24px;
          `,
        ]}
      >
        {submitting ? '가입하는 중...' : filling ? '불러오는 중...' : '가입하기'}
      </button>
      {failed && <Toast onClose={closeFailed}>{failed}</Toast>}
    </form>
  );
};

export default RestaurantStep;
