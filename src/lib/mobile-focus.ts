import { TOUCH_INPUT_MEDIA_QUERY } from "@/config/const/components.const"

export function isTouchInput(): boolean {
  return typeof window !== "undefined" && window.matchMedia(TOUCH_INPUT_MEDIA_QUERY).matches
}

export function preventTouchAutoFocus(event: Event): void {
  if (event.defaultPrevented || !isTouchInput()) return

  event.preventDefault()
  if (event.target instanceof HTMLElement) {
    event.target.focus({ preventScroll: true })
  }
}
