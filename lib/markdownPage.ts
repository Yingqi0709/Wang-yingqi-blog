import { renderMarkdown } from './renderMarkdown.mjs';

export type TocItem = { level: number; text: string; id: string };

export type PrepareOptions = {
  /** 没有写语言的代码块补上这个语言，例如 'cpp'。不传就交给 rehype-highlight 自动识别。 */
  defaultLanguage?: string;
  /** 去掉零宽字符（从网页复制正文时经常带进来）。默认开启。 */
  dropZeroWidth?: boolean;
};

/** 给没有语言标记的起始围栏补上语言；结束围栏绝不改动。 */
function withDefaultLanguage(block: string, language: string) {
  const firstBreak = block.indexOf('\n');
  const opening = firstBreak === -1 ? block : block.slice(0, firstBreak);
  const rest = firstBreak === -1 ? '' : block.slice(firstBreak);
  const fence = /^( {0,3})(`{3,}|~{3,})[ \t]*$/.exec(opening);
  return fence ? fence[1] + fence[2] + language + rest : block;
}

/**
 * Markdown 正文在解析前的统一清洗，三个内容页共用：
 * 1. 统一换行符、去掉零宽字符和纯空格行；
 * 2. 修 "1.百度" 这种缺空格的数字列表；
 * 3. 代码块原样保护，正文里 3 个以上连续换行换成真实 <br>，让空行真的空出来。
 */
export function prepareMarkdown(content: string, options: PrepareOptions = {}): string {
  const { defaultLanguage, dropZeroWidth = true } = options;
  let text = content.replace(/\r\n/g, '\n');
  if (dropZeroWidth) text = text.replace(/[\u200B-\u200D\uFEFF]/g, '');
  text = text.replace(/^[ \t]+$/gm, '');
  text = text.replace(/^(\s*\d+)\.([^ \n])/gm, '$1. $2');

  return text
    .split(/(```[\s\S]*?```|~~~[\s\S]*?~~~)/g)
    .map((block, index) => {
      if (index % 2 === 1) return defaultLanguage ? withDefaultLanguage(block, defaultLanguage) : block;
      return block.replace(/\n{3,}/g, (match) => {
        const brCount = match.length - 2;
        return '\n\n' + '<br>'.repeat(brCount) + '\n\n';
      });
    })
    .join('');
}

/** 提取 h1~h3 作为目录；代码块里的 "# 注释" 不算标题。 */
export function extractToc(content: string): TocItem[] {
  const toc: TocItem[] = [];
  let fence: { marker: string; length: number } | null = null;
  for (const line of content.split(/\r?\n/)) {
    const delimiter = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (delimiter) {
      const marker = delimiter[1][0];
      if (!fence) {
        if (marker !== '`' || !delimiter[2].includes('`')) {
          fence = { marker, length: delimiter[1].length };
          continue;
        }
      } else if (marker === fence.marker && delimiter[1].length >= fence.length && !delimiter[2].trim()) {
        fence = null;
        continue;
      }
    }
    if (fence) continue;
    const match = line.match(/^(#{1,3})\s+(.+)$/);
    if (match) {
      const text = match[2].trim();
      toc.push({ level: match[1].length, text, id: text.toLowerCase().replace(/\s+/g, '-') });
    }
  }
  return toc;
}

/** 清洗 + 渲染一步到位，供文章 / 关于 / 讨论详情三个页面使用。 */
export async function renderMarkdownPage(content: string, options: PrepareOptions = {}) {
  const prepared = prepareMarkdown(content, options);
  const html = (await renderMarkdown(prepared)).toString();
  return { html, toc: extractToc(prepared) };
}
