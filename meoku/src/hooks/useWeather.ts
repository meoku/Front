// 식당 위치의 오늘 날씨. 못 불러오면 빈 자리 (BR-WEATHER-0001)
import { useQuery } from '@tanstack/react-query';
import { fetchPublicWeather } from '../api/publicApi';

export const weatherQueryKey = (addressCode: string) => ['publicWeather', addressCode];

export const useWeather = (addressCode: string) =>
  useQuery({
    queryKey: weatherQueryKey(addressCode),
    queryFn: () => fetchPublicWeather(addressCode),
    enabled: addressCode !== '',
    // 화면을 오래 켜 두는 사람을 위해 10분마다, 창으로 돌아왔을 때 다시 받는다
    refetchInterval: 10 * 60 * 1000,
    refetchOnWindowFocus: true,
    staleTime: 60 * 1000,
  }).data;

/** 기온이 있어야 보인다. 0도와 영하도 값이다 */
export const hasTemperature = (weather?: { temperature?: number }) =>
  typeof weather?.temperature === 'number';
