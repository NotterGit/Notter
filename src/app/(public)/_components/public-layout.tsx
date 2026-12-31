"use client"

import type { ReactNode } from "react"
import { usePathname } from "next/navigation"

export function PublicLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const isIframe = pathname.endsWith("/iframe")

  if (isIframe) {
    return <>{children}</>
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-background via-background to-logo-yellow/10 text-foreground dark:to-logo-cyan/10">
      <div className="pointer-events-none absolute left-0 top-24 h-56 w-56 rounded-full bg-logo-light-yellow/10 blur-3xl" />
      <div className="pointer-events-none absolute right-0 top-64 h-56 w-56 rounded-full bg-logo-cyan/8 blur-3xl" />
      {children}
    </div>
  )
}
