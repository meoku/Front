// 비밀번호 규칙 (BR-AUTH-0007). 서버도 같은 규칙으로 다시 검사한다
const RULES = [/^.{8,64}$/, /[A-Za-z]/, /\d/, /[@$!%*#?&]/];

export const isPassword = (value: string) => RULES.every((rule) => rule.test(value));
/** 칸 아래 한 줄. 좁은 휴대폰에서도 잘리지 않는 길이다 */
export const PASSWORD_RULE_SHORT = '영문·숫자·특수문자(@$!%*#?&) 포함 8~64자';
