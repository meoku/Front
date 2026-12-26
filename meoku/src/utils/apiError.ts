import { isAxiosError } from 'axios';

export const getErrorStatus = (error: unknown) =>
  isAxiosError(error) ? error.response?.status : undefined;

/** 4xx 본문은 화면에 그대로 보여줄 문장 한 줄이다. 그 밖(서버 꺼짐, 5xx)은 fallback 을 쓴다. */
export const getErrorMessage = (error: unknown, fallback: string): string => {
  if (!isAxiosError(error) || !error.response) return fallback;
  const { status, data } = error.response;
  // 401 본문은 로그인 확인 필터가 주는 영어 문장일 수 있다
  if (status === 401) return '로그인이 필요해요. 다시 로그인해 주세요.';
  return status >= 400 && status < 500 && typeof data === 'string' && data.trim() ? data : fallback;
};

/** 어느 칸이 틀렸는지 알려 주는 400 */
export const getFieldError = (error: unknown): { field: string; message: string } | undefined => {
  const data = getErrorStatus(error) === 400 && isAxiosError(error) && error.response?.data;
  return data && typeof data.field === 'string' ? data : undefined;
};
