export const EMAIL_MAX = 100;

/** 이메일 모양인지. 실제로 있는지는 메일을 보내 확인한다 */
export const isEmail = (email: string) =>
  email.trim().length <= EMAIL_MAX && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
