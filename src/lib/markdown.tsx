import { memo } from 'react';
import Markdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeHighlight from 'rehype-highlight';
import 'katex/dist/katex.min.css';
import 'katex/contrib/mhchem';

export const ALERT_TITLES: Record<string, string> = {
  NOTE: 'Nota',
  ABSTRACT: 'Resumo',
  SUMMARY: 'Resumo',
  INFO: 'Informação',
  TODO: 'A Fazer',
  TIP: 'Dica',
  HINT: 'Dica',
  SUCCESS: 'Sucesso',
  CHECK: 'Sucesso',
  DONE: 'Sucesso',
  QUESTION: 'Pergunta',
  HELP: 'Pergunta',
  FAQ: 'Pergunta',
  WARNING: 'Atenção',
  CAUTION: 'Cuidado',
  ATTENTION: 'Atenção',
  FAILURE: 'Falha',
  FAIL: 'Falha',
  MISSING: 'Falha',
  DANGER: 'Perigo',
  ERROR: 'Perigo',
  BUG: 'Bug',
  EXAMPLE: 'Exemplo',
  QUOTE: 'Citação',
  CITE: 'Citação',
  IMPORTANT: 'Importante',
};

/* eslint-disable @typescript-eslint/no-explicit-any */
/** Remark plugin for GitHub / Obsidian style alerts: `> [!NOTE]`, `> [!TIP]`, ... */
function remarkAlerts() {
  return (tree: any) => {
    const walk = (node: any) => {
      if (node.type === 'blockquote') {
        const first = node.children?.[0];
        const text = first?.type === 'paragraph' ? first.children?.[0] : null;
        const m = text?.type === 'text' ? /^\[!([a-zA-Z_-]+)\](?:[ \t]+([^\n\r]+))?[ \t]*\n?/i.exec(text.value) : null;
        if (m) {
          const kind = m[1].toUpperCase();
          const customTitle = m[2]?.trim();
          const displayTitle = customTitle || ALERT_TITLES[kind] || kind;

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
            children: [{ type: 'text', value: displayTitle }],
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

import { Component, type ErrorInfo } from 'react';

class MarkdownErrorBoundary extends Component<{ children: React.ReactNode; rawText: string }, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _errorInfo: ErrorInfo) {
    // Graceful error recovery during live typing
  }

  componentDidUpdate(prevProps: { rawText: string }) {
    if (prevProps.rawText !== this.props.rawText && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="md md-raw-fallback" style={{ whiteSpace: 'pre-wrap', fontFamily: 'monospace', opacity: 0.8 }}>
          {this.props.rawText}
        </div>
      );
    }
    return this.props.children;
  }
}

export function prepareLiveMarkdown(raw: string): string {
  let s = raw;
  // If unmatched $$, close it for preview
  const doubleCount = (s.match(/\$\$/g) || []).length;
  if (doubleCount % 2 === 1) {
    s += '\n$$';
  } else {
    // If unmatched single $, close it for preview
    const singleMatches = s.match(/(^|[^\\])\$/g) || [];
    if (singleMatches.length % 2 === 1) {
      s += '$';
    }
  }
  return s;
}

export const MarkdownView = memo(function MarkdownView({ text, live = false }: { text: string; live?: boolean }) {
  const renderedText = live ? prepareLiveMarkdown(text) : text;
  return (
    <div className="md">
      <MarkdownErrorBoundary rawText={renderedText}>
        <Markdown remarkPlugins={remarkPlugins} rehypePlugins={rehypePlugins} components={components}>
          {renderedText}
        </Markdown>
      </MarkdownErrorBoundary>
    </div>
  );
});

