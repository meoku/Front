import { css } from '@emotion/react';
import './App.css';
import { BrowserView, MobileView } from 'react-device-detect';
import MobileApp from './components/mobile/MobileApp';
import MainPage from './pages/Main/MainPage';
import { PublicRestaurant } from './api/publicApi';

interface AppProps {
  restaurant: PublicRestaurant;
  /** 공개 식당이 여러 곳이라 이름을 눌러 다른 식당을 찾을 수 있다 */
  canSwitch: boolean;
}

function App({ restaurant, canSwitch }: AppProps) {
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
