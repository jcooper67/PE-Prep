import client from './client'
import type { TokenOut, User } from '../types'

export const register = (email: string, username: string, password: string) =>
  client.post<TokenOut>('/api/auth/register', { email, username, password }).then((r) => r.data)

export const login = (email: string, password: string) =>
  client.post<TokenOut>('/api/auth/login', { email, password }).then((r) => r.data)

export const me = () =>
  client.get<User>('/api/auth/me').then((r) => r.data)
