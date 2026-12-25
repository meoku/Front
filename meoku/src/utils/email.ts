/** 이메일 모양인지. 실제로 있는지는 메일을 보내 확인한다 */
export const isEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
