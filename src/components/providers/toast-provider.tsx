"use client"

import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { Toaster } from "react-hot-toast"
import { Loader2 } from "lucide-react"
import { useMediaQuery } from "usehooks-ts"

import { MOBILE_TOAST_MEDIA_QUERY, TOAST_Z_INDEX } from "@/config/const/components.const"

export function ToastProvider() {
  const isMobile = useMediaQuery(MOBILE_TOAST_MEDIA_QUERY, { initializeWithValue: false })
  const [mounted, setMounted] = useState(false)
  const [viewportTop, setViewportTop] = useState(0)

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    if (!isMobile || !window.visualViewport) return

    const viewport = window.visualViewport
    const updateViewport = () => setViewportTop(Math.max(0, viewport.offsetTop))
    updateViewport()
    viewport.addEventListener("resize", updateViewport)
    viewport.addEventListener("scroll", updateViewport)

    return () => {
      viewport.removeEventListener("resize", updateViewport)
      viewport.removeEventListener("scroll", updateViewport)
    }
  }, [isMobile])

  if (!mounted) return null

  return createPortal(
    <Toaster
      position={isMobile ? "top-center" : "bottom-center"}
      containerStyle={{
        zIndex: TOAST_Z_INDEX,
        top: isMobile ? `calc(16px + env(safe-area-inset-top, 0px) + ${viewportTop}px)` : 16,
        bottom: "max(16px, env(safe-area-inset-bottom, 0px))",
        left: "max(16px, env(safe-area-inset-left, 0px))",
        right: "max(16px, env(safe-area-inset-right, 0px))",
      }}
      toastOptions={{
        loading: {
          icon: <Loader2 className="size-[18px] shrink-0 animate-spin" aria-hidden="true" />,
        },
        style: {
          color: "black",
          background: "white",
          fontSize: "13px",
          borderRadius: "5px",
          overflowWrap: "anywhere",
        },
        iconTheme: {
          primary: "black",
          secondary: "white",
        },
      }}
    />,
    document.body
  )
}
