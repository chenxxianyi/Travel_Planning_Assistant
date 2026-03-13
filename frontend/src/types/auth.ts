export type AuthUser = {
  id: number
  username: string
}

export type AuthTokenResponse = {
  token: string
  user: AuthUser
}
