// Include the anchor day and the preceding 29 calendar days.
export function posterWindowStart(day) {
  const date = new Date(day + 'T00:00:00Z')
  date.setUTCDate(date.getUTCDate() - 29)
  return date.toISOString().slice(0, 10)
}
