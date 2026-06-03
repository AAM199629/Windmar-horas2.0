import { auth } from '@/auth'

export type SessionUser = {
  email?: string | null
  name?: string | null
  role?: 'admin' | 'supervisor' | 'viewer'
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await auth()
  if (!session?.user) return null
  return session.user as SessionUser
}

export async function requireRole(
  roles: Array<'admin' | 'supervisor' | 'viewer'>
): Promise<SessionUser | null> {
  const user = await getSessionUser()
  if (!user) return null
  if (!user.role || !roles.includes(user.role)) return null
  return user
}
