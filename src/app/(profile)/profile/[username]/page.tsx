import type { Metadata } from "next"

import { getOrgByUsername } from "@/api/org"
import { getUserByUsername } from "@/api/user"
import type { ProfilePageProps } from "@/config/types/profile.types"

import ProfilePage from "../../_components/profile-page"

export async function generateMetadata({ params, searchParams }: ProfilePageProps): Promise<Metadata> {
  const { username } = await params
  const { org } = await searchParams

  if (org !== undefined) {
    const profile = await getOrgByUsername(username)
    if (!profile) {
      return { title: "Page not found" }
    }

    return { title: profile.name || profile.username || "Profile" }
  }

  const profile = await getUserByUsername(username)

  if (!profile) {
    return { title: "Page not found" }
  }

  const fullName = `${profile.firstname ?? ""} ${profile.lastname ?? ""}`.trim()
  const profileName = fullName || profile.username

  return {
    title: `${profileName} - profile | Notter`,
  }
}

export default async function PublicProfilePage({ params, searchParams }: ProfilePageProps) {
  const { username } = await params
  const { org } = await searchParams
  const kind = org !== undefined ? "org" : "user"

  return <ProfilePage key={`${kind}:${username}`} kind={kind} slug={username} />
}
