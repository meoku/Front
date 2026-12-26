import { useOutletContext } from 'react-router-dom';
import { Profile } from '../../api/authApi';
import { SocialSignup } from '../../utils/social';

/** 두 화면에 나눠 적는 값. 새로고침하면 사라진다 (BR-AUTH-0012) */
export interface SignUpValues extends Profile {
  id: string;
  password: string;
  passwordConfirm: string;
  email: string;
  /** 인증번호를 보낸 이메일. 화면을 오가도 받은 번호를 쓸 수 있다 */
  codeSentTo: string;
  /** 적은 인증번호. 확인된 뒤에도 그대로 보인다 */
  code: string;
  /** 인증번호를 확인하고 받은 것. `codeSentTo` 가 지금 이메일과 같을 때만 쓴다 */
  emailToken: string;
  termsAgreed: boolean;
  over14: boolean;
  /** 보던 식당을 한 번 채웠거나 직접 골랐다. 비운 것을 다시 채우지 않는다 */
  restaurantTouched: boolean;
}

export const EMPTY: SignUpValues = {
  id: '',
  password: '',
  passwordConfirm: '',
  email: '',
  codeSentTo: '',
  code: '',
  emailToken: '',
  termsAgreed: false,
  over14: false,
  nickname: '',
  restaurant: null,
  restaurantTouched: false,
  ageRange: null,
  sex: null,
  optionalConsent: false,
  overseasConsent: false,
};

/** 가입할 때 서버가 알려 준 칸별 이유 */
export type SignUpErrors = Partial<Record<'id' | 'email' | 'nickname' | 'restaurant', string>>;

export interface SignUpContext {
  values: SignUpValues;
  errors: SignUpErrors;
  change: (changes: Partial<SignUpValues>) => void;
  /** 네이버·카카오에서 확인하고 온 사람 */
  social: SocialSignup | null;
  /** 첫 화면을 다 적었다 */
  toRestaurant: () => void;
  /** 소셜 확인이 만료됐을 때의 안내 */
  notice: string;
  submit: () => void;
  submitting: boolean;
  failed: string;
  closeFailed: () => void;
}

export const useSignUp = () => useOutletContext<SignUpContext>();
