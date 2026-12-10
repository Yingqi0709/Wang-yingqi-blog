import type { Friend } from '@/lib/friendLinks';

export default function FriendFields({ friend }: { friend?: Friend }) {
  const fields = [
    { name: 'name', label: '站点名称', max: 50, placeholder: '你的博客叫什么？' },
    { name: 'url', label: '站点网址', max: 2048, placeholder: 'https://…' },
    { name: 'description', label: '一句话简介', max: 160, placeholder: '你平时记录些什么？' },
    { name: 'avatar', label: '头像链接（选填）', max: 2048, placeholder: 'https://…' },
  ] as const;
  return <div className="grid gap-4 text-left sm:grid-cols-2">
    {fields.map(field => <label key={field.name} className="grid gap-1.5 text-sm font-bold">
      {field.label}
      <input name={field.name} type={field.name === 'url' || field.name === 'avatar' ? 'url' : 'text'}
        required={field.name !== 'avatar'} maxLength={field.max} defaultValue={friend?.[field.name]} placeholder={field.placeholder}
        className="min-w-0 rounded-xl border border-slate-300/70 bg-white/55 px-3 py-2.5 font-normal outline-offset-2 focus-visible:outline-indigo-500 dark:border-white/20 dark:bg-slate-950/35" />
    </label>)}
  </div>;
}
