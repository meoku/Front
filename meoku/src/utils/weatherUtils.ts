// 날씨 그림과 글 (BR-WEATHER-0001). 비·눈이 오는 상태가 하늘 상태보다 먼저다
import icCloudy from '/weather/cloudy.svg';
import icSun from '/weather/sunny.svg';
import icDark from '/weather/dark.svg';
import icRain from '/weather/rain.svg';
import icSnow from '/weather/snow.svg';
import icSnowRain from '/weather/snowRain.svg';

/** 기상청 강수 형태: 비 1, 비/눈 2, 눈 3, 소나기 4, 빗방울 5, 빗방울눈날림 6, 눈날림 7 */
const RAIN: Record<string, [string, string]> = {
  '1': [icRain, '비'],
  '2': [icSnowRain, '비/눈'],
  '3': [icSnow, '눈'],
  '4': [icRain, '소나기'],
  '5': [icRain, '빗방울'],
  '6': [icSnowRain, '빗방울눈날림'],
  '7': [icSnow, '눈날림'],
};

/** 기상청 하늘 상태: 맑음 1, 구름많음 3, 흐림 4 */
const SKY: Record<string, [string, string]> = {
  '1': [icSun, '맑음'],
  '3': [icCloudy, '구름많음'],
  '4': [icDark, '흐림'],
};

/** 모르면 null: 그림과 글만 뺀다 */
export const weatherLook = (
  skyCondition?: string,
  precipitationType?: string,
): { img: string; label: string } | null => {
  const found =
    (precipitationType && precipitationType !== '0' && RAIN[precipitationType]) ||
    (skyCondition && SKY[skyCondition]);
  return found ? { img: found[0], label: found[1] } : null;
};

/** 자외선 지수 등급 (BR-WEATHER-0001) */
export const uvLabel = (uvIndex: number) => {
  if (uvIndex < 3) return '좋음';
  if (uvIndex < 6) return '보통';
  if (uvIndex < 8) return '나쁨';
  if (uvIndex < 10) return '매우 나쁨';
  return '위험';
};

/** 정수로 반올림. -0 은 0 */
export const roundTemp = (value: number) => {
  const rounded = Math.round(value);
  return rounded === 0 ? 0 : rounded;
};
