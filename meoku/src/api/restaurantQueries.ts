import { getErrorStatus } from '../utils/apiError';
import { fetchOnlyRestaurant, fetchPublicRestaurant } from './publicApi';

/** 마지막으로 본 식당의 주소 코드만 기억한다 */
export const LAST_RESTAURANT_KEY = 'lastRestaurant';

export const isNotFound = (error: unknown) => getErrorStatus(error) === 404;
// 404(비공개·없는 식당)는 다시 물어도 같으므로 바로 안내한다
const retry = (count: number, error: unknown) => !isNotFound(error) && count < 1;

export const restaurantQuery = (addressCode: string) => ({
  queryKey: ['publicRestaurant', addressCode],
  queryFn: () => fetchPublicRestaurant(addressCode),
  retry,
  staleTime: 5 * 60 * 1000,
});

/** 공개 식당이 1곳일 때만 그 식당, 아니면 404 */
export const onlyRestaurantQuery = {
  queryKey: ['publicRestaurant', 'only'],
  queryFn: fetchOnlyRestaurant,
  retry,
  staleTime: 5 * 60 * 1000,
};
