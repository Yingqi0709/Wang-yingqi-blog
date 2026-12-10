"use client";

import { useState } from 'react';
import { siteConfig } from '../siteConfig';

const MAX_LANES = 6;

function DanmakuLane({ messages, index, laneCount }: {
  messages: string[];
  index: number;
  laneCount: number;
}) {
  const [position, setPosition] = useState(0);
  const duration = 22 + index;
  const current = position % messages.length;

  return (
    <span
      aria-hidden="true"
      className="absolute left-0 whitespace-nowrap text-white/30 dark:text-white/10 font-bold text-lg tracking-wider select-none"
      style={{
        top: `${(index + 0.5) * 90 / laneCount}%`,
        animation: `danmaku-scroll ${duration}s linear -${(index + 0.5) * duration / laneCount}s infinite`,
      }}
      onAnimationIteration={() => setPosition(i => (i + 1) % messages.length)}
    >
      {messages[current]}
    </span>
  );
}

export default function DanmakuBackground() {
  const messages = siteConfig.danmakuList.map(text => text.trim()).filter(Boolean);
  const laneCount = Math.min(messages.length, MAX_LANES);
  const lanes = Array.from({ length: laneCount }, () => [] as string[]);
  messages.forEach((text, index) => lanes[index % laneCount].push(text));

  return (
    <div aria-hidden="true" className="fixed top-28 h-[30vh] left-0 right-0 overflow-hidden pointer-events-none z-0">
      {lanes.map((lane, index) => (
        <DanmakuLane key={index} messages={lane} index={index} laneCount={laneCount} />
      ))}
      <style>{`
        @keyframes danmaku-scroll {
          from { transform: translateX(100vw); }
          to { transform: translateX(-100%); }
        }
      `}</style>
    </div>
  );
}
