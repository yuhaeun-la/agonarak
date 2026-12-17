import { NextRequest, NextResponse } from 'next/server'

interface KakaoBook {
  title: string
  authors: string[]
  publisher: string
  isbn: string // "ISBN10 ISBN13", 둘 중 하나만 있을 수도 있음
  thumbnail: string
}

interface KakaoBookResponse {
  documents: KakaoBook[]
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const query = searchParams.get('q')

  if (!query || query.trim().length < 2) {
    return NextResponse.json([])
  }

  const apiKey = process.env.KAKAO_REST_API_KEY

  if (!apiKey) {
    console.error('KAKAO_REST_API_KEY is not configured')
    return NextResponse.json(
      { error: 'Search service not configured' },
      { status: 500 }
    )
  }

  try {
    const response = await fetch(
      `https://dapi.kakao.com/v3/search/book?query=${encodeURIComponent(query)}&size=8`,
      { headers: { Authorization: `KakaoAK ${apiKey}` } }
    )

    if (!response.ok) {
      throw new Error(`Kakao API request failed: ${response.status}`)
    }

    const data: KakaoBookResponse = await response.json()

    const books = data.documents.map((book) => ({
      title: book.title,
      author: book.authors.join(', '),
      publisher: book.publisher,
      isbn: book.isbn.trim().split(' ').pop() || '',
      thumbnail: book.thumbnail,
    }))

    return NextResponse.json(books)
  } catch (error) {
    console.error('Book search error:', error)
    return NextResponse.json(
      { error: 'Failed to search books' },
      { status: 500 }
    )
  }
}
