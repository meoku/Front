// 서식 있는 글을 쓰는 칸. 값은 utils/richText 의 저장 모양이다. 무거워서 React.lazy 로 불러 쓴다
import { css } from '@emotion/react';
import { $createLinkNode, $isLinkNode, LinkNode } from '@lexical/link';
import {
  $createListItemNode,
  $createListNode,
  $isListNode,
  ListItemNode,
  ListNode,
} from '@lexical/list';
import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { LexicalErrorBoundary } from '@lexical/react/LexicalErrorBoundary';
import { HistoryPlugin } from '@lexical/react/LexicalHistoryPlugin';
import { ListPlugin } from '@lexical/react/LexicalListPlugin';
import { OnChangePlugin } from '@lexical/react/LexicalOnChangePlugin';
import { RichTextPlugin } from '@lexical/react/LexicalRichTextPlugin';
import { getStyleObjectFromCSS } from '@lexical/selection';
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
import { useEffect } from 'react';
import { isMobile } from 'react-device-detect';
import {
  formatRichText,
  isCustomColor,
  isLinkUrl,
  Line,
  ListKind,
  parseRichText,
  Run,
  Size,
} from '../../utils/richText';
import { colorCss, linkCss, listCss, TEXT_COLOR, TEXT_SIZE } from '../common/RichText';
import { ERROR } from './adminStyles';
import { guideInputCss } from './guideStyles';
import { $markPicked, registerCaretLook } from './richTextCaret';
import RichTextToolbar from './RichTextToolbar';

const $toTexts = (runs: Run[]) => {
  const nodes: LexicalNode[] = [];
  let link: LinkNode | null = null;
  for (const { text, bold, underline, color, size, url } of runs) {
    const node = $createTextNode(text);
    if (bold) node.toggleFormat('bold');
    if (underline) node.toggleFormat('underline');
    const styles = [
      color && `color: ${colorCss(color)};`,
      size && `font-size: ${TEXT_SIZE[size]};`,
    ];
    node.setStyle(styles.filter(Boolean).join(' '));
    if (!url) {
      link = null;
      nodes.push(node);
      continue;
    }
    if (link?.getURL() !== url) {
      link = $createLinkNode(url);
      nodes.push(link);
    }
    link!.append(node);
  }
  return nodes;
};

const $toNodes = (value: string) => {
  const nodes: ElementNode[] = [];
  for (const { list: kind, runs } of parseRichText(value)) {
    if (!kind) {
      nodes.push($createParagraphNode().append(...$toTexts(runs)));
      continue;
    }
    let list = nodes[nodes.length - 1];
    if (!$isListNode(list) || list.getListType() !== kind) {
      list = $createListNode(kind);
      nodes.push(list);
    }
    list.append($createListItemNode().append(...$toTexts(runs)));
  }
  return nodes;
};

const keyOf = <T extends string>(values: Record<T, string>, value?: string) =>
  (Object.keys(values) as T[]).find((key) => values[key] === value);

const $toValue = () => {
  const lines: Line[] = [];
  const readBlock = (block: LexicalNode, kind?: ListKind): void => {
    if ($isListNode(block)) {
      const inner = block.getListType() === 'number' ? 'number' : 'bullet';
      return block.getChildren().forEach((item) => readBlock(item, inner));
    }
    if (!$isElementNode(block)) return;
    let runs: Run[] = [];
    const nested: ListNode[] = [];
    const endLine = () => {
      lines.push({ list: kind, runs });
      runs = [];
    };
    const collect = (node: LexicalNode, url?: string) => {
      // 붙여 넣은 목록 안의 목록은 한 단계로 편다
      if ($isListNode(node)) nested.push(node);
      else if ($isLineBreakNode(node)) endLine();
      else if ($isTextNode(node)) {
        const style = getStyleObjectFromCSS(node.getStyle());
        runs.push({
          text: node.getTextContent(),
          bold: node.hasFormat('bold'),
          underline: node.hasFormat('underline'),
          color: isCustomColor(style.color ?? '')
            ? (style.color as `#${string}`)
            : keyOf(TEXT_COLOR, style.color),
          size: keyOf<Size>(TEXT_SIZE, style['font-size']),
          url,
        });
      } else if ($isElementNode(node)) {
        const inner = $isLinkNode(node) && isLinkUrl(node.getURL()) ? node.getURL() : url;
        node.getChildren().forEach((child) => collect(child, inner));
      }
    };
    block.getChildren().forEach((node) => collect(node));
    if (runs.length || !nested.length) endLine();
    nested.forEach((list) => readBlock(list));
  };
  $getRoot()
    .getChildren()
    .forEach((block) => readBlock(block));
  return formatRichText(lines);
};

const InputRules = () => {
  const [editor] = useLexicalComposerContext();
  useEffect(
    () =>
      mergeRegister(
        registerCaretLook(editor),
        // 저장하지 않는 서식은 단축키로도 켜지지 않는다
        editor.registerCommand(
          FORMAT_TEXT_COMMAND,
          (format) => {
            const selection = $getSelection();
            if ((format === 'bold' || format === 'underline') && $isRangeSelection(selection)) {
              selection.formatText(format);
              $markPicked();
            }
            return true;
          },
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
  return null;
};

interface RichTextEditorProps {
  /** 처음 값. 다른 글로 바꾸려면 key 를 바꾼다 */
  initialValue: string;
  onChange: (value: string) => void;
  label: string;
  placeholder: string;
  /** 처음 높이. PC 는 글이 길면 늘어난다 */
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
      nodes: [ListNode, ListItemNode, LinkNode],
      theme: {
        text: { bold: 'rt-bold', underline: 'rt-underline' },
        list: { ul: 'rt-bullet', ol: 'rt-number' },
        link: 'rt-link',
      },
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
          position: relative;
          display: flex;
          flex-direction: column;
          height: auto;
          min-height: ${height}px;
          padding: 0;
          line-height: 1.6;
          ${isMobile && 'font-size: var(--font_size_16);'}
          &:has([contenteditable]:focus-visible) {
            outline: 1px solid ${invalid ? ERROR : 'var(--color_06)'};
            outline-offset: -1px;
          }
          /* 키보드로 옮길 때만 굵게 (index.css 와 같다) */
          html[data-keyboard] &:has([contenteditable]:focus-visible) {
            outline-width: 2px;
          }
          .rt-bold {
            font-weight: var(--font_weight_bold);
          }
          .rt-underline {
            text-decoration: underline;
          }
          .rt-bullet,
          .rt-number {
            ${listCss}
          }
          .rt-bullet {
            list-style: disc;
          }
          .rt-number {
            list-style: decimal;
          }
          .rt-link {
            ${linkCss}
          }
          /* 이용자 화면처럼 링크는 늘 링크 색이다 */
          .rt-link * {
            color: inherit !important;
          }
          ::highlight(rt-link-target) {
            background-color: #cfe0f7;
          }
        `,
      ]}
    >
      <RichTextToolbar />
      <div
        css={css`
          position: relative;
          display: flex;
          flex: 1;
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
                flex: 1;
                min-width: 0;
                /* PC 는 글이 길면 20줄쯤, 가장 큰 말풍선 보기(586)와 같은 높이까지 늘어난다. 휴대폰은 쓰는 줄이 아래 [저장하기]에 가리지 않게 그대로 둔다 */
                max-height: ${isMobile ? height - 59 : 543}px;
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
    <InputRules />
    <HistoryPlugin />
    <ListPlugin />
    <OnChangePlugin
      ignoreSelectionChange
      // 색깔판을 움직인 것은 되돌리기만 합친다. 글은 마지막 색으로 나가야 한다
      ignoreHistoryMergeTagChange={false}
      onChange={(state) => state.read(() => onChange($toValue()))}
    />
  </LexicalComposer>
);

export default RichTextEditor;
