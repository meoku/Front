import { css } from '@emotion/react';
import './App.css';
import { BrowserView, MobileView } from 'react-device-detect';
import MobileApp from './components/mobile/MobileApp';
import MainPage from './pages/Main/MainPage';
import { PublicRestaurant } from './api/publicApi';

interface AppProps {
  restaurant: PublicRestaurant;
  showRestaurantName: boolean;
}

function App({ restaurant, showRestaurantName }: AppProps) {
  return (
    <div>
      <BrowserView>
        <MainPage restaurant={restaurant} showRestaurantName={showRestaurantName} />
      </BrowserView>
      <MobileView>
        <div
          css={css`
            width: 100vw;
            overflow-x: clip;
          `}
        >
          <MobileApp restaurant={restaurant} showRestaurantName={showRestaurantName} />
        </div>
      </MobileView>
    </div>
  );
}

export default App;
