import { useEffect, useRef, useState } from 'react'

export interface FoundBook {
  title: string
  author: string
  publisher: string
  isbn: string
  thumbnail: string
}

/** 제목을 입력하다 잠깐 멈추면 카카오 책 검색을 부른다. */
export function useBookSearch() {
  const [results, setResults] = useState<FoundBook[]>([])
  const [failed, setFailed] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const request = useRef<AbortController>(undefined)

  const clear = () => {
    clearTimeout(timer.current)
    request.current?.abort()
    setResults([])
    setFailed(false)
  }

  const search = (title: string) => {
    clear()
    if (title.trim().length < 2) return
    timer.current = setTimeout(async () => {
      const controller = new AbortController()
      request.current = controller
      try {
        const response = await fetch(`/api/books/search?q=${encodeURIComponent(title)}`, {
          signal: controller.signal,
        })
        if (!response.ok) throw new Error(`Book search failed: ${response.status}`)
        const found = await response.json()
        // 응답을 읽는 사이에 다시 입력했으면 버린다.
        if (!controller.signal.aborted) setResults(found)
      } catch (error) {
        if (controller.signal.aborted) return
        console.error('Book search error:', error)
        setFailed(true)
      }
    }, 300)
  }

  useEffect(
    () => () => {
      clearTimeout(timer.current)
      request.current?.abort()
    },
    []
  )

  return { results, failed, search, clear }
}
