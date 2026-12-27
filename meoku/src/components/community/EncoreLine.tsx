// 앵콜 요청의 이름 아래 한 줄: 마지막에 나온 날과 코너 (BR-COMMUNITY-0025)
import { css } from '@emotion/react';
import { isMobile } from 'react-device-detect';
import { LastServed } from '../../api/communityApi';
import { servedText } from '../../utils/postText';

const lineCss = css`
  display: flex;
  flex-wrap: wrap;
  gap: 0 8px;
  margin-top: 2px;
  font-size: ${isMobile ? 'var(--font_size_12)' : 'var(--font_size_14)'};
  line-height: ${isMobile ? 1.7 : 1.6};
  color: var(--color_05);
  b {
    font-weight: var(--font_weight_bold);
    color: var(--color_06);
  }
`;

interface EncoreLineProps {
  /** 나온 식단이 모두 지워졌으면 null */
  served: LastServed | null;
  /** 앵콜 제안에 붙일 때. 메뉴만 보일 때는 뺀다 */
  label?: boolean;
}

const EncoreLine = ({ served, label = false }: EncoreLineProps) => (
  <p css={lineCss}>
    {label && <b>앵콜 요청</b>}
    {served && <span>{servedText(served)}에 나옴</span>}
  </p>
);

export default EncoreLine;
