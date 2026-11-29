import { seedCopy } from './seedCopy'
import { english } from './translations'

export type Language = 'en' | 'vi'
const key = 'gs-language'
const url = new URL(window.location.href)
const requested = url.searchParams.get('lang')
const saved = localStorage.getItem(key)
let current: Language = requested === 'en' || requested === 'vi' ? requested : saved === 'en' ? 'en' : 'vi'

export const language = () => current
export const locale = () => current === 'en' ? 'en-US' : 'vi-VN'
export const t = (vi: string) => current === 'en' ? english[vi] ?? vi : vi

export const localizedSeed = (value: string) => current === 'en' ? seedCopy(value) : value

export function selectLanguage(value: Language) {
  current = value
  localStorage.setItem(key, value)
  document.documentElement.lang = value
  document.title = 'GatherSignal · ' + t('Lịch sự kiện')
  const here = new URL(window.location.href)
  if (here.searchParams.has('lang') && here.searchParams.get('lang') !== value) {
    here.searchParams.set('lang', value)
    history.replaceState(history.state, '', here)
  }
}

selectLanguage(current)
