/** "사피엔스 (긴 부제)" → "사피엔스". 제목에 붙어 있는 괄호는 남긴다. */
export function displayTitle(title: string) {
  const start = title.indexOf(' (')
  return start > 0 && title.trimEnd().endsWith(')') ? title.slice(0, start) : title
}

/** 예전 네이버 검색으로 저장된 저자는 "^"로 구분돼 있다. */
export function displayAuthor(author: string) {
  return author.split('^').join(', ')
}

/** 카카오 썸네일(120x174)은 큰 화면에서 흐려서, 주소 안에 담긴 원본 이미지를 쓴다. */
export function coverUrl(thumbnail: string) {
  if (!URL.canParse(thumbnail)) return thumbnail
  const url = new URL(thumbnail)
  const original = url.searchParams.get('fname')
  if (url.hostname !== 'search1.kakaocdn.net' || !original || !URL.canParse(original)) return thumbnail
  const originalUrl = new URL(original)
  if (originalUrl.hostname !== 't1.daumcdn.net') return thumbnail
  originalUrl.protocol = 'https:'
  return originalUrl.toString()
}
