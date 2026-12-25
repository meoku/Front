import { useQuery } from '@tanstack/react-query';
import { fetchMenuTags } from '../api/menuApi';
import { BoardDay } from '../components/menu/WeekMenuBoard';
import { tagData } from '../type/type';
import { toMealSections } from '../utils/menuSections';

/** 그 주에 NEW 가 붙은 메뉴 번호. 메인 코너마다 앞 2줄만 확인한다. PC·모바일 공용 */
export const useNewTagIds = (boardDays: BoardDay[]): number[] => {
  const tagTargetIds = boardDays.flatMap((day) =>
    toMealSections(day.menuDetailsList ?? [])
      .flatMap(({ main }) => main)
      .flatMap((detail) =>
        (detail.subBridgeList ?? [])
          // 빈 줄을 뺀 차례로 앞 2줄 (audit 72, 서버와 같은 기준)
          .filter((item) => item.menuItemName?.trim())
          .slice(0, 2)
          .flatMap((item) => (item.menuItemId != null ? [Number(item.menuItemId)] : [])),
      ),
  );
  const { data } = useQuery({
    queryKey: ['menuTags', tagTargetIds],
    queryFn: () => fetchMenuTags(tagTargetIds),
    enabled: tagTargetIds.length > 0,
    staleTime: 5 * 60 * 1000,
  });
  return (data ?? []).flatMap((tag: tagData) => (tag.menuItemId != null ? [tag.menuItemId] : []));
};
