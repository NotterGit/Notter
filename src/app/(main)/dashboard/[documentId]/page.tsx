"use client"

import { use, useEffect, useRef, useState, useCallback } from "react"
import dynamic from "next/dynamic"
import { useAuth, useOrganization, useUser } from "@clerk/nextjs"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import toast from "react-hot-toast"

import { LoadingBulb } from "@/components/ui/loading-bulb"
import Error404 from "@/app/not-found"
import { isValidDocumentId } from "@/lib/document-id"
import { getCurrentEditTime } from "@/lib/last-edit-time"
import { getOrgById } from "@/api/org"
import { getUserById } from "@/api/user"
import { getPlanLimits } from "@/lib/plan-limits"
import { uploadFile, deleteFile } from "@/api/files"
import type { DashboardDocumentIdPageProps as DocumentIdPageProps } from "@/config/types/main.types"
import { SAVE_STATUS_IDLE_DELAY_MS, TITLE_DEBOUNCE_MS, CONTENT_DEBOUNCE_MS } from "@/config/const/editor.const"
import type { EditorSaveStatus } from "@/config/types/editor.types"
import { fetcher } from "@/lib/fetcher"
import { API } from "@/config/routing/api.route"
import { updateDocument } from "@/actions/update-document"
import { removeIcon } from "@/actions/remove-icon"
import { removeCover } from "@/actions/remove-cover"
import type { DocumentTreeItem } from "@/lib/document-tree"

import { CoverBanner } from "@/components/editor/cover-banner"
import { CoverModal } from "@/components/editor/cover-modal"
import { EditorHeader } from "@/components/editor/editor-header"

const Editor = dynamic(() => import("@/components/editor"), { ssr: false })

export default function DocumentIdPage({ params }: DocumentIdPageProps) {
  const { documentId } = use(params)
  const normalizedDocumentId = isValidDocumentId(documentId) ? documentId : null

  const queryClient = useQueryClient()
  const { user } = useUser()
  const { organization } = useOrganization()
  const { isLoaded, isSignedIn } = useAuth()
  const isOrg = organization?.id !== undefined
  const orgId = isOrg ? organization.id : (user?.id as string)
  const avatar = user?.imageUrl || ""
  const username = user?.username || ""

  const { data: document, isLoading: isDocumentLoading, isError: documentError } = useQuery<DocumentTreeItem | null>({
    queryKey: ["document", normalizedDocumentId],
    queryFn: () => fetcher(API.DOCUMENTS.BY_ID(normalizedDocumentId!)),
    enabled: Boolean(normalizedDocumentId && (isSignedIn || isLoaded)),
    staleTime: 60 * 1000,
  })

  const [isCoverModalOpen, setIsCoverModalOpen] = useState(false)
  const [saveStatus, setSaveStatus] = useState<EditorSaveStatus>("idle")
  const [localTitle, setLocalTitle] = useState("")

  const titleTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const editorRef = useRef<any>(null)
  const pendingContentRef = useRef<string | null>(null)
  const lastSavedContentRef = useRef<string | null>(null)

  useEffect(() => {
    if (document?.content !== undefined && lastSavedContentRef.current === null) {
      lastSavedContentRef.current = document.content
    }
  }, [document?.content])

  useEffect(() => {
    if (document?.title !== undefined) {
      setLocalTitle(document.title)
      globalThis.document.title = `${document.title || "Новая заметка"} | Notter`
    }
  }, [document?.title])

  const flushSave = useCallback(() => {
    const contentToSave = pendingContentRef.current
    if (contentToSave === null || !normalizedDocumentId || !orgId) return
    if (contentToSave === lastSavedContentRef.current) {
      pendingContentRef.current = null
      setSaveStatus("idle")
      return
    }

    setSaveStatus("saving")
    pendingContentRef.current = null
    lastSavedContentRef.current = contentToSave

    updateDocument({
      id: normalizedDocumentId,
      content: contentToSave,
      userId: orgId,
      lastEditor: username,
      lastEditTime: getCurrentEditTime(),
    })
      .then((res) => {
        if (res.data) {
          setSaveStatus("saved")
          if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current)
          saveTimeoutRef.current = setTimeout(() => {
            setSaveStatus("idle")
          }, SAVE_STATUS_IDLE_DELAY_MS)
        } else {
          setSaveStatus("idle")
        }
      })
      .catch(() => {
        setSaveStatus("idle")
      })
  }, [normalizedDocumentId, orgId, username])

  const onChange = useCallback(
    (content: string) => {
      if (!normalizedDocumentId || !orgId) return
      if (content === lastSavedContentRef.current) return

      pendingContentRef.current = content
      setSaveStatus("saving")

      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current)
      saveTimeoutRef.current = setTimeout(() => {
        flushSave()
      }, CONTENT_DEBOUNCE_MS)
    },
    [normalizedDocumentId, orgId, flushSave]
  )

  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current)
      flushSave()
    }
  }, [flushSave])

  const handleTitleChange = useCallback(
    (newTitle: string) => {
      setLocalTitle(newTitle)
      if (titleTimeoutRef.current) clearTimeout(titleTimeoutRef.current)
      titleTimeoutRef.current = setTimeout(() => {
        if (!normalizedDocumentId || !orgId) return
        updateDocument({
          id: normalizedDocumentId,
          title: newTitle || "Новая заметка",
          userId: orgId,
          lastEditor: username,
          lastEditTime: getCurrentEditTime(),
        }).then(() => {
          queryClient.invalidateQueries({ queryKey: ["documents", "sidebar", orgId] })
        })
      }, TITLE_DEBOUNCE_MS)
    },
    [normalizedDocumentId, orgId, queryClient, username]
  )

  const handleIconChange = useCallback(
    (icon: string) => {
      if (!normalizedDocumentId || !orgId) return
      updateDocument({
        id: normalizedDocumentId,
        icon,
        userId: orgId,
        lastEditor: username,
        lastEditTime: getCurrentEditTime(),
      }).then(() => {
        queryClient.invalidateQueries({ queryKey: ["document", normalizedDocumentId] })
        queryClient.invalidateQueries({ queryKey: ["documents", "sidebar", orgId] })
      })
    },
    [normalizedDocumentId, orgId, queryClient, username]
  )

  const handleRemoveIcon = useCallback(() => {
    if (!normalizedDocumentId || !orgId) return
    removeIcon({
      id: normalizedDocumentId,
      userId: orgId,
    }).then(() => {
      queryClient.invalidateQueries({ queryKey: ["document", normalizedDocumentId] })
      queryClient.invalidateQueries({ queryKey: ["documents", "sidebar", orgId] })
    })
  }, [normalizedDocumentId, orgId, queryClient])

  const handleSelectCover = useCallback(
    (url: string) => {
      if (!normalizedDocumentId || !orgId) return
      updateDocument({
        id: normalizedDocumentId,
        coverImage: url,
        userId: orgId,
        lastEditor: username,
        lastEditTime: getCurrentEditTime(),
      }).then(() => {
        queryClient.invalidateQueries({ queryKey: ["document", normalizedDocumentId] })
      })
    },
    [normalizedDocumentId, orgId, queryClient, username]
  )

  const handleRemoveCover = useCallback(async () => {
    if (!normalizedDocumentId || !orgId) return

    if (document?.coverImage) {
      try {
        await deleteFile(orgId, document.coverImage)
      } catch (err) {
        console.error("Failed to delete cover file:", err)
      }
    }

    const promise = removeCover({
      id: normalizedDocumentId,
      userId: orgId,
    }).then(() => {
      queryClient.invalidateQueries({ queryKey: ["document", normalizedDocumentId] })
    })

    toast.promise(promise, {
      loading: "Удаление обложки...",
      success: "Обложка удалена",
      error: "Ошибка при удалении обложки",
    })
  }, [normalizedDocumentId, orgId, document?.coverImage, queryClient])

  const handleUploadCoverFile = useCallback(
    async (file: File): Promise<string> => {
      if (!normalizedDocumentId || !orgId) {
        throw new Error("Missing document or user ID")
      }

      const userdata = isOrg ? await getOrgById(orgId) : await getUserById(orgId)
      const userSize = getPlanLimits(Number(userdata?.premium ?? 0), isOrg).uploadMb
      const maxSize = userSize * 1024 * 1024

      if (file.size > maxSize) {
        toast.error(`Размер файла не может превышать ${userSize} МБ`)
        throw new Error("File too large")
      }

      const fileUrl = await uploadFile(orgId, normalizedDocumentId, avatar, username, file)
      if (!fileUrl) {
        throw new Error("Upload failed")
      }

      await updateDocument({
        id: normalizedDocumentId,
        coverImage: fileUrl,
        userId: orgId,
        lastEditor: username,
        lastEditTime: getCurrentEditTime(),
      })

      queryClient.invalidateQueries({ queryKey: ["document", normalizedDocumentId] })

      return fileUrl
    },
    [normalizedDocumentId, orgId, isOrg, avatar, username, queryClient]
  )

  if (normalizedDocumentId === null || (documentError && document === undefined)) {
    return <Error404 />
  }

  if (isDocumentLoading || document === undefined) {
    return (
      <div className="flex h-full items-center justify-center bg-background" role="status">
        <LoadingBulb size={80} alt="Загрузка заметки" />
      </div>
    )
  }

  if (document === null) {
    return <Error404 />
  }

  const isArchived = Boolean(document.isArchived || document.isAcrhived)

  return (
    <div className="relative pb-40">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="pointer-events-none absolute -left-16 top-16 h-48 w-48 rounded-full bg-logo-yellow/10 blur-3xl" />
        <div className="pointer-events-none absolute -right-12 bottom-12 h-56 w-56 rounded-full bg-logo-cyan/8 blur-3xl" />
      </div>

      <main className="mx-auto w-full max-w-5xl lg:max-w-6xl xl:max-w-7xl 2xl:max-w-[1536px] px-4 py-6 sm:px-8 sm:py-10 transition-all">
        <section className="relative overflow-visible rounded-2xl bg-card shadow-sm transition-all focus-within:ring-2 focus-within:ring-primary/20">
          <CoverBanner
            coverUrl={document.coverImage ?? null}
            preview={isArchived}
            onOpenModal={() => setIsCoverModalOpen(true)}
            onRemoveCover={handleRemoveCover}
          />

          <EditorHeader
            title={localTitle}
            onChangeTitle={handleTitleChange}
            icon={document.icon ?? null}
            onChangeIcon={handleIconChange}
            onRemoveIcon={handleRemoveIcon}
            hasCover={Boolean(document.coverImage)}
            onAddCover={() => setIsCoverModalOpen(true)}
            preview={isArchived}
            onEnterPress={() => {
              if (editorRef.current) {
                editorRef.current.chain().focus("start").run()
              }
            }}
          />

          <Editor
            initialContent={document.content ?? undefined}
            onChange={onChange}
            editable={!isArchived}
            documentId={document.id || document._id}
            documentTitle={localTitle || document.title || ""}
            saveStatus={saveStatus}
            onEditorReady={(editor) => {
              editorRef.current = editor
            }}
          />
        </section>

        <CoverModal
          isOpen={isCoverModalOpen}
          onClose={() => setIsCoverModalOpen(false)}
          currentCoverUrl={document.coverImage ?? null}
          onSelectCover={handleSelectCover}
          onRemoveCover={handleRemoveCover}
          onUploadFile={handleUploadCoverFile}
        />
      </main>
    </div>
  )
}
