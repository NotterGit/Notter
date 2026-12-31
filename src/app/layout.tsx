import type { Metadata } from "next"
import localFont from "next/font/local"
import { ToastProvider } from "@/components/providers/toast-provider"

import "./globals.css"
import { ClerkThemeProvider } from "@/components/providers/clerk-theme-provider"
import { QueryProvider } from "@/components/providers/query-provider"
import { RequestProvider } from "@/components/providers/request-provider"
import { ThemeProvider } from "@/components/providers/theme-provider"
import { ThemeIcons } from "@/components/theme-icons"
import { images } from "@/config/routing/image.route"
import { PwaProvider } from "@/components/providers/pwa-provider"

import { headers } from "next/headers"

const font = localFont({
  src: "../../public/fonts/Inter-Variable.woff2",
  display: "swap",
})

export async function generateMetadata(): Promise<Metadata> {
  const headersList = await headers()
  const host = headersList.get("host") || ""
  const isBeta = host.includes("dev.notter.su") || host.includes("localhost:3001")

  const icon = isBeta ? images.ICONS.BETA : images.ICONS.DARK

  return {
    title: {
      default: "Notter",
      template: "%s | Notter",
    },
    description: "A better way to organize tasks. Meet Notter.",
    manifest: "/manifest.webmanifest",
    icons: {
      icon: [
        {
          url: icon,
          type: "image/png",
        },
      ],
      shortcut: [
        {
          url: icon,
        },
      ],
      apple: [icon],
    },
  }
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <body className={font.className}>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <ClerkThemeProvider>
            <RequestProvider />
            <QueryProvider>
              <ToastProvider />
              <PwaProvider />
              <ThemeIcons />
              {children}
            </QueryProvider>
          </ClerkThemeProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
