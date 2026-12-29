// 편집기의 링크 칸: 고른 글자 아래에 뜬다. 스크롤되는 글 칸 밖에 두어 잘리지 않는다
import { css } from '@emotion/react';
import { $createLinkNode, $isLinkNode, $toggleLink, LinkNode } from '@lexical/link';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import {
  $createTextNode,
  $getNodeByKey,
  $getSelection,
  $isElementNode,
  $isRangeSelection,
  $isTextNode,
  $nodesOfType,
  $setSelection,
  LexicalNode,
  PointType,
  RangeSelection,
} from 'lexical';
import { KeyboardEvent, ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { isMobile } from 'react-device-detect';
import { flushSync } from 'react-dom';
import { useVisualViewport } from '../../hooks/useVisualViewport';
import { isLinkUrl, MAX_LINK_URL, MAX_LINKS } from '../../utils/richText';
import CommunityDialog from '../community/CommunityDialog';
import { ERROR } from './adminStyles';
import { guideButtonCss, guideInputCss } from './guideStyles';

const HIGHLIGHT = 'rt-link-target';
// 지금 TypeScript 는 이 브라우저 기능을 모른다
declare global {
  interface Window {
    Highlight?: new (range: Range) => object;
  }
}
const { highlights } = CSS as unknown as { highlights?: Map<string, object> };

/** 커서가 든 링크. 링크 바로 뒤의 커서도 그 링크로 본다 */
export const $selectedLink = ({ anchor, focus }: RangeSelection) => {
  const $linkOf = (point: PointType) => {
    const node: LexicalNode = point.getNode();
    const before = $isTextNode(node)
      ? point.offset === 0 && node.getPreviousSibling()
      : $isElementNode(node) && node.getChildAtIndex(point.offset - 1);
    return [node, node.getParent(), anchor.is(focus) && before].find(
      (found) => found && $isLinkNode(found),
    ) as LinkNode | undefined;
  };
  const link = $linkOf(anchor);
  return link?.is($linkOf(focus)) ? link : null;
};

interface EditorSheetProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** 휴대폰: 아래에서 올라오는 창. 키보드 바로 위에 놓는다 */
export const EditorSheet = ({ title, onClose, children }: EditorSheetProps) => {
  const { height, covered } = useVisualViewport();
  useLayoutEffect(() => {
    if (document.activeElement instanceof HTMLInputElement)
      document.activeElement.scrollIntoView({ block: 'nearest' });
  }, [height]);
  return (
    <CommunityDialog
      title={title}
      onClose={onClose}
      css={css`
        max-height: ${height * 0.92}px;
        margin-bottom: ${covered}px;
        overscroll-behavior: contain;
      `}
    >
      {children}
    </CommunityDialog>
  );
};

const LinkPopover = ({ onClose }: { onClose: () => void }) => {
  const [editor] = useLexicalComposerContext();
  // 여는 순간의 자리와 글자. 칸에 적는 동안에도 여기에 넣는다
  const [target] = useState(() =>
    editor.getEditorState().read(() => {
      const selection = $getSelection();
      if (!$isRangeSelection(selection)) return { selection: null, text: '', url: '' };
      const link = $selectedLink(selection);
      return {
        selection: selection.clone(),
        linkKey: link?.getKey(),
        anchorKey: selection.anchor.key,
        text: (link ?? selection).getTextContent().replace(/\n+/g, ' '),
        url: link?.getURL() ?? '',
      };
    }),
  );
  // 칸으로 초점이 옮겨 가면 고른 자리를 다시 알 수 없어 열 때 적어 둔다
  const [range] = useState(() => {
    const linkElement = target.linkKey && editor.getElementByKey(target.linkKey);
    const picked = getSelection();
    const found =
      !linkElement && picked?.rangeCount
        ? picked.getRangeAt(0).cloneRange()
        : document.createRange();
    if (linkElement) found.selectNodeContents(linkElement);
    return found;
  });
  const [text, setText] = useState(target.text);
  const [url, setUrl] = useState(target.url);
  const [error, setError] = useState('');
  const boxRef = useRef<HTMLDivElement>(null);
  const urlRef = useRef<HTMLInputElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useLayoutEffect(() => {
    const box = boxRef.current!;
    // 칸에 적는 동안 고른 글자가 풀려 보이지 않게 한다. 지원하지 않는 브라우저에서는 표시만 없다
    highlights?.set(HIGHLIGHT, new window.Highlight!(range));
    const focusFirst = () =>
      (target.text ? urlRef.current : box.querySelector('input'))?.focus({ preventScroll: true });
    // 휴대폰의 창은 놓는 자리와 바깥 누르기를 창이 맡는다
    if (isMobile) {
      focusFirst();
      return () => void highlights?.delete(HIGHLIGHT);
    }
    const editorBox = box.offsetParent!.getBoundingClientRect();
    let place = range.getBoundingClientRect();
    // 빈 줄의 커서는 크기가 없어 줄의 자리를 쓴다
    const anchor = target.anchorKey && editor.getElementByKey(target.anchorKey);
    if (!place.height && anchor) place = anchor.getBoundingClientRect();
    const bottom = Math.min(place.bottom, editorBox.bottom);
    const below = bottom + 6 + box.offsetHeight <= window.innerHeight;
    box.style.top = `${(below ? bottom + 6 : place.top - 6 - box.offsetHeight) - editorBox.top}px`;
    focusFirst();

    const onDown = (e: PointerEvent) =>
      !box.contains(e.target as Node) &&
      // 링크 버튼은 스스로 닫는다
      !(e.target as Element).closest?.('[aria-label="글자 서식"]') &&
      closeRef.current();
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      highlights?.delete(HIGHLIGHT);
    };
  }, [editor, target, range]);

  useEffect(() => setError(''), [url]);

  const finish = (change: () => void) => {
    // 휴대폰의 창은 먼저 닫아야 글 칸에 초점이 간다
    if (isMobile) flushSync(onClose);
    editor.update(() => {
      $setSelection(target.selection?.clone() ?? null);
      change();
    });
    if (!isMobile) onClose();
    editor.focus();
  };
  /** 휴대폰의 [닫기]·바깥·뒤로 가기: 고른 자리로 돌아간다 */
  const cancel = () => finish(() => {});

  const $link = () => {
    const node = target.linkKey ? $getNodeByKey(target.linkKey) : null;
    return $isLinkNode(node) ? node : null;
  };

  const apply = () => {
    const typed = url.trim();
    // www.meoku.info 처럼 앞을 빼고 적는 일이 많다
    const full = /^[a-z][a-z0-9+.-]*:/i.test(typed) ? typed : `https://${typed}`;
    if (!typed || !isLinkUrl(full)) {
      setError(
        full.length > MAX_LINK_URL
          ? `주소는 ${MAX_LINK_URL}자까지 넣을 수 있어요.`
          : '주소를 다시 확인해 주세요.',
      );
      urlRef.current?.focus();
      return;
    }
    const count = editor.getEditorState().read(() => $nodesOfType(LinkNode).length, { editor });
    if (!target.linkKey && count >= MAX_LINKS) {
      setError(`링크는 ${MAX_LINKS}개까지 넣을 수 있어요.`);
      return;
    }
    const name = text.trim() || full;
    finish(() => {
      const link = $link();
      if (link) {
        link.setURL(full);
        if (name !== target.text) {
          const [first, ...rest] = link.getChildren();
          if ($isTextNode(first)) first.setTextContent(name);
          rest.forEach((node) => node.remove());
        }
        link.selectEnd();
        return;
      }
      const selection = $getSelection();
      if (!$isRangeSelection(selection)) return;
      if (target.text && name === target.text.trim()) {
        $toggleLink(full);
        return;
      }
      const label = $createTextNode(name);
      label.setFormat(selection.format);
      label.setStyle(selection.style);
      selection.insertNodes([$createLinkNode(full).append(label)]);
    });
  };

  const unlink = () =>
    finish(() => {
      const link = $link();
      if (!link) return;
      link.selectEnd();
      link.getChildren().forEach((node) => link.insertBefore(node));
      link.remove();
    });

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      // 막지 않으면 미리보기의 고치는 칸까지 닫힌다
      e.stopPropagation();
      onClose();
      editor.focus();
    } else if (e.key === 'Enter' && e.target instanceof HTMLInputElement) {
      e.preventDefault();
      // 한글을 다 쓰기 전의 Enter 는 글자를 끝내는 것이다
      if (!e.nativeEvent.isComposing) apply();
    }
  };

  const field = (name: string, value: string, set: (value: string) => void, isUrl = false) => (
    <label
      css={css`
        display: flex;
        align-items: center;
        gap: 12px;
        font-weight: var(--font_weight_bold);
        white-space: nowrap;
      `}
    >
      {name}
      <input
        ref={isUrl ? urlRef : undefined}
        value={value}
        onChange={(e) => set(e.target.value)}
        inputMode={isUrl ? 'url' : undefined}
        autoComplete="off"
        placeholder={isUrl ? 'https://' : undefined}
        aria-invalid={isUrl && Boolean(error)}
        aria-describedby={isUrl ? 'rt-link-error' : undefined}
        css={[
          guideInputCss(isUrl && Boolean(error)),
          css`
            height: ${isMobile ? 48 : 40}px;
            font-size: ${isMobile ? 16 : 14}px;
          `,
        ]}
      />
    </label>
  );

  const box = (
    <div
      ref={boxRef}
      role={isMobile ? undefined : 'dialog'}
      aria-label={isMobile ? undefined : '링크'}
      onKeyDown={onKeyDown}
      css={[
        css`
          position: absolute;
          z-index: 2;
          left: 14px;
          box-sizing: border-box;
          display: flex;
          flex-direction: column;
          gap: 8px;
          width: 320px;
          padding: 12px;
          border: 1px solid var(--color_03);
          border-radius: 10px;
          background: var(--background_color_02);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
          font-size: var(--font_size_14);
          line-height: 20px;
          color: var(--color_05);
        `,
        isMobile &&
          css`
            position: static;
            width: auto;
            margin-top: 16px;
            padding: 0;
            border: 0;
            box-shadow: none;
          `,
      ]}
    >
      {field('글자', text, setText)}
      {field('주소', url, setUrl, true)}
      <div
        id="rt-link-error"
        role="alert"
        css={css`
          color: ${ERROR};
          &:empty {
            display: none;
          }
        `}
      >
        {error}
      </div>
      <div
        css={css`
          display: flex;
          justify-content: space-between;
          flex-direction: row-reverse;
          gap: 8px;
          button {
            height: ${isMobile ? 48 : 40}px;
            padding: 0 14px;
          }
        `}
      >
        <button type="button" onClick={apply} css={guideButtonCss()}>
          {target.linkKey ? '고치기' : '넣기'}
        </button>
        {target.linkKey && (
          <button
            type="button"
            onClick={unlink}
            css={[
              guideButtonCss(),
              css`
                margin-right: auto;
              `,
            ]}
          >
            링크 빼기
          </button>
        )}
        {isMobile && (
          <button type="button" onClick={cancel} css={guideButtonCss()}>
            닫기
          </button>
        )}
      </div>
    </div>
  );

  return isMobile ? (
    <EditorSheet title="링크" onClose={cancel}>
      {box}
    </EditorSheet>
  ) : (
    box
  );
};

export default LinkPopover;
