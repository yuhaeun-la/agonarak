function toOklch(hex: string) {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const value = parseInt(hex.slice(at, at + 2), 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return { chroma: Math.hypot(a, bb), hue: ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360 }
}

/** 표지 색으로 배경색을 만든다. 흰 글씨가 읽히도록 밝기를 0.43 이하로 고정한다. */
export function roomColor(hex: string) {
  const { chroma, hue } = toOklch(hex)
  const red = hue < 45 || hue > 340
  const mud = hue > 60 && hue < 125
  const lightness = red ? 0.43 : mud ? 0.37 : 0.42
  const limit = red ? 0.155 : mud ? 0.062 : 0.12
  const strength = Math.min(Math.max(chroma * (red ? 0.86 : 0.8), 0.02), limit)
  // 주황 쪽 빨강은 어둡게 하면 갈색이 되어 빨강 쪽으로 조금 돌린다.
  const angle = hue < 45 ? hue - 12 : hue
  return `oklch(${lightness} ${strength.toFixed(3)} ${Math.round(angle)})`
}
