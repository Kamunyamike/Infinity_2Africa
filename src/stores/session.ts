/** Wires per-user data stores together on login / logout / app start. */
import type { User } from './auth'
import { useAuth } from './auth'
import { useFiles } from './files'
import { useWallet } from './wallet'
import { useWorkspace } from './workspace'
import { usePrefs } from './prefs'
import { useWindows } from './windows'

export function mountUser(user: User) {
  useFiles().load(user.id, user.username, user.name)
  useWallet().load(user.id)
  usePrefs().load(user.id)
  useWorkspace().load(user.id)
}

export function unmountUser() {
  useWorkspace().unload()
  useWindows().closeAll()
  useFiles().unload()
}

export function restoreSession() {
  const auth = useAuth()
  if (auth.user) mountUser(auth.user)
}
