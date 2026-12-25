// 식단표 위 왼쪽 날씨 (BR-WEATHER-0001, 2-1·M2-1). PC 는 그림·기온·최저최고·위치·체감온도·자외선·하늘 상태, 모바일은 그림과 기온
import { css } from '@emotion/react';
import { PublicWeather } from '../../api/publicApi';
import { roundTemp, uvLabel, weatherLook } from '../../utils/weatherUtils';

export const weatherBoxCss = css`
  box-sizing: border-box;
  display: flex;
  flex: none;
  width: 428px;
  height: 96px;
  border: var(--border_default);
  border-radius: var(--radius_widget);
  background: var(--background_color_02);
  box-shadow: var(--shadow_card);
  color: var(--color_06);
  text-align: left;
`;

const degree = (value: number) => `${roundTemp(value)}˚`;

/** 기온이 있을 때 쓴다. 관리 화면에서 아직 값이 없으면 동 이름만 */
export const WeatherInner = ({ weather }: { weather: PublicWeather }) => {
  const look = weatherLook(weather.skyCondition, weather.precipitationType);
  const { temperature, minTemperature, maxTemperature, locationName } = weather;
  const { feelsLikeTemperature, uvIndex } = weather;
  const range = [
    typeof minTemperature === 'number' && `최저 ${degree(minTemperature)}`,
    typeof maxTemperature === 'number' && `최고 ${degree(maxTemperature)}`,
  ].filter(Boolean);
  return (
    <>
      {look && typeof temperature === 'number' && (
        <img
          src={look.img}
          alt=""
          css={css`
            width: 64px;
            height: 64px;
            margin: 16px 0 0 24px;
          `}
        />
      )}
      {typeof temperature === 'number' && (
        <div
          css={css`
            display: flex;
            flex-direction: column;
            justify-content: center;
            margin: 16px 0 2px 20px;
          `}
        >
          <p
            css={css`
              box-sizing: content-box;
              display: flex;
              align-items: center;
              justify-content: center;
              width: 86px;
              height: 46px;
              padding: 0 8px;
              font-size: var(--font_size_42);
            `}
          >
            {degree(temperature)}
          </p>
          <p
            css={css`
              display: flex;
              justify-content: center;
              height: 16px;
              margin-top: 2px;
              padding: 2px 7px 2px 3px;
              font-size: 11px;
              font-weight: var(--font_weight_medium);
              white-space: pre;
            `}
          >
            {range.join('  ')}
          </p>
        </div>
      )}
      <div
        css={css`
          display: flex;
          flex-direction: column;
          justify-content: center;
          width: 100%;
          margin: 0 32px 0 18px;
          font-size: var(--font_size_12);
          p {
            display: flex;
            justify-content: flex-end;
            align-items: center;
            white-space: nowrap;
          }
        `}
      >
        {locationName && <p>위치: {locationName}</p>}
        {typeof temperature === 'number' && (
          <>
            {typeof feelsLikeTemperature === 'number' && (
              <p
                css={css`
                  margin-top: 4px;
                `}
              >
                체감온도 {degree(feelsLikeTemperature)}
              </p>
            )}
            <p
              css={css`
                gap: 10px;
                height: 16px;
                margin-top: 12px;
              `}
            >
              {typeof uvIndex === 'number' && <span>자외선 {uvLabel(uvIndex)}</span>}
              {look && (
                <span
                  css={css`
                    font-size: var(--font_size_14);
                  `}
                >
                  {look.label}
                </span>
              )}
            </p>
          </>
        )}
      </div>
    </>
  );
};

/** 이용자 PC. 기온이 없으면 그리지 않는다 */
const WeatherBox = ({ weather }: { weather: PublicWeather }) => (
  <div role="group" aria-label="오늘 날씨" css={weatherBoxCss}>
    <WeatherInner weather={weather} />
  </div>
);

/** 이용자 모바일: 그림과 기온만 */
export const MobileWeather = ({ weather }: { weather: PublicWeather }) => {
  if (typeof weather.temperature !== 'number') return null;
  const look = weatherLook(weather.skyCondition, weather.precipitationType);
  return (
    <div
      role="group"
      aria-label={`오늘 날씨 ${look ? look.label + ' ' : ''}${roundTemp(weather.temperature)}도`}
      css={css`
        box-sizing: border-box;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 90px;
        height: 48px;
        border-radius: 6px;
        background: var(--color_02);
        color: var(--color_06);
      `}
    >
      {look && (
        <img
          src={look.img}
          alt=""
          css={css`
            width: 25.626px;
            height: 27.222px;
            padding: 2.5px 3.258px 2.278px 3.116px;
          `}
        />
      )}
      <p
        aria-hidden="true"
        css={css`
          margin-left: 1px;
          padding-left: 1px;
          font-size: 23px;
          line-height: normal;
        `}
      >
        {degree(weather.temperature)}
      </p>
    </div>
  );
};

export default WeatherBox;
