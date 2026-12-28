import { redirect } from "next/navigation"

import { pages } from "@/config/routing/pages.route"
import type { OrgProps } from "@/config/types/profile.types"

export default async function LegacyOrganizationProfilePage({ params }: OrgProps) {
  const { orgname } = await params

  redirect(pages.PROFILE(true, orgname))
}
