/** 넘은 글을 자르지 않고 칸 아래에 알릴 말. 넘지 않았으면 undefined (R-0161 과 같은 방식) */
export const overLimit = (value: string, max: number) =>
  value.length > max ? `${max}자까지 적을 수 있어요. 지금 ${value.length}자예요.` : undefined;
