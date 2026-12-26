import { useEffect, useState } from 'react'

const todayFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Bangkok',
  month: 'numeric',
  day: 'numeric',
})

function parseBirthday(birthday: string): { month: number; day: number } | null {
  const value = birthday.trim()
  const iso = value.match(/^(?:\d{4}-|--)?(\d{2})-(\d{2})(?:[T ].*)?$/)
  if (iso) return { month: Number(iso[1]), day: Number(iso[2]) }

  const dotted = value.match(/^(\d{1,2})\.(\d{1,2})(?:\.\d{4})?$/)
  if (dotted) return { month: Number(dotted[2]), day: Number(dotted[1]) }

  return null
}

export function useIsBirthday(birthday: string | null | undefined): boolean {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!birthday) return
    const update = () => setNow(Date.now())
    update()
    const id = window.setInterval(update, 30_000)
    document.addEventListener('visibilitychange', update)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', update)
    }
  }, [birthday])

  if (!birthday) return false
  const parsed = parseBirthday(birthday)
  if (!parsed) return false

  const parts = todayFormatter.formatToParts(new Date(now))
  const month = Number(parts.find((part) => part.type === 'month')?.value)
  const day = Number(parts.find((part) => part.type === 'day')?.value)
  return parsed.month === month && parsed.day === day
}
