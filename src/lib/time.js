export const DAY_ORDER = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY',
]

export function dayLabel(day) {
  if (!day) return ''
  return day.charAt(0) + day.slice(1).toLowerCase()
}

export function clock(minutes) {
  if (minutes == null) return ''
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return `${String(hours).padStart(2, '0')}:${String(rest).padStart(2, '0')}`
}

export function toMinutes(timeValue) {
  if (!timeValue) return null
  const [hours, minutes] = timeValue.split(':').map(Number)
  return hours * 60 + minutes
}

export function timeRange(startMinute, endMinute) {
  return `${clock(startMinute)} – ${clock(endMinute)}`
}
