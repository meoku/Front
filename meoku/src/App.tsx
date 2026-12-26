import { css } from '@emotion/react';
import './App.css';
import { BrowserView, MobileView } from 'react-device-detect';
import LoginPrompt from './components/community/LoginPrompt';
import MobileApp from './components/mobile/MobileApp';
import { useMenuLikes } from './hooks/useMenuLikes';
import { useWeekBoard } from './hooks/useWeekBoard';
import MainPage from './pages/Main/MainPage';
import { useRestaurant } from './pages/Restaurant/RestaurantGate';

function App() {
  const { restaurant, canSwitch } = useRestaurant();
  const { likes, loginNeeded, closeLogin } = useMenuLikes(useWeekBoard(restaurant).boardDays);
  return (
    <div>
      <BrowserView>
        <MainPage restaurant={restaurant} canSwitch={canSwitch} likes={likes} />
      </BrowserView>
      <MobileView>
        <div
          css={css`
            width: 100vw;
            overflow-x: clip;
          `}
        >
          <MobileApp restaurant={restaurant} canSwitch={canSwitch} likes={likes} />
        </div>
      </MobileView>
      {loginNeeded && <LoginPrompt onClose={closeLogin} />}
    </div>
  );
}

export default App;
