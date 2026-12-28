import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Profile",
  description: "User/Organization profile pages",
}

export default function ProfileLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <main className="min-h-screen bg-background text-foreground">
      {children}
    </main>
  )
}
