'use client';

import { FC, useMemo } from 'react';
import DOMPurify from 'isomorphic-dompurify';

// A small Markdown renderer for the docs preview: headings, paragraphs,
// lists, quotes, code, rules, bold, italic and links. The text is escaped
// first and the result is sanitized, so a doc can never inject markup.
const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// Code spans and links become placeholders first, so the bold and italic
// rules never run inside them (a "_" in a URL or in target="_blank").
const inline = (value: string) => {
  const held: string[] = [];
  const hold = (html: string) => {
    held.push(html);
    return `\u0000${held.length - 1}\u0000`;
  };
  return escapeHtml(value)
    .replace(/`([^`]+)`/g, (_, code) => hold(`<code>${code}</code>`))
    .replace(
      /\[([^\]]+)\]\(((?:https?:\/\/|mailto:)[^\s)]+)\)/g,
      (_, text, url) =>
        hold(
          `<a href="${url}" target="_blank" rel="noopener noreferrer">${text}</a>`
        )
    )
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/__([^_]+)__/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
    .replace(/(^|[^\w])_([^_\s][^_]*)_(?=[^\w]|$)/g, '$1<em>$2</em>')
    .replace(/\u0000(\d+)\u0000/g, (_, i) => held[+i]);
};

export const markdownToHtml = (markdown: string) => {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];
  let paragraph: string[] = [];
  let list: { type: 'ul' | 'ol'; items: string[] } | null = null;
  let quote: string[] = [];
  let code: string[] | null = null;

  const flush = () => {
    if (paragraph.length) {
      out.push(`<p>${paragraph.map(inline).join('<br />')}</p>`);
      paragraph = [];
    }
    if (list) {
      out.push(
        `<${list.type}>${list.items
          .map((item) => `<li>${inline(item)}</li>`)
          .join('')}</${list.type}>`
      );
      list = null;
    }
    if (quote.length) {
      out.push(`<blockquote>${quote.map(inline).join('<br />')}</blockquote>`);
      quote = [];
    }
  };

  for (const line of lines) {
    if (code) {
      if (/^```/.test(line.trim())) {
        out.push(`<pre><code>${escapeHtml(code.join('\n'))}</code></pre>`);
        code = null;
      } else {
        code.push(line);
      }
      continue;
    }

    const trimmed = line.trim();
    if (/^```/.test(trimmed)) {
      flush();
      code = [];
      continue;
    }
    if (!trimmed) {
      flush();
      continue;
    }

    const heading = trimmed.match(/^(#{1,4})\s+(.*)$/);
    if (heading) {
      flush();
      const level = heading[1].length;
      out.push(`<h${level}>${inline(heading[2])}</h${level}>`);
      continue;
    }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      flush();
      out.push('<hr />');
      continue;
    }
    const quoteLine = trimmed.match(/^>\s?(.*)$/);
    if (quoteLine) {
      if (!quote.length) {
        flush();
      }
      quote.push(quoteLine[1]);
      continue;
    }
    const bullet = trimmed.match(/^[-*+]\s+(.*)$/);
    const numbered = trimmed.match(/^\d+[.)]\s+(.*)$/);
    if (bullet || numbered) {
      const type = bullet ? 'ul' : 'ol';
      if (!list || list.type !== type) {
        flush();
        list = { type, items: [] };
      }
      list.items.push((bullet || numbered)![1]);
      continue;
    }
    if (list || quote.length) {
      flush();
    }
    paragraph.push(trimmed);
  }

  if (code) {
    out.push(`<pre><code>${escapeHtml(code.join('\n'))}</code></pre>`);
  }
  flush();

  return DOMPurify.sanitize(out.join(''), { ADD_ATTR: ['target'] });
};

export const MarkdownPreview: FC<{ content: string }> = ({ content }) => {
  const html = useMemo(() => markdownToHtml(content), [content]);
  return (
    <div
      className="text-[14px] leading-[1.6] break-words [&_h1]:text-[24px] [&_h1]:font-[600] [&_h1]:mt-[24px] [&_h1]:mb-[8px] [&_h2]:text-[19px] [&_h2]:font-[600] [&_h2]:mt-[20px] [&_h2]:mb-[6px] [&_h3]:text-[16px] [&_h3]:font-[600] [&_h3]:mt-[16px] [&_h3]:mb-[4px] [&_h4]:font-[600] [&_h4]:mt-[12px] [&_p]:my-[8px] [&_ul]:list-disc [&_ul]:ps-[22px] [&_ul]:my-[8px] [&_ol]:list-decimal [&_ol]:ps-[22px] [&_ol]:my-[8px] [&_li]:my-[2px] [&_blockquote]:border-s-[3px] [&_blockquote]:border-btnPrimary [&_blockquote]:ps-[12px] [&_blockquote]:my-[8px] [&_blockquote]:text-textItemBlur [&_code]:bg-newBgColorInner [&_code]:rounded-[4px] [&_code]:px-[4px] [&_pre]:bg-newBgColorInner [&_pre]:rounded-[8px] [&_pre]:p-[12px] [&_pre]:my-[8px] [&_pre]:overflow-x-auto [&_hr]:my-[16px] [&_hr]:border-newTableBorder [&_a]:underline [&_a]:text-btnPrimary [&>*:first-child]:mt-0"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};
