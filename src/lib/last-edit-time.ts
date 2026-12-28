import { format, isThisYear } from "date-fns"
import { ru } from "date-fns/locale"

export function getCurrentEditTime() {
  return new Date().toISOString()
}

export function formatLastEditTime(value?: string | number | Date | null, style: "default" | "compact" = "default") {
  if (!value) {
    return "Неизвестно"
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return String(value)
  }

  if (style === "compact") {
    return format(date, isThisYear(date) ? "d MMM, HH:mm" : "d MMM yyyy, HH:mm", { locale: ru })
  }

  return new Intl.DateTimeFormat("ru-RU", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date)
}
