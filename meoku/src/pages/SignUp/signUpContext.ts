import { useOutletContext } from 'react-router-dom';
import { Profile } from '../../api/authApi';
import { SocialSignup } from '../../utils/social';

/** 단계마다 적던 값. 새로고침하면 사라진다 (BR-AUTH-0012) */
export interface SignUpValues extends Profile {
  /** 가입 방법에서 골라 들어왔다. 단계를 주소로 바로 열면 false */
  started: boolean;
  termsAgreed: boolean;
  over14: boolean;
  id: string;
  password: string;
  passwordConfirm: string;
  email: string;
  /** 인증번호를 보낸 이메일. 단계를 오가도 받은 번호를 쓸 수 있다 */
  codeSentTo: string;
  /** 인증번호를 확인하고 받은 것. 이메일을 고치면 지운다 */
  emailToken: string;
}

export const EMPTY: SignUpValues = {
  started: false,
  termsAgreed: false,
  over14: false,
  id: '',
  password: '',
  passwordConfirm: '',
  email: '',
  codeSentTo: '',
  emailToken: '',
  nickname: '',
  restaurant: null,
  ageRange: null,
  sex: null,
  optionalConsent: false,
  overseasConsent: false,
};

/** 가입할 때 서버가 알려 준 칸별 이유 */
export type SignUpErrors = Partial<Record<'id' | 'email' | 'nickname' | 'restaurant', string>>;

export interface SignUpContext {
  /** 네이버·카카오에서 확인하고 온 사람. 계정 만들기 단계가 없다 */
  social: SocialSignup | null;
  /** 가입 방법에서 [아이디로 가입]을 골랐다 */
  chooseId: () => void;
  /** 가입 방법 화면에 보일 안내 */
  notice: string;
  values: SignUpValues;
  errors: SignUpErrors;
  change: (changes: Partial<SignUpValues>) => void;
  submit: () => void;
  submitting: boolean;
  failed: boolean;
  closeFailed: () => void;
  finish: () => void;
}

export const useSignUp = () => useOutletContext<SignUpContext>();
