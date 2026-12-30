// 편집기에서 다음에 쓰는 글자의 서식. 고른 글자에 준 서식은 그 글자에만 남고, 뒤에 쓰는 글과 다음 줄로 이어지지 않는다.
// 커서를 옮기면 앞뒤 글자에 모두 있는 서식만 켜진다. 고른 글자 없이 켠 서식은 커서를 옮기거나 끄거나 Enter 를 칠 때까지 간다
import { getStyleObjectFromCSS } from '@lexical/selection';
import {
  $addUpdateTag,
  $getNodeByKey,
  $getSelection,
  $hasUpdateTag,
  $isRangeSelection,
  $isTextNode,
  COMMAND_PRIORITY_CRITICAL,
  COMMAND_PRIORITY_HIGH,
  DELETE_CHARACTER_COMMAND,
  DELETE_LINE_COMMAND,
  DELETE_WORD_COMMAND,
  HISTORIC_TAG,
  INSERT_LINE_BREAK_COMMAND,
  INSERT_PARAGRAPH_COMMAND,
  LexicalEditor,
  mergeRegister,
  PASTE_TAG,
  RangeSelection,
  SELECTION_CHANGE_COMMAND,
} from 'lexical';

interface Look {
  format: number;
  style: string;
}
const PLAIN: Look = { format: 0, style: '' };

const PICKED = 'rt-picked';
const DELETED = 'rt-deleted';
/** 서식 버튼이나 단축키로 켜고 끈 갱신에 붙인다 */
export const $markPicked = () => $addUpdateTag(PICKED);

const $setLook = (selection: RangeSelection, { format, style }: Look) => {
  if (selection.format === format && selection.style === style) return;
  selection.format = format;
  selection.style = style;
  selection.dirty = true;
};

/** 커서 앞뒤 글자에 모두 있는 서식. 줄 맨 앞은 뒤 글자를 따른다 */
const $lookAtCaret = ({ anchor }: RangeSelection): Look => {
  const node = anchor.getNode();
  if (!$isTextNode(node)) return PLAIN;
  const own = { format: node.getFormat(), style: node.getStyle() };
  const atEnd = anchor.offset === node.getTextContentSize();
  const other = atEnd
    ? node.getNextSibling()
    : anchor.offset === 0
      ? node.getPreviousSibling()
      : null;
  if (!$isTextNode(other)) return atEnd ? PLAIN : own;
  const styles = getStyleObjectFromCSS(other.getStyle());
  return {
    format: own.format & other.getFormat(),
    style: Object.entries(getStyleObjectFromCSS(own.style))
      .filter(([name, value]) => styles[name] === value)
      .map(([name, value]) => `${name}: ${value};`)
      .join(' '),
  };
};

/** 이번 갱신 전의 글자. 달라졌으면 방금 쓴 것이다 */
const textBefore = (editor: LexicalEditor, key: string) =>
  editor.getEditorState().read(() => $getNodeByKey(key)?.getTextContent());

export const registerCaretLook = (editor: LexicalEditor) => {
  // 쓰거나 지우거나 서식을 켠 자리. 커서가 여기 있는 동안은 그 서식이 이어진다
  let kept: (Look & { key: string; offset: number }) | null = null;
  let deleted: Look | null = null;

  const onDelete = (isBackward: boolean) => {
    const selection = $getSelection();
    deleted = null;
    if ($isRangeSelection(selection) && selection.isCollapsed()) {
      const { anchor } = selection;
      const node = anchor.getNode();
      // 끝 글자를 지우고 다시 쓰면 지운 글자의 서식이다
      if (!isBackward) deleted = { format: selection.format, style: selection.style };
      else if ($isTextNode(node) && anchor.offset > 0)
        deleted = { format: node.getFormat(), style: node.getStyle() };
    }
    $addUpdateTag(DELETED);
    return false;
  };
  const onNewLine = () => {
    const selection = $getSelection();
    if ($isRangeSelection(selection)) $setLook(selection, PLAIN);
    return false;
  };

  return mergeRegister(
    editor.registerCommand(DELETE_CHARACTER_COMMAND, onDelete, COMMAND_PRIORITY_HIGH),
    editor.registerCommand(DELETE_WORD_COMMAND, onDelete, COMMAND_PRIORITY_HIGH),
    editor.registerCommand(DELETE_LINE_COMMAND, onDelete, COMMAND_PRIORITY_HIGH),
    editor.registerCommand(INSERT_PARAGRAPH_COMMAND, onNewLine, COMMAND_PRIORITY_HIGH),
    editor.registerCommand(INSERT_LINE_BREAK_COMMAND, onNewLine, COMMAND_PRIORITY_HIGH),
    // 커서가 옮겨 갈 때뿐 아니라 쓰거나 지우거나 서식을 켠 갱신 안에서도 온다
    editor.registerCommand(
      SELECTION_CHANGE_COMMAND,
      () => {
        const selection = $getSelection();
        if (!$isRangeSelection(selection) || !selection.isCollapsed()) {
          kept = null;
          return false;
        }
        const { key, offset } = selection.anchor;
        const node = selection.anchor.getNode();
        let look: Look;
        if ($hasUpdateTag(PICKED)) look = selection;
        else if ($hasUpdateTag(DELETED)) look = deleted ?? $lookAtCaret(selection);
        else if ($hasUpdateTag(PASTE_TAG) || $hasUpdateTag(HISTORIC_TAG))
          look = $lookAtCaret(selection);
        else if ($isTextNode(node) && node.getTextContent() !== textBefore(editor, key))
          look = { format: node.getFormat(), style: node.getStyle() };
        else look = kept?.key === key && kept.offset === offset ? kept : $lookAtCaret(selection);
        kept = { key, offset, format: look.format, style: look.style };
        if (!editor.isComposing()) $setLook(selection, look);
        return false;
      },
      COMMAND_PRIORITY_CRITICAL,
    ),
  );
};
