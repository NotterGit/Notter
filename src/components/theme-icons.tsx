"use client"

import { useEffect } from "react"
import { useTheme } from "next-themes"
import { usePathname } from "next/navigation"

import { images } from "@/config/routing/image.route"
import { pages } from "@/config/routing/pages.route"

export function ThemeIcons() {
  const { resolvedTheme } = useTheme()
  const pathname = usePathname()

  useEffect(() => {
    const isBeta =
      window.location.hostname === "dev.notter.su" ||
      window.location.host === "localhost:3001"

    const isAuth = pathname === pages.AUTH_ROOT || pathname.startsWith(`${pages.AUTH_ROOT}/`)
    const href = isAuth
      ? images.ICONS.QUAL_ID
      : isBeta
        ? images.ICONS.BETA
        : images.ICONS.DARK

    document
      .querySelectorAll<HTMLLinkElement>(
        'link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]'
      )
      .forEach((link) => {
        link.href = href
      })
  }, [pathname, resolvedTheme])

  return null
}
