// 편집기의 도구 줄 (캔버스 2-4). 편집기 상자(position: relative) 안에 둔다
import { css } from '@emotion/react';
import {
  $isListNode,
  INSERT_ORDERED_LIST_COMMAND,
  INSERT_UNORDERED_LIST_COMMAND,
  REMOVE_LIST_COMMAND,
} from '@lexical/list';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { $getSelectionStyleValueForProperty, $patchStyleText } from '@lexical/selection';
import {
  $getSelection,
  $isRangeSelection,
  $setSelection,
  BaseSelection,
  CAN_REDO_COMMAND,
  CAN_UNDO_COMMAND,
  COMMAND_PRIORITY_LOW,
  FORMAT_TEXT_COMMAND,
  mergeRegister,
  REDO_COMMAND,
  UNDO_COMMAND,
} from 'lexical';
import {
  Bold,
  Check,
  ChevronDown,
  Link,
  List,
  ListOrdered,
  LucideIcon,
  Redo2,
  Underline,
  Undo2,
} from 'lucide-react';
import { ReactNode, useEffect, useRef, useState } from 'react';
import { isMobile } from 'react-device-detect';
import { flushSync } from 'react-dom';
import { ListKind } from '../../utils/richText';
import { TEXT_COLOR, TEXT_SIZE } from '../common/RichText';
import { guideButtonCss } from './guideStyles';
import LinkPopover, { $selectedLink, EditorSheet } from './LinkPopover';

const SIZES = [
  { name: '보통', value: '' },
  { name: '크게', value: TEXT_SIZE.large },
  { name: '아주 크게', value: TEXT_SIZE.huge },
];
const COLORS = [
  { name: '기본', value: '' },
  { name: '주황', value: TEXT_COLOR.orange },
  { name: '보라', value: TEXT_COLOR.purple },
  { name: '초록', value: TEXT_COLOR.green },
];

const toolCss = css`
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 2px;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 0;
  border-radius: 6px;
  background: none;
  font-family: inherit;
  font-size: var(--font_size_14);
  line-height: 1;
  color: var(--color_06);
  white-space: nowrap;
  cursor: pointer;
  &:hover {
    background: var(--color_02);
  }
  &[aria-pressed='true'],
  &[aria-expanded='true'] {
    background: var(--color_03);
  }
  &[aria-disabled='true'] {
    background: none;
    color: var(--color_04);
    cursor: default;
  }
  &:focus-visible {
    outline: 2px solid var(--color_06);
    outline-offset: -2px;
  }
`;

/** 휴대폰: 누르는 곳 48. 손을 뗀 뒤에 남는 hover 색은 눌린 것처럼 보여 지운다 */
const touchCss = css`
  flex: none;
  min-width: 48px;
  height: 48px;
  &:hover:not([aria-pressed='true'], [aria-expanded='true']) {
    background: none;
  }
`;

/** 휴대폰의 도구 줄: 한 줄이고 옆으로 민다. 뒤 화면은 따라 움직이지 않는다 */
const scrollCss = css`
  gap: 4px;
  height: 57px;
  overflow-x: auto;
  overscroll-behavior: contain;
  touch-action: pan-x;
  scrollbar-width: none;
`;

const tipCss = css`
  position: absolute;
  z-index: 3;
  top: 38px;
  left: 50%;
  display: none;
  padding: 0 8px;
  border-radius: 6px;
  background: var(--color_06);
  font-size: var(--font_size_12);
  font-weight: var(--font_weight_regular);
  line-height: 24px;
  color: var(--background_color_02);
  pointer-events: none;
  transform: translateX(-50%);
  button:hover > &,
  button:focus-visible > & {
    display: block;
  }
  button[aria-expanded='true'] > & {
    display: none;
  }
  ${isMobile &&
  css`
    && {
      display: none;
    }
  `}
`;

const Group = ({ children }: { children: ReactNode }) => (
  <span
    css={css`
      position: relative;
      display: flex;
      flex: none;
    `}
  >
    {children}
  </span>
);

const sheetCloseCss = [
  guideButtonCss(),
  css`
    display: block;
    width: 100%;
    height: 48px;
    margin-top: 16px;
  `,
];

const keepSelection = (e: { preventDefault: () => void }) => e.preventDefault();

interface PickerProps {
  name: string;
  options: { name: string; value: string }[];
  value: string;
  onPick: (value: string) => void;
  width: number;
  children: ReactNode;
  /** 고를 것을 그 모양대로 보인다 */
  preview: 'color' | 'fontSize';
}

const Picker = ({ name, options, value, onPick, width, children, preview }: PickerProps) => {
  const [editor] = useLexicalComposerContext();
  const [open, setOpen] = useState(false);
  // 휴대폰: 창을 열 때의 글에서 고른 자리와, 그때 글 칸에 있었는지
  const saved = useRef<{ selection: BaseSelection | null; focused: boolean }>();
  const toggle = () => {
    if (isMobile && !open)
      saved.current = {
        selection: editor.getEditorState().read(() => $getSelection()?.clone() ?? null),
        focused: document.activeElement === editor.getRootElement(),
      };
    setOpen(!open);
  };
  /** 창을 닫은 뒤에야 글 칸에 초점이 간다. 고른 자리를 되돌리고 적용한다 */
  const closeSheet = (picked?: string) => {
    flushSync(() => setOpen(false));
    const { selection = null, focused } = saved.current ?? {};
    // $setSelection 은 글 칸에 초점을 준다. 다른 칸에 있다가 닫기만 하면 건드리지 않는다
    if (selection && (picked !== undefined || focused))
      editor.update(() => $setSelection(selection.clone()));
    if (picked !== undefined) onPick(picked);
    else if (focused) editor.focus();
  };
  const rootRef = useRef<HTMLSpanElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open || isMobile) return;
    const onDown = (e: PointerEvent) =>
      !rootRef.current?.contains(e.target as Node) && setOpen(false);
    // 초점은 글 칸에 남아 있어 문서에서 먼저 받는다. 막지 않으면 미리보기의 고치는 칸까지 닫힌다
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      if (rootRef.current?.contains(document.activeElement)) buttonRef.current?.focus();
      setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [open]);

  const items = options.map((option) => (
    <button
      key={option.name}
      type="button"
      aria-pressed={option.value === value}
      onMouseDown={keepSelection}
      onClick={() => {
        if (isMobile) return closeSheet(option.value);
        setOpen(false);
        onPick(option.value);
      }}
      css={[
        toolCss,
        css`
          justify-content: space-between;
          width: 100%;
          height: 40px;
          padding: 0 10px;
          &[aria-pressed='true'] {
            background: var(--color_02);
          }
        `,
        isMobile &&
          css`
            height: 48px;
            font-size: var(--font_size_16);
          `,
      ]}
    >
      <span style={{ [preview]: option.value || undefined }}>
        {preview === 'color' && <b>가&nbsp;&nbsp;</b>}
        {option.name}
      </span>
      {option.value === value && <Check size={18} strokeWidth={2} aria-hidden="true" />}
    </button>
  ));

  return (
    <span
      ref={rootRef}
      // 휴대폰의 창은 닫힐 때 초점을 글 칸으로 돌려준다. 여닫기는 창이 맡는다
      onBlur={(e) =>
        !isMobile && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && setOpen(false)
      }
      css={css`
        position: relative;
        flex: none;
      `}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-label={`${name}: ${options.find((option) => option.value === value)?.name}`}
        aria-expanded={open}
        onMouseDown={keepSelection}
        onClick={toggle}
        css={[toolCss, isMobile && touchCss]}
        style={{ width }}
      >
        {children}
        <ChevronDown size={14} strokeWidth={2} aria-hidden="true" />
        <span css={tipCss}>{name}</span>
      </button>
      {open && isMobile && (
        <EditorSheet title={name} onClose={() => closeSheet()}>
          <div
            css={css`
              margin-top: 12px;
            `}
          >
            {items}
          </div>
          <button type="button" onClick={() => closeSheet()} css={sheetCloseCss}>
            닫기
          </button>
        </EditorSheet>
      )}
      {open && !isMobile && (
        <div
          css={css`
            position: absolute;
            z-index: 3;
            top: 38px;
            left: 0;
            box-sizing: border-box;
            width: 140px;
            padding: 4px;
            border: 1px solid var(--color_03);
            border-radius: 10px;
            background: var(--background_color_02);
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
          `}
        >
          {items}
        </div>
      )}
    </span>
  );
};

const RichTextToolbar = () => {
  const [editor] = useLexicalComposerContext();
  const [on, setOn] = useState({
    bold: false,
    underline: false,
    link: false,
    color: '',
    size: '',
    list: undefined as ListKind | undefined,
  });
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [linking, setLinking] = useState(false);

  useEffect(
    () =>
      mergeRegister(
        editor.registerUpdateListener(({ editorState }) =>
          editorState.read(
            () => {
              const selection = $getSelection();
              if (!$isRangeSelection(selection)) return;
              const anchor = selection.anchor.getNode();
              const block = anchor.getTopLevelElement();
              const listType = $isListNode(block) ? block.getListType() : undefined;
              setOn({
                bold: selection.hasFormat('bold'),
                underline: selection.hasFormat('underline'),
                link: Boolean($selectedLink(selection)),
                color: $getSelectionStyleValueForProperty(selection, 'color'),
                size: $getSelectionStyleValueForProperty(selection, 'font-size'),
                list: listType === 'check' ? undefined : listType,
              });
            },
            { editor },
          ),
        ),
        editor.registerCommand(
          CAN_UNDO_COMMAND,
          (can) => {
            setCanUndo(can);
            return false;
          },
          COMMAND_PRIORITY_LOW,
        ),
        editor.registerCommand(
          CAN_REDO_COMMAND,
          (can) => {
            setCanRedo(can);
            return false;
          },
          COMMAND_PRIORITY_LOW,
        ),
      ),
    [editor],
  );

  // 아직 안 들어간 칸이면 커서를 먼저 넣는다. 커서가 없으면 서식이 켜지지 않는다
  const run = (action: () => void) => editor.focus(action);
  const setStyle = (property: string, value: string) =>
    run(() =>
      editor.update(() => {
        const selection = $getSelection();
        if (selection) $patchStyleText(selection, { [property]: value || null });
      }),
    );
  const toggleList = (kind: ListKind) =>
    run(() => {
      if (on.list === kind) editor.dispatchCommand(REMOVE_LIST_COMMAND, undefined);
      else if (kind === 'bullet') editor.dispatchCommand(INSERT_UNORDERED_LIST_COMMAND, undefined);
      else editor.dispatchCommand(INSERT_ORDERED_LIST_COMMAND, undefined);
    });

  const tool = (
    name: string,
    Icon: LucideIcon,
    onClick: () => void,
    {
      pressed,
      disabled = false,
      shortcut = '',
    }: { pressed?: boolean; disabled?: boolean; shortcut?: string } = {},
  ) => (
    <button
      type="button"
      aria-label={name}
      aria-pressed={pressed}
      aria-disabled={disabled}
      onMouseDown={keepSelection}
      onClick={() => !disabled && onClick()}
      css={[toolCss, isMobile && touchCss]}
    >
      <Icon size={18} strokeWidth={2} aria-hidden="true" />
      <span
        css={[
          tipCss,
          // 왼쪽 끝의 이름이 칸 밖으로 나가지 않게 한다
          shortcut.match(/[ZY]/) &&
            css`
              left: 0;
              transform: none;
            `,
        ]}
      >
        {name}
        {shortcut && ` ${shortcut}`}
      </span>
    </button>
  );

  return (
    <>
      <div
        role="group"
        aria-label="글자 서식"
        // 휴대폰에서 도구 사이의 빈 곳을 눌러도 고른 자리와 키보드가 그대로다
        onMouseDown={isMobile ? keepSelection : undefined}
        css={[
          css`
            box-sizing: border-box;
            display: flex;
            flex: none;
            align-items: center;
            gap: 8px;
            height: 41px;
            padding: 0 4px;
            border-bottom: 1px solid var(--color_03);
            border-radius: 9px 9px 0 0;
            background: var(--background_color_01);
          `,
          isMobile && scrollCss,
        ]}
      >
        <Group>
          {tool('되돌리기', Undo2, () => editor.dispatchCommand(UNDO_COMMAND, undefined), {
            disabled: !canUndo,
            shortcut: 'Ctrl+Z',
          })}
          {tool('다시 하기', Redo2, () => editor.dispatchCommand(REDO_COMMAND, undefined), {
            disabled: !canRedo,
            shortcut: 'Ctrl+Y',
          })}
        </Group>
        <Picker
          name="글자 크기"
          options={SIZES}
          value={on.size}
          onPick={(value) => setStyle('font-size', value)}
          width={96}
          preview="fontSize"
        >
          <span
            css={css`
              width: 62px;
              text-align: left;
            `}
          >
            {SIZES.find(({ value }) => value === on.size)?.name}
          </span>
        </Picker>
        <Group>
          {tool(
            '굵게',
            Bold,
            () => run(() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'bold')),
            {
              pressed: on.bold,
              shortcut: 'Ctrl+B',
            },
          )}
          {tool(
            '밑줄',
            Underline,
            () => run(() => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'underline')),
            { pressed: on.underline, shortcut: 'Ctrl+U' },
          )}
          <Picker
            name="글자색"
            options={COLORS}
            value={on.color}
            onPick={(value) => setStyle('color', value)}
            width={44}
            preview="color"
          >
            <span
              aria-hidden="true"
              css={css`
                padding-bottom: 2px;
                border-bottom: 3px solid;
                font-weight: var(--font_weight_bold);
              `}
              style={{ borderColor: on.color || 'var(--color_06)' }}
            >
              가
            </span>
          </Picker>
        </Group>
        <Group>
          {tool('점 목록', List, () => toggleList('bullet'), { pressed: on.list === 'bullet' })}
          {tool('번호 목록', ListOrdered, () => toggleList('number'), {
            pressed: on.list === 'number',
          })}
        </Group>
        {tool('링크', Link, () => (linking ? setLinking(false) : run(() => setLinking(true))), {
          pressed: on.link || linking,
        })}
      </div>
      {linking && <LinkPopover onClose={() => setLinking(false)} />}
    </>
  );
};

export default RichTextToolbar;
