import { css } from '@emotion/react';
import './App.css';
import { BrowserView, MobileView } from 'react-device-detect';
import MobileApp from './components/mobile/MobileApp';
import MainPage from './pages/Main/MainPage';
import { useRestaurant } from './pages/Restaurant/RestaurantGate';

function App() {
  const { restaurant, canSwitch } = useRestaurant();
  return (
    <div>
      <BrowserView>
        <MainPage restaurant={restaurant} canSwitch={canSwitch} />
      </BrowserView>
      <MobileView>
        <div
          css={css`
            width: 100vw;
            overflow-x: clip;
          `}
        >
          <MobileApp restaurant={restaurant} canSwitch={canSwitch} />
        </div>
      </MobileView>
    </div>
  );
}

export default App;
