export const formatDuration = (ms: number) =>
  ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`

export const formatUsd = (value: number) => `$${value.toFixed(value < 1 ? 2 : 1)}`

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['day', 86_400],
  ['hour', 3_600],
  ['minute', 60],
]

export const relativeTime = (iso: string, locale: string) => {
  const time = new Date(iso).getTime()
  // Dates written by other tools may not parse everywhere; show them as they are.
  if (Number.isNaN(time)) return iso
  const seconds = Math.round((time - Date.now()) / 1000)
  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) return formatter.format(Math.round(seconds / size), unit)
  }
  return formatter.format(Math.min(0, seconds), 'second')
}

/** How old a date is, short enough for a row: "80d", "3h", "5min". */
export const shortAge = (iso: string, locale: string) => {
  const time = new Date(iso).getTime()
  if (Number.isNaN(time)) return ''
  const seconds = Math.max(0, (Date.now() - time) / 1000)
  const [unit, size] = UNITS.find(([, least]) => seconds >= least) ?? ['minute', 60]
  return new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'narrow' }).format(
    Math.max(1, Math.round(seconds / size)),
  )
}

/** A date short enough for a sentence: "22 Dec", with its year when it is not this one. */
export const shortDate = (iso: string, locale: string) => {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  const sameYear = date.getFullYear() === new Date().getFullYear()
  return date.toLocaleDateString(locale, {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  })
}
