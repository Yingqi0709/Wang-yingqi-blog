"use client";

import { createContext, useContext, useState, useRef, useEffect, ReactNode } from 'react';
import { siteConfig } from '../siteConfig';

// 【增强版 LRC 歌词解析】
function parseLrc(lrcText: string) {
  if (!lrcText || lrcText.length > 30000) return [];

  const lines = lrcText.split(/\r?\n/);
  const result = [];

  for (const line of lines) {
    const matches = [...line.matchAll(/\[(\d{2,}):(\d{2})(?:\.(\d{2,3}))?\]/g)];
    if (matches.length > 0) {
      const text = line.replace(/\[\d{2,}:\d{2}(?:\.\d{2,3})?\]/g, '').trim();

      // 剔除控制字符
      const cleanText = text.replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200D\uFEFF]/g, "");

      if (cleanText) {
        for (const match of matches) {
          const min = parseInt(match[1]);
          const sec = parseInt(match[2]);
          const ms = match[3] ? parseInt(match[3]) : 0;
          const divisor = match[3] && match[3].length === 3 ? 1000 : 100;
          const time = min * 60 + sec + ms / divisor;
          result.push({ time, text: cleanText });
        }
      }
    }
  }
  return result.sort((a, b) => a.time - b.time);
}

type PlayMode = 'loop' | 'single' | 'random';

interface Song {
  id: string;
  title: string;
  artist: string;
  cover: string;
  src: string;
  lyrics: ReturnType<typeof parseLrc>;
}

interface SongResponse {
  id: string;
  name?: string;
  artist?: string;
  author?: string;
  cover?: string;
  pic?: string;
  url?: string;
  lrc?: string;
  error?: string;
}

interface MusicContextType {
  playlist: Song[];
  currentIndex: number;
  currentSong?: Song;
  isPlaying: boolean;
  progress: number;
  currentTime: number;
  duration: number;
  currentLyric: string;
  isLoading: boolean;
  loadError: string;
  playbackError: string;
  retryPlaylist: () => void;
  volume: number;
  isMuted: boolean;
  playMode: PlayMode;

  togglePlay: () => void;
  nextSong: () => void;
  prevSong: () => void;
  handleSeek: (value: number | React.ChangeEvent<HTMLInputElement>) => void;
  playSong: (index: number) => void;
  setVolume: (value: number) => void;
  toggleMute: () => void;
  togglePlayMode: () => void;
}

const MusicContext = createContext<MusicContextType | null>(null);

export function MusicProvider({ children }: { children: ReactNode }) {
  const [playlist, setPlaylist] = useState<Song[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isLoading, setIsLoading] = useState(Boolean(siteConfig.cloudMusicIds?.length));
  const [loadError, setLoadError] = useState(isLoading ? '' : '歌单里还没有歌曲。');
  const [playbackError, setPlaybackError] = useState('');
  const [playlistAttempt, setPlaylistAttempt] = useState(0);
  const [volume, setVolumeState] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playMode, setPlayMode] = useState<PlayMode>('loop');
  const audioRef = useRef<HTMLAudioElement>(null);
  const playAttempt = useRef(0);

  const retryPlaylist = () => {
    if (!siteConfig.cloudMusicIds?.length) return;
    setLoadError('');
    setIsLoading(true);
    setPlaylistAttempt(attempt => attempt + 1);
  };

  useEffect(() => {
    if (!siteConfig.cloudMusicIds?.length) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20000);
    let disposed = false;

    async function loadPlaylist() {
      try {
        const res = await fetch(`/api/music?ids=${siteConfig.cloudMusicIds.join(',')}`, {
          signal: controller.signal,
          cache: 'no-store',
        });
        if (!res.ok) throw new Error();
        const results = await res.json();
        if (!Array.isArray(results)) throw new Error();

        const songs = results.flatMap((item: SongResponse | null): Song[] => {
          if (!item?.id || !item.url || item.error) return [];
          return [{
            id: item.id,
            title: item.name || '未知歌曲',
            artist: item.artist || item.author || '未知歌手',
            cover: item.cover || item.pic || 'https://bu.dusays.com/2026/03/24/69c24230a5ff8.jpg',
            src: item.url,
            lyrics: parseLrc(item.lrc || ''),
          }];
        });
        if (disposed) return;
        if (!songs.length) {
          setLoadError(results.length && results.every(song => song?.error === 'not_found')
            ? '歌单中的歌曲在网易云音乐上均未找到。'
            : '暂时无法读取歌单，请稍后重试。');
          return;
        }

        setCurrentIndex(0);
        setPlaylist(songs);
        if (audioRef.current) audioRef.current.src = songs[0].src;
      } catch {
        if (!disposed) setLoadError('暂时无法读取歌单，请稍后重试。');
      } finally {
        window.clearTimeout(timeout);
        if (!disposed) setIsLoading(false);
      }
    }

    loadPlaylist();
    return () => {
      disposed = true;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [playlistAttempt]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  const currentSong = playlist[currentIndex];
  const currentLyric = currentSong?.lyrics.findLast(line => line.time <= currentTime)?.text
    || currentSong?.lyrics[0]?.text || '♪ 纯享音乐 ♪';
  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;
  const mediaError = '这首歌暂时无法播放，可以重试或换一首。';

  const startPlayback = (audio: HTMLAudioElement) => {
    const attempt = ++playAttempt.current;
    setPlaybackError('');
    if (audio.error) audio.load();
    audio.play().catch((error: DOMException) => {
      if (playAttempt.current !== attempt || error.name === 'AbortError') return;
      setIsPlaying(false);
      setPlaybackError(error.name === 'NotAllowedError' ? '浏览器已暂停播放，请再点一次播放。' : mediaError);
    });
  };

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio || !currentSong) return;
    if (audio.paused) {
      startPlayback(audio);
    } else {
      ++playAttempt.current;
      audio.pause();
    }
  };

  const selectTrack = (index: number, shouldPlay: boolean) => {
    const song = playlist[index];
    const audio = audioRef.current;
    if (!song || !audio) return;

    if (index !== currentIndex) {
      ++playAttempt.current;
      setPlaybackError('');
      setCurrentTime(0);
      setDuration(0);
      setIsPlaying(false);
      setCurrentIndex(index);
      // 在点击事件内切换音源并调用 play，保留浏览器的播放许可。
      audio.src = song.src;
    }
    if (shouldPlay) startPlayback(audio);
  };

  const playSong = (index: number) => selectTrack(index, true);

  const stepTrack = (step: number, shouldPlay: boolean) => {
    const length = playlist.length;
    if (!length) return;
    const offset = playMode === 'random' && length > 1 ? 1 + Math.floor(Math.random() * (length - 1)) : step;
    selectTrack((currentIndex + offset + length) % length, shouldPlay);
  };

  const nextSong = () => stepTrack(1, audioRef.current?.paused === false);
  const prevSong = () => stepTrack(-1, audioRef.current?.paused === false);

  const handleEnded = () => {
    if (playMode === 'single' || playlist.length === 1) {
      const audio = audioRef.current;
      if (audio) {
        audio.currentTime = 0;
        startPlayback(audio);
      }
    } else {
      stepTrack(1, true);
    }
  };

  const handleTimeUpdate = () => {
    const audio = audioRef.current;
    if (!audio) return;
    setCurrentTime(audio.currentTime);
    setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
  };

  const handleSeek = (value: number | React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(audio.duration)) return;
    const percent = typeof value === 'number' ? value : Number(value.target.value);
    if (!Number.isFinite(percent)) return;
    audio.currentTime = (Math.max(0, Math.min(percent, 100)) / 100) * audio.duration;
    setCurrentTime(audio.currentTime);
  };

  const setVolume = (val: number) => {
    setVolumeState(val);
    if (isMuted && val > 0) setIsMuted(false);
  };

  const toggleMute = () => setIsMuted(!isMuted);

  const togglePlayMode = () => {
    setPlayMode(prev => {
      if (prev === 'loop') return 'single';
      if (prev === 'single') return 'random';
      return 'loop';
    });
  };

  return (
    <MusicContext.Provider value={{
        playlist, currentIndex, currentSong, isPlaying, progress, currentTime, duration, currentLyric, isLoading,
        loadError, playbackError, retryPlaylist, volume, isMuted, playMode,
        togglePlay, nextSong, prevSong, handleSeek,
        playSong, setVolume, toggleMute, togglePlayMode
    }}>
      {children}
      <audio
        ref={audioRef}
        preload="none"
        onPlaying={() => { setPlaybackError(''); setIsPlaying(true); }}
        onPause={() => { if (audioRef.current?.paused) setIsPlaying(false); }}
        onError={() => {
          if (!audioRef.current?.error) return;
          setIsPlaying(false);
          setPlaybackError(mediaError);
        }}
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleEnded}
        onLoadedMetadata={handleTimeUpdate}
      />
    </MusicContext.Provider>
  );
}

export const useMusic = () => {
  const context = useContext(MusicContext);
  if (!context) throw new Error("useMusic must be used within MusicProvider");
  return context;
};
