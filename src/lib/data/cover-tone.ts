import { unstable_cache } from 'next/cache'
import sharp from 'sharp'
import type { Tone } from '@/lib/library'

/** 표지 주소는 누구나 저장할 수 있어서, 서버는 책 이미지를 주는 곳에만 요청을 보낸다. */
const IMAGE_HOSTS = new Set([
  'shopping-phinf.pstatic.net',
  'bookthumb-phinf.pstatic.net',
  'search1.kakaocdn.net',
  't1.daumcdn.net',
  'image.aladin.co.kr',
])

/** 색을 10가지로 줄인 다음, 넓게 쓰이면서 선명한 색을 고른다. */
export async function toneOf(image: Buffer): Promise<Tone> {
  const { width, height } = await sharp(image).metadata()
  const reduced = await sharp(image)
    .flatten({ background: '#fff' })
    .toColourspace('srgb')
    .resize(60, 90, { fit: 'fill' })
    .png({ palette: true, colours: 10, dither: 0 })
    .toBuffer()
  const { data, info } = await sharp(reduced).removeAlpha().raw().toBuffer({ resolveWithObject: true })

  const counts = new Map<string, number>()
  for (let at = 0; at < data.length; at += info.channels) {
    const color = `#${data.toString('hex', at, at + 3)}`
    counts.set(color, (counts.get(color) ?? 0) + 1)
  }
  const score = ([color, count]: [string, number]) => {
    const channels = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16) / 255)
    const max = Math.max(...channels)
    const min = Math.min(...channels)
    const middle = (max + min) / 2
    return count ** 0.85 * (max - min + 0.05) * (middle > 0.1 && middle < 0.93 ? 1 : 0.25)
  }
  const [color] = [...counts].reduce((best, next) => (score(next) > score(best) ? next : best))
  return { color, ratio: Number((width / height).toFixed(4)) }
}

const loadTone = (url: string) =>
  unstable_cache(
    async () => {
      const response = await fetch(url, { signal: AbortSignal.timeout(4000) })
      // 없는 표지는 그렇다고 기억한다. 던지면 저장되지 않아서 화면을 만들 때마다 다시 부른다.
      if (response.status >= 400 && response.status < 500) return null
      if (!response.ok) throw new Error(`Cover request failed: ${response.status}`)
      return toneOf(Buffer.from(await response.arrayBuffer()))
    },
    ['cover-tone', url],
    { revalidate: 86400 }
  )()

/** 색을 못 뽑은 책은 null 이고, 화면에서는 제목으로 정한 색을 쓴다. */
export async function getTones(urls: string[]) {
  const tones = await Promise.all(
    urls.map(async (url) => {
      if (!URL.canParse(url) || !IMAGE_HOSTS.has(new URL(url).hostname)) return null
      return loadTone(url).catch((error) => {
        console.error('Failed to read cover color:', url, error)
        return null
      })
    })
  )
  return new Map(urls.map((url, index) => [url, tones[index]]))
}
