import { css } from '@emotion/react';
import './App.css';
import { BrowserView, MobileView } from 'react-device-detect';
import LoginPrompt from './components/community/LoginPrompt';
import CornerDetail from './components/menu/CornerDetail';
import MobileApp from './components/mobile/MobileApp';
import { useMemberAction } from './hooks/useCommunity';
import { useCornerDetail } from './hooks/useCornerDetail';
import { useCornerLikes } from './hooks/useCornerLikes';
import { useNewTagIds } from './hooks/useNewTagIds';
import { useWeekBoard } from './hooks/useWeekBoard';
import MainPage from './pages/Main/MainPage';
import { useRestaurant } from './pages/Restaurant/RestaurantGate';

function App() {
  const { restaurant, canSwitch } = useRestaurant();
  const board = useWeekBoard(restaurant);
  const member = useMemberAction();
  const likeOf = useCornerLikes(member, board.date);
  const { shown, open, close, returnTo } = useCornerDetail(board);
  const newTagIds = useNewTagIds(board.boardDays);
  const corners = { open, like: likeOf };
  return (
    <div>
      <BrowserView>
        <MainPage restaurant={restaurant} canSwitch={canSwitch} corners={corners} />
      </BrowserView>
      <MobileView>
        <div
          css={css`
            width: 100vw;
            overflow-x: clip;
          `}
        >
          <MobileApp restaurant={restaurant} canSwitch={canSwitch} corners={corners} />
        </div>
      </MobileView>
      {shown && (
        <CornerDetail
          {...shown}
          cornerLike={likeOf(shown.corner)}
          newTagIds={newTagIds}
          member={member}
          onClose={close}
        />
      )}
      {member.loginNeeded && <LoginPrompt onClose={member.closeLogin} returnTo={returnTo} />}
    </div>
  );
}

export default App;
