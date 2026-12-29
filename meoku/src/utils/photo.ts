import { isMobile } from 'react-device-detect';

/** 서버가 받는 400만 화소 안에 든다 */
const MAX_SIDE = 1600;

export const UNREADABLE_PHOTO = isMobile
  ? '이 사진은 열 수 없어요. 다른 사진을 골라 주세요.'
  : '이 사진은 열 수 없어요. JPG 사진을 골라 주세요.';

/** 이름이 아니라 앞 12바이트로 가린다. 차례대로 JPG, PNG, WebP, HEIC */
const PHOTO_HEAD =
  /^(\xff\xd8\xff|\x89PNG\r\n|RIFF[^]{4}WEBP|[^]{4}ftyp(hei[cxms]|hev[cxms]|mif1|msf1))/;

/** 받다 만 JPG 도 브라우저는 아래가 빈 사진으로 열어 준다. 본 사진이 시작된 뒤에 끝 표시(FF D9)가 있는지 본다 */
const isCutJpg = (bytes: Uint8Array) => {
  // 앞의 정보 칸은 건너뛴다. 그 안의 미리보기 사진에도 끝 표시가 있다
  let at = 2;
  while (bytes[at] === 0xff && bytes[at + 1] !== 0xda) {
    at += bytes[at + 1] === 0xff ? 1 : 2 + bytes[at + 2] * 256 + bytes[at + 3];
  }
  for (; at < bytes.length; at++) if (bytes[at] === 0xff && bytes[at + 1] === 0xd9) return false;
  return true;
};

/** 받다 만 사진인지. PNG 는 끝 표시(IEND), WebP 는 머리에 적힌 크기로 본다. HEIC 는 브라우저가 못 열면 걸린다 */
const isCut = (bytes: Uint8Array) => {
  if (bytes[0] === 0xff) return isCutJpg(bytes);
  if (bytes[0] === 0x89) {
    let at = bytes.length - 4;
    while (at > 0 && String.fromCharCode(...bytes.subarray(at, at + 4)) !== 'IEND') at--;
    return at <= 0;
  }
  if (bytes[0] === 0x52) return new DataView(bytes.buffer).getUint32(4, true) + 8 > bytes.length;
  return false;
};

/**
 * 긴 변 1600의 JPG 로 줄인다. 위치 정보는 빠지고 방향은 바로 선다. 사진이 아니거나 못 열면 null.
 * turns 는 오른쪽으로 90도씩 돌리는 횟수
 */
export const shrinkPhoto = async (file: Blob, turns = 0): Promise<Blob | null> => {
  const url = URL.createObjectURL(file);
  const canvas = document.createElement('canvas');
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!PHOTO_HEAD.test(String.fromCharCode(...bytes.subarray(0, 12)))) return null;
    if (isCut(bytes)) return null;

    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const lying = turns % 2 === 1;
    canvas.width = lying ? height : width;
    canvas.height = lying ? width : height;

    const context = canvas.getContext('2d')!;
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.imageSmoothingQuality = 'high';
    context.translate(canvas.width / 2, canvas.height / 2);
    context.rotate((turns * Math.PI) / 2);
    context.drawImage(image, -width / 2, -height / 2, width, height);
    return await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
  } catch {
    return null;
  } finally {
    // 아이폰은 캔버스 메모리를 늦게 돌려받아 여러 장을 이어 찍으면 모자란다
    canvas.width = 0;
    canvas.height = 0;
    URL.revokeObjectURL(url);
  }
};
