/** 이용자 주소: 이 사이트 주소 + /restaurants/{주소 코드} */
export const userAddress = (addressCode: string) =>
  `${window.location.origin}/restaurants/${addressCode}`;

/** 화면에 보일 때는 앞부분(https://www.)을 뺀다 */
export const shortAddress = (addressCode: string) =>
  userAddress(addressCode).replace(/^https?:\/\/(www\.)?/, '');
