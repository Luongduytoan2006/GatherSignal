import { language, locale, t } from './locale'
import { englishError } from './apiMessages'

export type Persona = 'member' | 'builder' | 'host' | 'admin'
export interface Person {
  id: string
  name: string
  score: number
  baseScore: number
  attendanceBonus: number
  role: string
  reviewReason?: string|null
  reviewedAt?: string|null
  proofAddress?: string | null
  credential: 'none' | 'demo' | 'devnet'
  topics: string[]
  email?: string
  walletAddress?: string | null
}
export interface CommunityEvent {
  id: string
  title: string
  source: 'luma' | 'form'
  heat: number
  registrationCount: number
  checkInCount: number
  registrations: {personId: string | null; name: string | null; status: string; checkedIn: boolean; weight: number; proofNetwork?: 'simulation' | null; proofAddress?: string | null}[]
  lastImportedAt?: string | null
  date: string
  city: string
  level: string
  club: string
  topics: string[]
  description: string
}
export interface State {
  events: CommunityEvent[]
  people: Person[]
  currentUser: Person | null
  demoEnabled?: boolean
}
export interface ImportResult {
  rows: {name: string; email: string; status: string; checkedIn: boolean; action: string; error?: string}[]
  projectedHeat: number
  summary: {total: number; approved: number; cancelled: number; checkedIn: number; ignored: number; errors: number}
  state?: State
}
export interface SearchResult {
  mode: string
  answer: string
  events: {id: string; title: string; reason: string}[]
  people: {id: string; name: string; reason: string}[]
}
export async function api<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch('/api' + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const data = await response.json().catch(() => null)
  if (!response.ok || data === null) {
    const detail = data?.message ?? data?.error
    const message = typeof detail === 'string' ? detail : Array.isArray(detail) ? detail.join(', ') : t("Chưa kết nối được máy chủ. Hãy thử lại.")
    throw new Error(language() === 'en' ? englishError(message) : message)
  }
  return data as T
}
export async function readState() {
  const data = await api<State>('/state')
  if (!Array.isArray(data.events) || !Array.isArray(data.people)) throw new Error(t("Máy chủ trả về lịch không hợp lệ."))
  return data
}

export function lumaRegistrationUrl(input:string | undefined) {
  if (!input) return null
  try {
    const url=new URL(input)
    return url.protocol==='https:' && !url.username && !url.password && !url.port && ['luma.com','lu.ma','www.luma.com','www.lu.ma'].includes(url.hostname) ? url.href : null
  } catch { return null }
}
export const localDemo = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)
export const number = (n: number) => new Intl.NumberFormat(locale(), {maximumFractionDigits: 1}).format(n)
export const dayDate = (date: string) => new Date(date.slice(0,10) + 'T12:00:00')
export const longDate = (date: string) => dayDate(date).toLocaleDateString(locale(), {weekday: 'long', day:'numeric', month:'long',year:'numeric'})
export const shortDate = (date: string) => dayDate(date).toLocaleDateString(locale(),{day:'2-digit',month:'2-digit'})
export const initials = (name: string) => name.trim().split(/\s+/).map(s => s.charAt(0)).filter((_,i,a) => i===0 || i===a.length-1).join('').toUpperCase()
export const sourceName = (event: CommunityEvent) => event.source === 'luma' ? 'Luma' : t("Form CLB")
export const roleName = (role: string) => ({admin:t("Quản trị viên"),host:'Host CLB A',builder:'Builder',member:language()==='en'?'Member':'Thành viên'}[role] ?? t("Thành viên"))
