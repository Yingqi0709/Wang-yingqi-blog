import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';

export type MarkdownFile = {
  slug: string;
  /** YAML 元数据没有固定 schema，这里接受任意字段，由各页面按需读取。 */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: Record<string, any>;
  content: string;
  /** 相对项目根目录的路径，便于排查问题 */
  file: string;
};

function readDir(dirName: string): MarkdownFile[] {
  const dir = path.join(process.cwd(), dirName);
  let names: string[];
  try {
    names = fs.readdirSync(dir).filter((name) => name.endsWith('.md'));
  } catch {
    return [];
  }
  return names.map((name) => {
    const file = path.join(dir, name);
    const { data, content } = matter(fs.readFileSync(file, 'utf8'));
    return { slug: name.replace(/\.md$/, ''), data, content, file: path.join(dirName, name) };
  });
}

/** 读取一个目录下的全部 Markdown（目录不存在时返回空数组）。 */
export function readMarkdownDir(dirName: string): MarkdownFile[] {
  return readDir(dirName);
}

/** 读取多个目录并合并，按 slug 去重（后面的同名文件不覆盖前面的）。 */
export function readMarkdownDirs(dirNames: string[]): MarkdownFile[] {
  const bySlug = new Map<string, MarkdownFile>();
  for (const file of dirNames.flatMap(readDir)) {
    if (!bySlug.has(file.slug)) bySlug.set(file.slug, file);
  }
  return [...bySlug.values()];
}
