import { memo } from 'react';
import Markdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeHighlight from 'rehype-highlight';
import 'katex/dist/katex.min.css';

const ALERT_TITLES: Record<string, string> = {
  NOTE: 'Nota',
  TIP: 'Dica',
  IMPORTANT: 'Importante',
  WARNING: 'Atenção',
  CAUTION: 'Cuidado',
};

/* eslint-disable @typescript-eslint/no-explicit-any */
/** Remark plugin for GitHub-style alerts: `> [!NOTE]`, `> [!WARNING]`, ... */
function remarkAlerts() {
  return (tree: any) => {
    const walk = (node: any) => {
      if (node.type === 'blockquote') {
        const first = node.children?.[0];
        const text = first?.type === 'paragraph' ? first.children?.[0] : null;
        const m = text?.type === 'text' ? /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*\n?/i.exec(text.value) : null;
        if (m) {
          const kind = m[1].toUpperCase();
          text.value = text.value.slice(m[0].length);
          if (!text.value) {
            first.children.shift();
            if (first.children[0]?.type === 'break') first.children.shift();
          }
          if (!first.children.length) node.children.shift();
          node.data = {
            hName: 'div',
            hProperties: { className: ['md-alert', `md-alert-${kind.toLowerCase()}`] },
          };
          node.children.unshift({
            type: 'paragraph',
            data: { hProperties: { className: ['md-alert-title'] } },
            children: [{ type: 'text', value: ALERT_TITLES[kind] }],
          });
        }
      }
      node.children?.forEach(walk);
    };
    walk(tree);
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

const components: Components = {
  a: ({ node: _node, ...props }) => <a {...props} target="_blank" rel="noreferrer noopener" />,
};

const remarkPlugins = [remarkGfm, remarkMath, remarkAlerts];
const rehypePlugins = [
  [rehypeKatex, { output: 'html', strict: false, throwOnError: false }],
  [rehypeHighlight, { detect: true, ignoreMissing: true }],
] as never;

export const MarkdownView = memo(function MarkdownView({ text }: { text: string }) {
  return (
    <div className="md">
      <Markdown remarkPlugins={remarkPlugins} rehypePlugins={rehypePlugins} components={components}>
        {text}
      </Markdown>
    </div>
  );
});

