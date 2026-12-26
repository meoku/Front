// 서식 있는 글을 쓰는 칸. 값은 utils/richText 의 저장 모양이다. 무거워서 React.lazy 로 불러 쓴다
import { css, SerializedStyles } from '@emotion/react';
import {
  $createListItemNode,
  $createListNode,
  $isListNode,
  INSERT_UNORDERED_LIST_COMMAND,
  ListItemNode,
  ListNode,
  REMOVE_LIST_COMMAND,
} from '@lexical/list';
import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { LexicalErrorBoundary } from '@lexical/react/LexicalErrorBoundary';
import { HistoryPlugin } from '@lexical/react/LexicalHistoryPlugin';
import { ListPlugin } from '@lexical/react/LexicalListPlugin';
import { OnChangePlugin } from '@lexical/react/LexicalOnChangePlugin';
import { RichTextPlugin } from '@lexical/react/LexicalRichTextPlugin';
import {
  $createParagraphNode,
  $createTextNode,
  $getRoot,
  $getSelection,
  $isElementNode,
  $isLineBreakNode,
  $isRangeSelection,
  $isTextNode,
  COMMAND_PRIORITY_HIGH,
  ElementNode,
  FORMAT_TEXT_COMMAND,
  LexicalNode,
  mergeRegister,
  PASTE_COMMAND,
} from 'lexical';
import { useEffect, useState } from 'react';
import { formatRuns, parseRichText, Run } from '../../utils/richText';
import { accentCss, boldCss, listCss } from '../common/RichText';
import { ERROR } from './adminStyles';
import { guideInputCss } from './guideStyles';

const $toNodes = (value: string) => {
  const nodes: ElementNode[] = [];
  for (const { item, runs } of parseRichText(value)) {
    const texts = runs.map(({ text, bold, accent }) => {
      const node = $createTextNode(text);
      if (bold) node.toggleFormat('bold');
      if (accent) node.toggleFormat('highlight');
      return node;
    });
    if (!item) {
      nodes.push($createParagraphNode().append(...texts));
      continue;
    }
    let list = nodes[nodes.length - 1];
    if (!$isListNode(list)) {
      list = $createListNode('bullet');
      nodes.push(list);
    }
    list.append($createListItemNode().append(...texts));
  }
  return nodes;
};

const $toValue = () => {
  const lines: string[] = [];
  const readBlock = (block: LexicalNode, prefix: string): void => {
    if ($isListNode(block)) return block.getChildren().forEach((item) => readBlock(item, '- '));
    if (!$isElementNode(block)) return;
    let runs: Run[] = [];
    const nested: ListNode[] = [];
    const endLine = () => {
      lines.push(prefix + formatRuns(runs));
      runs = [];
    };
    const collect = (node: LexicalNode) => {
      // 붙여 넣은 목록 안의 목록은 한 단계로 편다
      if ($isListNode(node)) nested.push(node);
      else if ($isLineBreakNode(node)) endLine();
      else if ($isTextNode(node))
        runs.push({
          text: node.getTextContent(),
          bold: node.hasFormat('bold'),
          accent: node.hasFormat('highlight'),
        });
      else if ($isElementNode(node)) node.getChildren().forEach(collect);
    };
    block.getChildren().forEach(collect);
    if (runs.length || !nested.length) endLine();
    nested.forEach((list) => readBlock(list, '- '));
  };
  $getRoot()
    .getChildren()
    .forEach((block) => readBlock(block, ''));
  return lines.join('\n');
};

const toolCss = css`
  height: 32px;
  padding: 0 10px;
  border: 0;
  border-radius: 6px;
  background: none;
  font-family: inherit;
  font-size: var(--font_size_14);
  color: var(--color_06);
  cursor: pointer;
  &:hover {
    background: var(--background_color_01);
  }
  &[aria-pressed='true'] {
    background: var(--color_02);
    box-shadow: inset 0 0 0 1px var(--color_05);
  }
  &:focus-visible {
    outline: 2px solid var(--color_06);
    outline-offset: -2px;
  }
`;

const Toolbar = () => {
  const [editor] = useLexicalComposerContext();
  const [on, setOn] = useState({ bold: false, accent: false, list: false });

  useEffect(
    () =>
      mergeRegister(
        editor.registerUpdateListener(({ editorState }) =>
          editorState.read(() => {
            const selection = $getSelection();
            if (!$isRangeSelection(selection)) return;
            setOn({
              bold: selection.hasFormat('bold'),
              accent: selection.hasFormat('highlight'),
              list: $isListNode(selection.anchor.getNode().getTopLevelElement()),
            });
          }),
        ),
        // 저장하지 않는 서식은 단축키로도 켜지지 않는다
        editor.registerCommand(
          FORMAT_TEXT_COMMAND,
          (format) => format !== 'bold' && format !== 'highlight',
          COMMAND_PRIORITY_HIGH,
        ),
        // 다른 곳에서 가져온 글은 글자만 받는다
        editor.registerCommand(
          PASTE_COMMAND,
          (event) => {
            const data = 'clipboardData' in event ? event.clipboardData : null;
            if (!data || data.types.includes('application/x-lexical-editor')) return false;
            event.preventDefault();
            const text = data.getData('text/plain').replace(/\r\n?/g, '\n');
            const selection = $getSelection();
            if (text && $isRangeSelection(selection)) selection.insertNodes($toNodes(text));
            return true;
          },
          COMMAND_PRIORITY_HIGH,
        ),
      ),
    [editor],
  );

  const tool = (name: string, pressed: boolean, run: () => void, style?: SerializedStyles) => (
    <button
      type="button"
      aria-pressed={pressed}
      // 고른 글자가 풀리지 않게 한다
      onMouseDown={(e) => e.preventDefault()}
      // 아직 안 들어간 칸이면 커서를 먼저 넣는다. 커서가 없으면 서식이 켜지지 않는다
      onClick={() => editor.focus(run)}
      css={[toolCss, style]}
    >
      {name}
    </button>
  );
  return (
    <div
      role="group"
      aria-label="글자 서식"
      css={css`
        display: flex;
        flex: none;
        gap: 4px;
        padding: 4px;
        border-bottom: 1px solid var(--color_02);
      `}
    >
      {tool('굵게', on.bold, () => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'bold'), boldCss)}
      {tool(
        '강조',
        on.accent,
        () => editor.dispatchCommand(FORMAT_TEXT_COMMAND, 'highlight'),
        accentCss,
      )}
      {tool('목록', on.list, () =>
        editor.dispatchCommand(
          on.list ? REMOVE_LIST_COMMAND : INSERT_UNORDERED_LIST_COMMAND,
          undefined,
        ),
      )}
    </div>
  );
};

interface RichTextEditorProps {
  /** 처음 값. 다른 글로 바꾸려면 key 를 바꾼다 */
  initialValue: string;
  onChange: (value: string) => void;
  label: string;
  placeholder: string;
  height: number;
  invalid: boolean;
  describedBy: string;
  /** focusGuideField 가 찾는 이름 */
  field: string;
}

const RichTextEditor = ({
  initialValue,
  onChange,
  label,
  placeholder,
  height,
  invalid,
  describedBy,
  field,
}: RichTextEditorProps) => (
  <LexicalComposer
    initialConfig={{
      namespace: 'meoku',
      nodes: [ListNode, ListItemNode],
      theme: { text: { bold: 'rt-bold', highlight: 'rt-accent' }, list: { ul: 'rt-list' } },
      editorState: () => {
        $getRoot().append(...$toNodes(initialValue));
      },
      onError: (error) => {
        throw error;
      },
    }}
  >
    <div
      css={[
        guideInputCss(invalid),
        css`
          display: flex;
          flex-direction: column;
          height: ${height}px;
          padding: 0;
          line-height: 1.6;
          &:has([contenteditable]:focus-visible) {
            outline: 2px solid ${invalid ? ERROR : 'var(--color_06)'};
            outline-offset: 1px;
          }
          .rt-bold {
            ${boldCss}
          }
          /* 편집기는 강조를 mark 태그로 감싼다. 브라우저의 노란 바탕을 지운다 */
          mark {
            background: none;
          }
          .rt-accent {
            ${accentCss}
          }
          .rt-list {
            ${listCss}
          }
        `,
      ]}
    >
      <Toolbar />
      <div
        css={css`
          position: relative;
          flex: 1;
          min-height: 0;
        `}
      >
        <RichTextPlugin
          contentEditable={
            <ContentEditable
              data-guide-field={field}
              aria-label={label}
              aria-multiline
              aria-invalid={invalid}
              aria-describedby={describedBy}
              aria-placeholder={placeholder}
              placeholder={
                <div
                  aria-hidden="true"
                  css={css`
                    position: absolute;
                    top: 12px;
                    left: 14px;
                    color: var(--color_05);
                    pointer-events: none;
                  `}
                >
                  {placeholder}
                </div>
              }
              css={css`
                box-sizing: border-box;
                height: 100%;
                padding: 12px 14px;
                overflow-y: auto;
                outline: none;
                overflow-wrap: anywhere;
              `}
            />
          }
          ErrorBoundary={LexicalErrorBoundary}
        />
      </div>
    </div>
    <HistoryPlugin />
    <ListPlugin />
    <OnChangePlugin
      ignoreSelectionChange
      onChange={(state) => state.read(() => onChange($toValue()))}
    />
  </LexicalComposer>
);

export default RichTextEditor;
