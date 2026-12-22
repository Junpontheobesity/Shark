const REFRESH_TOKEN_KEY = 'shark.refreshToken'

let accessToken: string | null = null

export function getAccessToken(): string | null {
  return accessToken
}

export function setAccessToken(token: string): void {
  accessToken = token
}

export function clearAccessToken(): void {
  accessToken = null
}

export function getRefreshToken(): string | null {
  return (
    localStorage.getItem(REFRESH_TOKEN_KEY) ??
    sessionStorage.getItem(REFRESH_TOKEN_KEY)
  )
}

export function setRefreshToken(token: string, persist?: boolean): void {
  const useLocal =
    persist ??
    !(
      localStorage.getItem(REFRESH_TOKEN_KEY) === null &&
      sessionStorage.getItem(REFRESH_TOKEN_KEY) !== null
    )

  if (useLocal) {
    localStorage.setItem(REFRESH_TOKEN_KEY, token)
    sessionStorage.removeItem(REFRESH_TOKEN_KEY)
  } else {
    sessionStorage.setItem(REFRESH_TOKEN_KEY, token)
    localStorage.removeItem(REFRESH_TOKEN_KEY)
  }
}

export function clearRefreshToken(): void {
  localStorage.removeItem(REFRESH_TOKEN_KEY)
  sessionStorage.removeItem(REFRESH_TOKEN_KEY)
}

export function clearTokens(): void {
  clearAccessToken()
  clearRefreshToken()
}
