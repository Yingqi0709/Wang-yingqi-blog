"use client";

import Image from 'next/image';
import { useTheme } from './ThemeProvider';

// 这里的 export default 非常关键！没有 default 就会报你那个错误
export default function ThemeToggleBlock() {
  const { isDark, toggleTheme } = useTheme();

  return (
    <div
      onClick={toggleTheme}
      // 【核心修复】：移除了定高限制 (h-[180px] md:h-auto)，换成了统一的 h-full w-full
      className={`h-full w-full rounded-3xl backdrop-blur-md border shadow-xl p-6 flex flex-col justify-center items-center transition-all duration-500 hover:scale-[1.05] cursor-pointer group relative overflow-hidden
        ${isDark ? 'bg-slate-800/40 border-slate-600/50' : 'bg-white/40 border-white/60'}
      `}
    >
       <div className="relative w-20 h-20 rounded-full overflow-hidden mb-3 shadow-inner flex-shrink-0">
          <Image src="/images/theme-day.jpg" alt="" fill sizes="80px" className="object-cover" />
          <Image src="/images/theme-night.jpg" alt="" fill sizes="80px" className={`object-cover transition-opacity duration-500 motion-reduce:transition-none ${isDark ? 'opacity-100' : 'opacity-0'}`} />
       </div>
       <div className="text-center z-10 mt-auto">
           <h3 className={`text-xl font-bold transition-colors duration-500 ${isDark ? 'text-white' : 'text-slate-800'}`}>
             {isDark ? '夜间模式' : '日间模式'}
           </h3>
           <p className={`text-sm font-medium mt-1 transition-colors duration-500 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
             {isDark ? '流萤飞舞的深空' : '落樱漫舞的清晨'}
           </p>
       </div>
    </div>
  );
}
