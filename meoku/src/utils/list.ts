// 목록을 20개씩 보이는 계산
export const PAGE_SIZE = 20;

/** 여러 쪽을 잇는다. 인기순은 넘기는 사이 좋아요가 줄면 같은 글이 또 오므로 앞의 것만 남긴다 */
export const joinPosts = <T extends { postId: number }>(pages: { items: T[] }[]) => {
  const seen = new Map<number, T>();
  pages.forEach(({ items }) =>
    items.forEach((post) => seen.has(post.postId) || seen.set(post.postId, post)),
  );
  return [...seen.values()];
};

/** 보일 개수. 꼭 보여야 하는 것(0부터 센 자리, 없으면 -1)이 밖이면 거기까지 */
export const shownCount = (count: number, at: number) => Math.max(count, at + 1);
