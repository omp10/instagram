import { emit } from '../../lib/bus'
import type { AuthService, User } from '../types'
import { clone, delay, getDB, persist, uid } from './db'

export const localAuth: AuthService = {
  async current() {
    const db = getDB()
    const u = db.users.find((x) => x.id === db.session)
    return u ? clone(u) : null
  },
  async login(identifier, password) {
    await delay(500)
    const db = getDB()
    const id = identifier.trim().toLowerCase()
    const acc = db.accounts.find((a) => a.email.toLowerCase() === id || a.username.toLowerCase() === id)
    if (!acc) throw new Error("The username you entered doesn't belong to an account. Please check your username and try again.")
    if (acc.password !== password) throw new Error('Sorry, your password was incorrect. Please double-check your password.')
    db.session = acc.userId
    persist()
    emit('auth')
    return clone(db.users.find((u) => u.id === acc.userId)!)
  },
  async signup({ email, fullName, username, password }) {
    await delay(600)
    const db = getDB()
    const uname = username.trim().toLowerCase()
    if (!/^[a-z0-9._]{3,30}$/.test(uname)) throw new Error('Usernames can only use letters, numbers, underscores and periods.')
    if (db.users.some((u) => u.username === uname)) throw new Error(`A user with that username already exists.`)
    if (db.accounts.some((a) => a.email.toLowerCase() === email.trim().toLowerCase())) throw new Error('Another account is using the same email.')
    if (password.length < 6) throw new Error('Create a password at least 6 characters long.')
    const user: User = {
      id: uid('u'),
      username: uname,
      fullName: fullName.trim(),
      avatar: '',
      bio: '',
      followers: [],
      following: [],
      favorites: [],
      createdAt: Date.now(),
    }
    db.users.push(user)
    db.accounts.push({ userId: user.id, email: email.trim(), username: uname, password })
    db.session = user.id
    persist()
    emit('auth', 'users')
    return clone(user)
  },
  async logout() {
    const db = getDB()
    db.session = null
    persist()
    emit('auth')
  },
  async listAccounts() {
    const db = getDB()
    return clone(db.users.filter((u) => db.accounts.some((a) => a.userId === u.id)))
  },
}
