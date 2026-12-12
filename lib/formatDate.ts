/** 全站日期显示的统一实现，页面只需要 import，不再各写一份。 */

const dateTimeFormat = new Intl.DateTimeFormat('sv-SE', {
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Shanghai',
});

/** 首页/卡片用：2026.12.07 或 2026.12.07 21:30 */
export function formatUpdateTime(value: string): string {
  if (!value || value === '1970-01-01') return '刚刚更新';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const dayPart = `${date.getFullYear()}.${month}.${day}`;
  return hours === '00' && minutes === '00' ? dayPart : `${dayPart} ${hours}:${minutes}`;
}

/** 讨论页用：2026-12-07 14:54（已经是可读文本就直接返回） */
export function formatChatterDate(value: string | Date): string {
  if (typeof value === 'string' && !/^\d{4}-\d{2}-\d{2}T/.test(value)) return value;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? dateTimeFormat.format(date) : '';
}

/** 动态列表用：2026-12-07 14:54 */
export function formatDateTime(value: string | Date): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return typeof value === 'string' ? value : '';
  return dateTimeFormat.format(date);
}

/** 说说用：刚刚 / x 分钟前 / x 小时前 / 2026.04.25 */
export function timeAgo(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return '刚刚';
  if (seconds < 3600) return `${Math.floor(seconds / 60)} 分钟前`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} 小时前`;
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}.${month}.${day}`;
}
