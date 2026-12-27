// 앵콜로 청할 메뉴 고르기: 나왔던 메뉴를 검색해 하나 고른다 (REQ-0002)
import { css } from '@emotion/react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { MouseEvent, useEffect, useId, useRef, useState } from 'react';
import { fetchServedMenus, ServedMenu } from '../../api/communityApi';
import { failOffline } from '../../hooks/useCommunity';
import { servedText } from '../../utils/postText';
import { inputCss } from './communityStyles';

/** 메뉴 이름이 50자까지다 */
const MAX_WORD = 50;

/** 서버처럼 빈칸과 대소문자를 보지 않고, 이름에서 맞는 자리를 찾는다 */
const splitMatch = (name: string, word: string) => {
  const spots = name.split('').flatMap((letter, index) => (/\S/.test(letter) ? index : []));
  const plain = (text: string) => text.replace(/\s/g, '').toLowerCase();
  const at = plain(name).indexOf(plain(word));
  if (at < 0) return [name, '', ''];
  const start = spots[at];
  const end = spots[at + plain(word).length - 1] + 1;
  return [name.slice(0, start), name.slice(start, end), name.slice(end)];
};

/** 줄이지 않는다. 코너 이름이 아주 길 때만 줄여 메뉴 이름의 자리를 남긴다 */
const servedCss = css`
  flex: none;
  max-width: 60%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--font_size_12);
  color: var(--color_05);
`;

const nameCss = css`
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

/** 이유 칸을 덮고 [제안하기]는 가리지 않는다. 넷째 줄이 반쯤 보여 더 있음을 알린다 */
const resultsCss = css`
  position: absolute;
  z-index: 2;
  top: 52px;
  right: 0;
  left: 0;
  box-sizing: border-box;
  height: 156px;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--color_03) transparent;
  border: var(--border_default);
  border-radius: 10px;
  background: var(--background_color_02);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.12);
`;

const rowCss = css`
  display: flex;
  align-items: center;
  gap: 12px;
  box-sizing: border-box;
  width: 100%;
  height: 44px;
  padding: 0 14px;
  font-size: var(--font_size_14);
  color: var(--color_06);
`;

const pressRowCss = css`
  border: 0;
  background: none;
  font-family: inherit;
  text-align: left;
  cursor: pointer;
  /* 결과 줄은 마우스와 화살표가 같은 한 줄을 고르므로 고른 줄만 칠한다 */
  &:not([role='option']):hover,
  &[aria-selected='true'] {
    background: var(--background_color_01);
  }
  &:focus-visible {
    outline: 2px solid var(--color_06);
    outline-offset: -2px;
  }
`;

const actionCss = css`
  gap: 4px;
  font-weight: var(--font_weight_bold);
  color: var(--color_01_text);
`;

const noticeCss = css`
  color: var(--color_05);
`;

/** 화살표로 목록이 밀릴 때 사파리는 가만히 있는 마우스에도 움직임을 보낸다 */
const moved = (e: MouseEvent) => e.movementX !== 0 || e.movementY !== 0;

interface MenuPickerProps {
  /** 검색 칸의 id. 칸 이름(label)이 가리킨다 */
  id: string;
  labelId: string;
  addressCode: string;
  picked: ServedMenu | null;
  word: string;
  /** 나타날 때 검색 칸에 커서를 둔다 */
  autoFocus: boolean;
  onWord: (word: string) => void;
  onPick: (menu: ServedMenu) => void;
  onClear: () => void;
  /** 찾는 메뉴가 없어 새 메뉴로 적는다 */
  onNewMenu: () => void;
}

const MenuPicker = ({
  id,
  labelId,
  addressCode,
  picked,
  word,
  autoFocus,
  onWord,
  onPick,
  onClear,
  onNewMenu,
}: MenuPickerProps) => {
  const listId = useId();
  const text = word.trim();
  // 적기를 멈추면 찾는다
  const [asked, setAsked] = useState(text);
  useEffect(() => {
    const timer = setTimeout(() => setAsked(text), 250);
    return () => clearTimeout(timer);
  }, [text]);
  const { data, isError, isPlaceholderData, refetch } = useQuery({
    queryKey: ['servedMenus', addressCode, asked],
    queryFn: () => fetchServedMenus(addressCode, asked),
    enabled: asked !== '' && !picked,
    placeholderData: keepPreviousData,
    retry: 1,
    ...failOffline,
  });

  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  // 새 결과가 오면 같은 순번의 다른 메뉴가 골라져 있지 않게 한다
  useEffect(() => setActive(-1), [data]);
  const inputRef = useRef<HTMLInputElement>(null);
  const pickedRef = useRef<HTMLDivElement>(null);
  const justPicked = useRef(false);
  useEffect(() => {
    // 고르면 검색 칸이 없어지므로 고른 메뉴로 초점을 옮긴다
    if (picked && justPicked.current) pickedRef.current?.focus();
    justPicked.current = false;
  }, [picked]);

  if (picked) {
    return (
      <div
        ref={pickedRef}
        role="group"
        aria-labelledby={labelId}
        tabIndex={-1}
        css={css`
          box-sizing: border-box;
          display: flex;
          align-items: center;
          gap: 12px;
          height: 48px;
          padding: 0 2px 0 14px;
          border: var(--border_default);
          border-radius: 10px;
          background: var(--background_color_02);
          outline: none;
        `}
      >
        <span
          css={[
            nameCss,
            css`
              flex: 1;
              font-size: var(--font_size_16);
              color: #000;
            `,
          ]}
        >
          {picked.name}
        </span>
        {picked.lastServed && <span css={servedCss}>{servedText(picked.lastServed)}</span>}
        <button
          type="button"
          aria-label="다시 고르기"
          onClick={onClear}
          css={css`
            display: flex;
            flex: none;
            align-items: center;
            justify-content: center;
            width: 44px;
            height: 44px;
            margin-left: -8px;
            padding: 0;
            border: 0;
            border-radius: 8px;
            background: none;
            color: var(--color_05);
            cursor: pointer;
            &:hover {
              background: var(--color_02);
            }
            &:focus-visible {
              outline: 2px solid var(--color_06);
              outline-offset: -2px;
            }
          `}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
    );
  }

  const shown = open && text !== '';
  const settled = text === asked && !isPlaceholderData;
  // 다시 찾는 동안에는 앞의 결과 가운데 지금 적은 것과 맞는 것만 둔다. 없으면 "찾는 중…"
  const matched = settled ? data : data?.filter(({ name }) => splitMatch(name, text)[1] !== '');
  const menus = matched?.length ? matched : undefined;
  const failed = settled && isError;
  const none = settled && !failed && data?.length === 0;
  const actions = failed
    ? []
    : none
      ? [onNewMenu]
      : (menus ?? []).map((menu) => () => {
          justPicked.current = true;
          onPick(menu);
        });
  const optionId = (index: number) => `${listId}-${index}`;
  const move = (index: number) => {
    setActive(index);
    document.getElementById(optionId(index))?.scrollIntoView({ block: 'nearest' });
  };

  return (
    <div
      onFocus={() => setOpen(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || e.nativeEvent.isComposing || !shown) return;
        // 창까지 닫히지 않게 한다
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(false);
      }}
      css={css`
        position: relative;
      `}
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        aria-hidden="true"
        css={css`
          position: absolute;
          top: 14px;
          left: 14px;
          color: var(--color_05);
          pointer-events: none;
        `}
      >
        <circle cx="11" cy="11" r="7" />
        <path d="M16.5 16.5L21 21" />
      </svg>
      <input
        ref={inputRef}
        id={id}
        type="text"
        role="combobox"
        aria-expanded={shown}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={shown && active >= 0 ? optionId(active) : undefined}
        autoComplete="off"
        maxLength={MAX_WORD}
        placeholder="나왔던 메뉴 검색"
        autoFocus={autoFocus}
        value={word}
        onClick={() => setOpen(true)}
        onChange={(e) => {
          setOpen(true);
          setActive(-1);
          onWord(e.target.value);
        }}
        onKeyDown={(e) => {
          // Enter 로 덜 쓴 제안이 등록되지 않게 한다
          if (e.key === 'Enter') e.preventDefault();
          // 한글을 조합하는 중의 키는 글자의 것이다
          if (e.nativeEvent.isComposing || text === '') return;
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            setOpen(true);
            const next = active + (e.key === 'ArrowDown' ? 1 : -1);
            if (actions.length > 0) move(Math.min(Math.max(next, 0), actions.length - 1));
          } else if (e.key === 'Enter' && shown) actions[active]?.();
        }}
        css={[
          inputCss,
          css`
            padding-left: 42px;
          `,
        ]}
      />
      {shown && (
        // 결과를 눌러도 검색 칸의 초점이 남아 닫히지 않는다
        <div css={resultsCss} onMouseDown={(e) => e.preventDefault()}>
          {failed && (
            <>
              <p role="status" css={[rowCss, noticeCss]}>
                불러오지 못했어요.
              </p>
              <button
                type="button"
                onClick={() => {
                  // 버튼이 없어져도 초점을 잃지 않게 한다
                  inputRef.current?.focus();
                  refetch();
                }}
                css={[rowCss, pressRowCss, actionCss]}
              >
                다시 시도
              </button>
            </>
          )}
          {!failed && !none && !menus && (
            <p role="status" css={[rowCss, noticeCss]}>
              찾는 중…
            </p>
          )}
          {none && (
            <p role="status" css={[rowCss, noticeCss]}>
              나온 적 없는 메뉴예요.
            </p>
          )}
          <ul
            id={listId}
            role="listbox"
            aria-label="나왔던 메뉴"
            css={css`
              margin: 0;
              padding: 0;
              list-style: none;
            `}
          >
            {none && (
              <li
                id={optionId(0)}
                role="option"
                aria-selected={active === 0}
                onMouseMove={(e) => moved(e) && setActive(0)}
                onClick={onNewMenu}
                css={[rowCss, pressRowCss, actionCss]}
              >
                <span css={nameCss}>‘{text}’</span>
                <span
                  css={css`
                    flex: none;
                  `}
                >
                  새 메뉴로 적기
                </span>
              </li>
            )}
            {!failed &&
              !none &&
              menus?.map((menu, index) => {
                const [before, match, after] = splitMatch(menu.name, text);
                return (
                  <li
                    key={menu.menuItemId}
                    id={optionId(index)}
                    role="option"
                    aria-selected={active === index}
                    onMouseMove={(e) => moved(e) && setActive(index)}
                    onClick={actions[index]}
                    css={[
                      rowCss,
                      pressRowCss,
                      css`
                        justify-content: space-between;
                      `,
                    ]}
                  >
                    <span css={nameCss}>
                      {before}
                      <span
                        css={css`
                          color: var(--color_01_text);
                        `}
                      >
                        {match}
                      </span>
                      {after}
                    </span>
                    {menu.lastServed && <span css={servedCss}>{servedText(menu.lastServed)}</span>}
                  </li>
                );
              })}
          </ul>
        </div>
      )}
    </div>
  );
};

export default MenuPicker;
