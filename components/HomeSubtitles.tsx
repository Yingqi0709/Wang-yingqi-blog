'use client';

import { useEffect, useState } from 'react';
import { homeQuotes } from '../data/homeQuotes';
import styles from './HomeSubtitles.module.css';

export default function HomeSubtitles() {
  const [frame, setFrame] = useState({ index: 0, length: 1 });

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let index = 0;
    let length = 1;
    let erasing = false;
    let timer: number;

    function display() {
      window.clearTimeout(timer);
      const line = homeQuotes[index];
      if (motion.matches) length = line.length;
      setFrame({ index, length });

      if (document.hidden) return;
      let delay = erasing ? 55 : 115;
      if (length === line.length) delay = motion.matches ? 7000 : 1900;
      if (length === 0) delay = 260;
      timer = window.setTimeout(() => {
        if (motion.matches || length === 0) {
          index = (index + 1) % homeQuotes.length;
          length = 1;
          erasing = false;
        } else {
          if (length === line.length) erasing = true;
          length += erasing ? -1 : 1;
        }
        display();
      }, delay);
    }

    display();
    document.addEventListener('visibilitychange', display);
    motion.addEventListener('change', display);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', display);
      motion.removeEventListener('change', display);
    };
  }, []);

  const line = homeQuotes[frame.index];
  return (
    <div className={styles.stage}>
      <p className="sr-only">{line}</p>
      <p className={styles.subtitle} aria-hidden="true">
        <span className={styles.text}>{line.slice(0, frame.length)}<span className={styles.caret} /></span>
      </p>
    </div>
  );
}
