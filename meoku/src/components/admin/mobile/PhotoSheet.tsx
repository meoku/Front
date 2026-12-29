// 사진 고르기(SCR-MENU-0011)와 전에 올린 사진(SCR-MENU-0012). 아래에서 올라오는 창
import { css } from '@emotion/react';
import { ChangeEvent, useRef, useState } from 'react';
import type { MenuInput } from '../../../hooks/useMenuInput';
import { dateText } from '../../../utils/dateUtils';
import MenuPhoto from '../../common/MenuPhoto';
import CommunityDialog from '../../community/CommunityDialog';
import { ERROR } from '../adminStyles';
import PhotoFit from '../PhotoFit';

const sheetCss = css`
  padding: 0 0 20px;
  /* 줄이 창 폭을 꽉 채운다. 손잡이 줄의 바깥 여백이 남으면 옆으로 넘친다 */
  & > [data-sheet-bar] {
    margin: 0;
  }
  & > h2 {
    /* 오른쪽은 X의 자리 */
    padding: 0 60px 8px 20px;
  }
`;

const rowCss = css`
  display: flex;
  align-items: center;
  box-sizing: border-box;
  width: 100%;
  height: 56px;
  padding: 0 20px;
  border: 0;
  border-bottom: 1px solid var(--color_02);
  background: none;
  font-family: inherit;
  font-size: var(--font_size_16);
  color: var(--color_06);
  cursor: pointer;
`;

const removeCss = css`
  margin-top: 16px;
  border-bottom: 0;
  color: ${ERROR};
`;

const photoCss = css`
  width: 100%;
  aspect-ratio: 4 / 3;
  border-radius: 10px;
`;

const listCss = css`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px 12px;
  margin: 8px 20px 0;
  padding: 0;
  list-style: none;
  button {
    display: block;
    width: 100%;
    padding: 0;
    border: 0;
    background: none;
    font-family: inherit;
    text-align: left;
    cursor: pointer;
  }
  b {
    display: block;
    margin-top: 8px;
    font-weight: var(--font_weight_bold);
    font-size: var(--font_size_14);
    line-height: 18px;
    color: var(--color_06);
  }
  button > span:last-of-type {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    overflow: hidden;
    margin-top: 2px;
    font-size: 13px;
    line-height: 17px;
    color: var(--color_05);
    overflow-wrap: anywhere;
  }
`;

// 파일 고르기를 취소하면 입력칸의 cancel 이 창까지 올라가 창이 닫힌다
const stopCancel = (e: Event) => e.stopPropagation();
const keepOpenOnCancel = (node: HTMLInputElement | null) =>
  node?.addEventListener('cancel', stopCancel);

interface PhotoSheetProps {
  input: MenuInput;
  menuDate: string;
  cornerIndex: number;
  onClose: () => void;
}

const PhotoSheet = ({ input, menuDate, cornerIndex, onClose }: PhotoSheetProps) => {
  const [reusing, setReusing] = useState(false);
  /** 맞추는 중인 사진. 고른 파일이거나 전에 올린 사진의 주소 */
  const [fitting, setFitting] = useState<Blob | string | null>(null);
  const camera = useRef<HTMLInputElement | null>(null);
  const album = useRef<HTMLInputElement | null>(null);
  const corner = input.week.days.find((day) => day.menuDate === menuDate)?.corners[cornerIndex];
  if (!corner) return null;

  const { photos, reusable } = input;
  const place = { menuDate, cornerIndex };
  const { state, url, message, refused } = photos.stateOf(corner);
  const failed = state === 'failed';
  const canReuse = corner.mainMealYn === 'N' && !failed;
  const used =
    reusable.data?.find(({ cornerName }) => cornerName === corner.cornerName.trim())?.photos ?? [];
  const title = reusing
    ? '전에 올린 사진'
    : failed
      ? '업로드 실패'
      : { none: '사진 넣기', ready: '사진 바꾸기', sending: '올리는 중' }[state];

  const done = (work: () => void) => () => {
    work();
    onClose();
  };
  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // 같은 파일을 다시 골라도 되게 비운다
    e.target.value = '';
    if (file) setFitting(file);
  };
  const fileInput = (ref: typeof camera, capture?: 'environment') => (
    <input
      ref={(node) => {
        ref.current = node;
        keepOpenOnCancel(node);
      }}
      type="file"
      accept="image/jpeg,image/png,image/webp"
      capture={capture}
      onChange={pick}
      hidden
    />
  );

  if (fitting)
    return (
      <PhotoFit
        photo={fitting}
        cornerName={corner.cornerName}
        onClose={() => setFitting(null)}
        onDone={(photo, frame) => {
          photos.put(place, photo, frame);
          onClose();
        }}
      />
    );

  return (
    <CommunityDialog
      css={sheetCss}
      onClose={onClose}
      title={
        <>
          {title}{' '}
          <span
            css={css`
              margin-left: 4px;
              font-size: var(--font_size_14);
              font-weight: 400;
              color: var(--color_05);
            `}
          >
            {corner.cornerName}
          </span>
        </>
      }
    >
      {reusing ? (
        <ul css={listCss}>
          {used.map((photo) => (
            <li key={photo.url}>
              <button type="button" onClick={() => setFitting(photo.url)}>
                <MenuPhoto src={photo.url} alt="" css={photoCss} />
                <b>{dateText(photo.menuDate)}</b>
                <span>{photo.menus.join(', ')}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <>
          {failed && (
            <p
              css={css`
                margin: 0 20px 8px;
                font-size: var(--font_size_14);
                color: ${ERROR};
              `}
            >
              {message}
            </p>
          )}
          {url && (
            <MenuPhoto
              src={url}
              alt=""
              css={[
                photoCss,
                css`
                  width: calc(100% - 40px);
                  margin: 4px 20px 8px;
                `,
              ]}
            />
          )}
          {failed && !refused && (
            <button
              type="button"
              css={[
                rowCss,
                css`
                  font-weight: var(--font_weight_bold);
                `,
              ]}
              onClick={done(() => photos.retry(place))}
            >
              다시 올리기
            </button>
          )}
          {fileInput(camera, 'environment')}
          {fileInput(album)}
          <button type="button" css={rowCss} onClick={() => camera.current?.click()}>
            사진 찍기
          </button>
          <button type="button" css={rowCss} onClick={() => album.current?.click()}>
            앨범에서 고르기
          </button>
          {canReuse && used.length > 0 && (
            <button type="button" css={rowCss} onClick={() => setReusing(true)}>
              전에 올린 사진
            </button>
          )}
          {canReuse && reusable.isError && !reusable.data && (
            <p
              role="alert"
              css={css`
                margin: 12px 20px 0;
                font-size: var(--font_size_14);
                color: var(--color_05);
              `}
            >
              전에 올린 사진을 불러오지 못했어요.
            </p>
          )}
          {state !== 'none' && (
            <button
              type="button"
              css={[rowCss, removeCss]}
              onClick={done(() => photos.remove(place))}
            >
              사진 삭제
            </button>
          )}
        </>
      )}
    </CommunityDialog>
  );
};

export default PhotoSheet;
