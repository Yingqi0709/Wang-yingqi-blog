import { NextRequest, NextResponse } from 'next/server'
import savedDetails from '../../../data/musicMetadata.json'

const headers = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
  Referer: 'https://music.163.com/',
}

type SongDetails = { name: string; artist: string; cover: string }
const savedSongs: Record<string, SongDetails> = savedDetails

type DetailResponse = {
  code: number
  songs?: { id: number; name: string; artists?: { name: string }[]; album?: { picUrl: string } }[]
}

async function fetchDetails(ids: string[]) {
  const query = new URLSearchParams({ ids: `[${ids.join(',')}]` })
  const response = await fetch(`https://music.163.com/api/song/detail/?${query}`, {
    headers, signal: AbortSignal.timeout(6000), cache: 'no-store',
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const data: DetailResponse = await response.json()
  // 网易云限流时也可能返回 HTTP 200，业务状态正常才表示确实查到了歌单。
  if (data.code !== 200 || !Array.isArray(data.songs)) throw new Error(`NetEase ${data.code}`)
  const songs = new Map<string, SongDetails>()
  for (const song of data.songs) {
    songs.set(String(song.id), {
      name: song.name,
      artist: song.artists?.map(artist => artist.name).join(' / ') || '未知歌手',
      cover: song.album?.picUrl?.replace(/^http:/, 'https:') || '',
    })
  }
  return songs
}

async function fetchLyrics(id: string): Promise<string> {
  try {
    const response = await fetch(`https://music.163.com/api/song/lyric?id=${id}&lv=-1&kv=-1&tv=-1`, {
      headers, signal: AbortSignal.timeout(3000),
    })
    if (!response.ok) return ''
    const data = await response.json()
    return typeof data.lrc?.lyric === 'string' ? data.lrc.lyric : ''
  } catch {
    return ''
  }
}

export async function GET(request: NextRequest) {
  const ids = [...new Set(request.nextUrl.searchParams.get('ids')?.split(',').map(id => id.trim()).filter(Boolean))]
  if (!ids.length || ids.some(id => !/^\d+$/.test(id))) {
    return NextResponse.json({ error: 'Expected numeric song IDs' }, { status: 400 })
  }

  const details = await fetchDetails(ids).catch(() => null)
  const results = await Promise.all(ids.map(async id => {
    // 只有服务故障时才使用已保存的资料，正常查询中找不到的歌曲按下架处理。
    const song = details ? details.get(id) : savedSongs[id]
    if (!song) return { id, error: details ? 'not_found' : 'upstream_unavailable' }
    return {
      id, ...song, author: song.artist, pic: song.cover,
      url: `https://music.163.com/song/media/outer/url?id=${id}.mp3`,
      lrc: await fetchLyrics(id),
    }
  }))
  return NextResponse.json(results, {
    headers: { 'Cache-Control': details && results.every(song => !('error' in song))
      ? 'public, max-age=300'
      : 'no-store' },
  })
}
