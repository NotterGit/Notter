"use client"

import { useEffect, useRef, useState } from "react"
import dynamic from "next/dynamic"
import { useQuery } from "@tanstack/react-query"
import Link from "next/link"
import { LoadingBulb } from "@/components/ui/loading-bulb"
import { CoverBanner } from "@/components/editor/cover-banner"
import { EditorHeader } from "@/components/editor/editor-header"
import Error404 from "@/app/not-found"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"
import { API } from "@/config/routing/api.route"
import { incrementViews as incrementViewsAction } from "@/actions/increment-views"
import { getOrgById, getOrgByUsername } from "@/api/org"
import { checkModerator, getUserById, getUserByUsername } from "@/api/user"
import { ModeratorPanel } from "./moderatorPanel"
import { pages } from "@/config/routing/pages.route"
import type { PublicDocumentComponentProps, UserInterface } from "@/config/types/public.types"
import type { Org, User } from "@/config/types/api.types"
import { useOrganization, useUser } from "@clerk/nextjs"
import { isValidDocumentId } from "@/lib/document-id"
import { IframeModal } from "@/app/(main)/_components/iframe-modal"
import { useOrigin } from "@/components/hooks/use-origin"
import BackButton from "@/components/back-button"
import { Navbar } from "@/app/(landing)/_components/navbar"

const Editor = dynamic(() => import("@/components/editor"), { ssr: false })

function Footer({ name, team, logo, isPrivate = false }: UserInterface & { isPrivate?: boolean }) {
  if (isPrivate) {
    return (
      <footer className="mt-4 w-full">
        <Separator className="bg-border" />
        <p className="p-4 text-center text-sm text-muted-foreground">
          <span>Заметка создана в</span>
          <Link className="ml-1 font-bold opacity-60 hover:opacity-45 motion-safe:transition-opacity motion-safe:duration-200" href={pages.ROOT}>
            <span className="bg-gradient-to-r from-logo-yellow to-logo-light-yellow bg-clip-text text-transparent">Notter</span>
          </Link>
        </p>
      </footer>
    )
  }

  const hasName = Boolean(name)

  return (
    <footer className="mt-4 w-full">
      <Separator className="bg-border" />
      <p className="p-4 text-center text-sm text-muted-foreground">
        <span>Заметка создана {team ? "командой" : ""}{" "}</span>
        {hasName ? (
          <Link href={pages.PROFILE(team, name)} className="text-link font-semibold">
            {name}
          </Link>
        ) : (
          <span className="font-semibold">автором</span>
        )}
        {logo && (
          <>
            <span> в</span>
            <Link className="ml-1 font-bold opacity-60 hover:opacity-45 motion-safe:transition-opacity motion-safe:duration-200" href={pages.ROOT}>
              <span className="bg-gradient-to-r from-logo-yellow to-logo-light-yellow bg-clip-text text-transparent">Notter</span>
            </Link>
          </>
        )}
      </p>
    </footer>
  )
}

export default function DocumentIdPage({ params, iframe = false }: PublicDocumentComponentProps) {
  const origin = useOrigin()
  const isShort = params.documentId.length >= 4 && params.documentId.length <= 30
  const documentId = isValidDocumentId(params.documentId) ? params.documentId : null
  const [profile, setProfile] = useState<User | Org | null>(null)
  const [isModerator, setIsModerator] = useState<boolean>(false)
  const { user: clerkUser } = useUser()
  const { organization } = useOrganization()
  const viewedDocIdRef = useRef<string | null>(null)
  const currentUserId = organization?.id ?? clerkUser?.id

  useEffect(() => {
    if (!clerkUser?.id) {
      setIsModerator(false)
      return
    }

    let isMounted = true
    checkModerator(clerkUser.id)
      .then((status) => {
        if (isMounted) setIsModerator(status)
      })
      .catch(() => {
        if (isMounted) setIsModerator(false)
      })

    return () => {
      isMounted = false
    }
  }, [clerkUser?.id])

  const {
    data: document,
    isLoading: documentLoading,
    isError: documentError,
  } = useQuery<any>({
    queryKey: ["document", params.documentId, isShort, isModerator, currentUserId],
    queryFn: async () => {
      if (isShort) {
        try {
          const res = await fetch(API.DOCUMENTS.BY_SHORT_ID(params.documentId))
          if (res.ok) {
            const doc = await res.json()
            if (doc && (doc._id || doc.id)) return doc
          }
        } catch {
          // If not found by short ID, fall back to by_id if documentId is valid
        }
      }
      if (documentId) {
        const res = await fetch(
          API.DOCUMENTS.BY_ID(documentId, {
            alwaysView: isModerator,
            userId: currentUserId,
          })
        )
        if (!res.ok) {
          throw new Error(`Document fetch failed with status ${res.status}`)
        }
        return res.json()
      }
      return null
    },
    enabled: Boolean(isShort || documentId),
    retry: false,
  })

  useEffect(() => {
    if (document?._id && document.isPublished && !document.isAcrhived) {
      if (viewedDocIdRef.current === document._id) return
      viewedDocIdRef.current = document._id
      incrementViewsAction({ id: document._id }).catch(() => {})
    }
  }, [document?._id, document?.isPublished, document?.isAcrhived])

  useEffect(() => {
    const fetchProfile = async () => {
      if (!document?.userId || document.isPrivate) return

      const isOrg = document.userId.startsWith("org_")
      let profileData: User | Org | null = null

      if (document.creatorName) {
        profileData = isOrg
          ? await getOrgByUsername(document.creatorName as string)
          : await getUserByUsername(document.creatorName as string)
      }

      if (!profileData && document.userId) {
        profileData = isOrg
          ? await getOrgById(document.userId)
          : await getUserById(document.userId)
      }

      setProfile(profileData)
    }

    fetchProfile()
  }, [document?.userId, document?.creatorName, document?.isPrivate])

  useEffect(() => {
    if (!document) return

    const docTitle = document.title?.trim() || "Без названия"
    const title = `${docTitle}${iframe ? " (iframe)" : ""}`
    globalThis.document.title = profile?.watermark === false ? title : `${title} | Notter`
  }, [document, iframe, profile?.watermark])

  if (!isShort && documentId === null) {
    return <Error404 />
  }

  if (documentLoading || (document === undefined && !documentError)) {
    return (
      <div className="relative z-10 flex min-h-dvh items-center justify-center bg-background" role="status">
        <LoadingBulb size={80} alt="Загрузка заметки" />
      </div>
    )
  }

  if (
    documentError ||
    !document ||
    (!document.isPublished && !isModerator) ||
    (isShort && !document.isShort && !isModerator && params.documentId === document.shortId)
  ) {
    return <Error404 />
  }

  const iframeUrl = pages.DOCUMENT_IFRAME_URL(origin, document._id, document.isShort, document.shortId)
  const showWatermark = profile?.watermark !== false
  const creatorDisplayName = (document.creatorName || (profile && "username" in profile ? profile.username : null) || "") as string
  const isOrg = Boolean(document.userId && document.userId.startsWith("org_"))

  if (iframe) {
    return (
      <div className="min-h-screen bg-background lg:p-6 text-foreground">
        <div className="mx-auto w-full max-w-5xl lg:max-w-6xl xl:max-w-7xl 2xl:max-w-[1536px]">
          <section className="relative overflow-visible lg:rounded-2xl bg-card shadow-sm transition-all">
            <CoverBanner
              coverUrl={document.coverImage ?? null}
              preview={true}
              onOpenModal={() => {}}
              onRemoveCover={() => {}}
            />

            <EditorHeader
              title={document.title}
              onChangeTitle={() => {}}
              icon={document.icon ?? null}
              onChangeIcon={() => {}}
              onRemoveIcon={() => {}}
              hasCover={Boolean(document.coverImage)}
              onAddCover={() => {}}
              preview={true}
              onEnterPress={() => {}}
            />

            <Editor
              initialContent={document.content}
              onChange={() => {}}
              editable={false}
              documentId={document._id as string}
            />

            {showWatermark && (
              <Footer
                name={creatorDisplayName}
                team={isOrg}
                logo={showWatermark}
                isPrivate={document.isPrivate}
              />
            )}
          </section>
        </div>
      </div>
    )
  }

  return (
    <>
      <Navbar logo={showWatermark} />
      <main className="relative z-10 flex min-h-screen flex-col items-center lg:px-8 lg:pb-10 pt-14 lg:pt-24">
        <div className="relative mx-auto w-full max-w-5xl lg:max-w-6xl xl:max-w-7xl 2xl:max-w-[1536px] flex flex-col lg:flex-row items-start lg:gap-4">
          <div className={cn(
            "flex w-full items-center justify-between px-3 lg:hidden",
            document.coverImage ? "absolute top-3 z-20 pointer-events-none [&>button]:pointer-events-auto" : "bg-card py-1"
          )}>
            <BackButton />
            {isModerator && (
              <ModeratorPanel
                _id={document._id}
                userId={document.userId}
                shortId={document.shortId}
                isShort={document.isShort}
                isPublished={document.isPublished}
                creatorName={document.creatorName}
                lastEditor={document.lastEditor}
                lastEditTime={document.lastEditTime}
                verifed={document.verifed}
                content={document.content}
                title={document.title}
                isAcrhived={document.isAcrhived}
              />
            )}
          </div>

          <aside className="hidden lg:block shrink-0 sticky top-20 sm:top-24 z-20">
            <BackButton />
          </aside>

          <div className="flex-1 min-w-0 w-full">
            {isModerator && (
              <div className="hidden lg:flex justify-end mb-3">
                <ModeratorPanel
                  _id={document._id}
                  userId={document.userId}
                  shortId={document.shortId}
                  isShort={document.isShort}
                  isPublished={document.isPublished}
                  creatorName={document.creatorName}
                  lastEditor={document.lastEditor}
                  lastEditTime={document.lastEditTime}
                  verifed={document.verifed}
                  content={document.content}
                  title={document.title}
                  isAcrhived={document.isAcrhived}
                />
              </div>
            )}

            <section className="relative overflow-visible lg:rounded-2xl bg-card shadow-sm transition-all">
              <CoverBanner
                coverUrl={document.coverImage ?? null}
                preview={true}
                onOpenModal={() => {}}
                onRemoveCover={() => {}}
              />

              <EditorHeader
                title={document.title}
                onChangeTitle={() => {}}
                icon={document.icon ?? null}
                onChangeIcon={() => {}}
                onRemoveIcon={() => {}}
                hasCover={Boolean(document.coverImage)}
                onAddCover={() => {}}
                preview={true}
                onEnterPress={() => {}}
              />

              <Editor
                initialContent={document.content}
                onChange={() => {}}
                editable={false}
                documentId={document._id as string}
              />

              {showWatermark && (
                <Footer
                  name={creatorDisplayName}
                  team={isOrg}
                  logo={showWatermark}
                  isPrivate={document.isPrivate}
                />
              )}
            </section>

            <IframeModal iframeUrl={iframeUrl} />
          </div>
        </div>
      </main>
    </>
  )
}
