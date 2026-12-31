'use client';

import { useRouter } from "next/navigation";
import { useOrganization, useUser } from "@clerk/nextjs";
import { useWorkspaceAdmin } from "@/components/hooks/use-workspace-admin";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { API } from "@/config/routing/api.route";
import { fetcher } from "@/lib/fetcher";
import { archiveDocument } from "@/actions/archive-document";
import { restoreDocument } from "@/actions/restore-document";
import { updateDocument } from "@/actions/update-document";
import { useAction } from "@/hooks/use-action";
import { toast } from "react-hot-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuPortal,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Activity, Archive, Download, FileJson, FileText, FolderInput, MoreHorizontal, Pin, PinOff, Undo, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useEffect, useState } from "react";
import { useMoveNote } from "@/components/hooks/use-move-note";
import { useAuditModal } from "@/components/hooks/use-audit-modal";

import { Dropzone, DropzoneContent, DropzoneEmptyState } from "@/components/ui/shadcn-io/dropzone";
import { getOrgById as getOrg } from "@/api/org";
import { getUserById as getUser } from "@/api/user";
import { pages } from "@/config/routing/pages.route";
import { formatLastEditTime, getCurrentEditTime } from "@/lib/last-edit-time";
import { tiptapJsonToMarkdown } from "@/lib/editor/tiptap-to-markdown";
import { convertBlockNoteToTiptap } from "@/lib/editor/migrate-blocknote";
import { markdownToTiptapDoc } from "@/lib/editor/markdown-to-tiptap";
import type { DocumentTreeItem, MenuProps } from "@/config/types/main.types";
import type { Org, User } from "@/config/types/api.types";
import { DOCUMENT_MENU_ITEM_CLASS, DOCUMENT_MENU_SURFACE_CLASS } from "@/config/const/components.const";
import { cn } from "@/lib/utils";

export function Menu({ documentId }: MenuProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useUser();
  const { organization } = useOrganization();
  const { isOrg, isAdmin } = useWorkspaceAdmin();
  const orgId = isOrg ? organization?.id as string : user?.id as string;

  const { execute: executeArchive } = useAction(archiveDocument, {
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["documents", "sidebar", orgId] });
      queryClient.invalidateQueries({ queryKey: ["documents", "trash", orgId] });
      queryClient.invalidateQueries({ queryKey: ["document", documentId] });
    },
  });

  const { execute: executeRestore } = useAction(restoreDocument, {
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["documents", "sidebar", orgId] });
      queryClient.invalidateQueries({ queryKey: ["documents", "trash", orgId] });
      queryClient.invalidateQueries({ queryKey: ["document", documentId] });
    },
  });

  const { execute: executeUpdate } = useAction(updateDocument, {
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["documents", "sidebar", orgId] });
      queryClient.invalidateQueries({ queryKey: ["document", documentId] });
    },
  });

  const { data: doc } = useQuery<DocumentTreeItem>({
    queryKey: ["document", documentId],
    queryFn: () => fetcher(API.DOCUMENTS.BY_ID(documentId, { userId: orgId })),
    enabled: Boolean(documentId && orgId),
  });

  const [uploadModalType, setUploadModalType] = useState<"json" | "md" | null>(null);
  const [profile, setProfile] = useState<User | Org | null>(null)
  const moveNote = useMoveNote();
  const auditModal = useAuditModal();

  const onMove = () => {
    if (!documentId) return;
    moveNote.onOpen(documentId);
  };

  useEffect(() => {
    const fetchProfile = async () => {
      if (isOrg) {
        const orgData = await getOrg(orgId);
        setProfile(orgData);
      } else {
        const userData = await getUser(orgId);
        setProfile(userData);
      }
    };

    fetchProfile();
  }, [orgId, isOrg]);

  const onTogglePin = () => {
    if (!doc) return;

    const isCurrentlyPinned = Boolean(doc.isPinned);
    const promise = executeUpdate({
      id: documentId,
      userId: orgId,
      isPinned: !isCurrentlyPinned,
      lastEditor: user?.username as string,
      lastEditTime: getCurrentEditTime(),
    });

    toast.promise(promise, {
      loading: isCurrentlyPinned ? "Открепляем заметку..." : "Закрепляем заметку...",
      success: isCurrentlyPinned ? "Заметка откреплена!" : "Заметка закреплена!",
      error: isCurrentlyPinned ? "Не удалось открепить заметку" : "Не удалось закрепить заметку",
    });
  };

  const onArchive = () => {
    if (isOrg && !isAdmin) {
      toast.error("Только администраторы могут архивировать заметки");
      return;
    }

    executeUpdate({
      id: documentId,
      userId: orgId,
      isPublished: false,
      lastEditor: user?.username as string,
      lastEditTime: getCurrentEditTime()
    }).catch(() => {})

    const promise = executeArchive({
      id: documentId,
      userId: orgId,
    });

    toast.promise(promise, {
      loading: "Перемещаем в архив...",
      success: "Заметка перемещена в архив!",
      error: "Не удалось переместить в архив",
    });

    router.push(pages.DASHBOARD());
  };

  const onRestore = () => {
    if (isOrg && !isAdmin) {
      toast.error("Только администраторы могут восстанавливать заметки");
      return;
    }

    executeUpdate({
      id: documentId,
      userId: orgId,
      lastEditor: user?.username as string,
      lastEditTime: getCurrentEditTime()
    }).catch(() => {})

    const promise = executeRestore({
      id: documentId,
      userId: orgId,
    });

    toast.promise(promise, {
      loading: "Восстанавливаем...",
      success: "Заметка восстановлена!",
      error: "Не удалось восстановить",
    });

    router.push(pages.DASHBOARD(documentId));
  };

  const downloadJson = () => {
    if (doc?.content && typeof window !== "undefined") {
      const parsedJson = JSON.parse(doc.content);
      const jsonContent = JSON.stringify(parsedJson, null, 2);
      const blob = new Blob([jsonContent], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${doc?.title || "note"}.json`;
      link.click();
      URL.revokeObjectURL(url);
    }
  };

  const downloadMd = () => {
    if (doc?.content && typeof window !== "undefined") {
      try {
        const tiptapDoc = convertBlockNoteToTiptap(doc.content);
        const mdContent = tiptapJsonToMarkdown(tiptapDoc);
        const blob = new Blob([mdContent], { type: "text/markdown;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `${doc?.title || "note"}.md`;
        link.click();
        URL.revokeObjectURL(url);
      } catch (err) {
        console.error(err);
        toast.error("Ошибка при создании Markdown файла");
      }
    }
  };

  const uploadJson = (files: File[]) => {
    if (files.length > 0) {
      const file = files[0];
      const reader = new FileReader();
      reader.onload = () => {
        if (reader.result) {
          const rawContent = reader.result as string;
          try {
            const parsed = JSON.parse(rawContent);
            let contentToSave = rawContent;
            if (parsed && typeof parsed === "object" && !Array.isArray(parsed) && parsed.content && !parsed.type) {
              contentToSave = typeof parsed.content === "string" ? parsed.content : JSON.stringify(parsed.content);
            }

            const promise = executeUpdate({
              id: documentId,
              userId: orgId,
              content: contentToSave,
              lastEditor: user?.username as string,
              lastEditTime: getCurrentEditTime()
            });

            toast.promise(promise, {
              success: "Заметка обновлена!",
              error: "Не удалось обновить заметку",
              loading: "Обновляем заметку..."
            });

            promise.then(() => {
              window.location.reload();
            });
          } catch {
            toast.error("Неверный формат JSON файла");
          }
        } else {
          toast.error("Ошибка чтения файла");
        }
      };
      reader.onerror = () => {
        toast.error("Ошибка при чтении файла");
      };
      reader.readAsText(file);
    }
  };

  const uploadMd = (files: File[]) => {
    if (files.length > 0) {
      const file = files[0];
      const reader = new FileReader();
      reader.onload = () => {
        if (reader.result) {
          const rawContent = reader.result as string;
          try {
            const tiptapDoc = markdownToTiptapDoc(rawContent);
            const contentToSave = JSON.stringify(tiptapDoc);

            const promise = executeUpdate({
              id: documentId,
              userId: orgId,
              content: contentToSave,
              lastEditor: user?.username as string,
              lastEditTime: getCurrentEditTime(),
            });

            toast.promise(promise, {
              success: "Заметка обновлена из Markdown!",
              error: "Не удалось обновить заметку",
              loading: "Обновляем заметку...",
            });

            promise.then(() => {
              window.location.reload();
            });
          } catch (err) {
            console.error(err);
            toast.error("Ошибка при обработке Markdown файла");
          }
        } else {
          toast.error("Ошибка чтения файла");
        }
      };
      reader.onerror = () => {
        toast.error("Ошибка при чтении файла");
      };
      reader.readAsText(file);
    }
  };

  const isPremiumUser = profile?.premium === 1 || profile?.premium === 2;
  const createdAt = doc?.createdAt ?? doc?._creationTime;
  const creatorName = doc?.userName || doc?.creatorName || "Пользователь";
  const editorName = doc?.lastEditor || "—";

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="sm" variant="ghost" aria-label="Действия с заметкой" className="h-8 rounded-lg hover:bg-black/5 dark:hover:bg-white/10">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          className={cn(DOCUMENT_MENU_SURFACE_CLASS, "w-72 max-w-[calc(100vw-1rem)] max-h-[var(--radix-dropdown-menu-content-available-height)] overflow-y-auto custom-scrollbar")}
          align="end"
          alignOffset={8}
          collisionPadding={8}
          forceMount
        >
          <DropdownMenuItem onSelect={onTogglePin} className={DOCUMENT_MENU_ITEM_CLASS}>
            {doc?.isPinned ? (
              <>
                <PinOff className="text-muted-foreground" />
                Открепить
              </>
            ) : (
              <>
                <Pin className="text-muted-foreground" />
                Закрепить
              </>
            )}
          </DropdownMenuItem>

          <DropdownMenuItem onSelect={onMove} className={DOCUMENT_MENU_ITEM_CLASS}>
            <FolderInput className="text-muted-foreground" />
            Переместить
          </DropdownMenuItem>

          <DropdownMenuItem
            onSelect={() => auditModal.onOpen(documentId, doc?.title)}
            className={DOCUMENT_MENU_ITEM_CLASS}
          >
            <Activity className="text-muted-foreground" />
            Журнал аудита
          </DropdownMenuItem>

          {isPremiumUser && (
            <>
              <DropdownMenuSeparator className="my-1" />

              <DropdownMenuSub>
                <DropdownMenuSubTrigger className={DOCUMENT_MENU_ITEM_CLASS}>
                  <Download className="text-muted-foreground" />
                  Экспортировать
                </DropdownMenuSubTrigger>
                <DropdownMenuPortal>
                  <DropdownMenuSubContent
                    className={cn(DOCUMENT_MENU_SURFACE_CLASS, "z-[100000] w-48 max-w-[calc(100vw-1rem)]")}
                    sideOffset={4}
                    collisionPadding={8}
                  >
                    <DropdownMenuItem onSelect={downloadJson} className={DOCUMENT_MENU_ITEM_CLASS}>
                      <FileJson className="text-muted-foreground" />
                      JSON (.json)
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={downloadMd} className={DOCUMENT_MENU_ITEM_CLASS}>
                      <FileText className="text-muted-foreground" />
                      Markdown (.md)
                    </DropdownMenuItem>
                  </DropdownMenuSubContent>
                </DropdownMenuPortal>
              </DropdownMenuSub>

              <DropdownMenuSub>
                <DropdownMenuSubTrigger className={DOCUMENT_MENU_ITEM_CLASS}>
                  <Upload className="text-muted-foreground" />
                  Импортировать
                </DropdownMenuSubTrigger>
                <DropdownMenuPortal>
                  <DropdownMenuSubContent
                    className={cn(DOCUMENT_MENU_SURFACE_CLASS, "z-[100000] w-48 max-w-[calc(100vw-1rem)]")}
                    sideOffset={4}
                    collisionPadding={8}
                  >
                    <DropdownMenuItem onSelect={() => setUploadModalType("json")} className={DOCUMENT_MENU_ITEM_CLASS}>
                      <FileJson className="text-muted-foreground" />
                      JSON (.json)
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => setUploadModalType("md")} className={DOCUMENT_MENU_ITEM_CLASS}>
                      <FileText className="text-muted-foreground" />
                      Markdown (.md)
                    </DropdownMenuItem>
                  </DropdownMenuSubContent>
                </DropdownMenuPortal>
              </DropdownMenuSub>
            </>
          )}

          {isAdmin && (
            <>
              <DropdownMenuSeparator className="my-1" />
              {!(doc?.isArchived ?? doc?.isAcrhived) ? (
                <DropdownMenuItem onSelect={onArchive} className={DOCUMENT_MENU_ITEM_CLASS}>
                  <Archive className="text-muted-foreground" />
                  Архивировать
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem onSelect={onRestore} className={DOCUMENT_MENU_ITEM_CLASS}>
                  <Undo className="text-muted-foreground" />
                  Восстановить
                </DropdownMenuItem>
              )}
            </>
          )}

          <DropdownMenuSeparator className="my-1" />

          <dl className="space-y-2 rounded-xl p-2.5 text-xs">
            <div className="flex items-start justify-between gap-3">
              <dt className="text-[11px] font-medium text-muted-foreground">Создана</dt>
              <dd className="min-w-0 text-right">
                <div className="break-words font-semibold text-foreground">{creatorName}</div>
                {createdAt && (
                  <div className="mt-0.5 text-[10px] text-muted-foreground tabular-nums" title={formatLastEditTime(createdAt)}>
                    {formatLastEditTime(createdAt, "compact")}
                  </div>
                )}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="text-[11px] font-medium text-muted-foreground">Изменена</dt>
              <dd className="min-w-0 text-right">
                <div className="break-words font-semibold text-foreground">{editorName}</div>
                {doc?.lastEditTime && (
                  <div className="mt-0.5 text-[10px] text-muted-foreground tabular-nums" title={formatLastEditTime(doc.lastEditTime)}>
                    {formatLastEditTime(doc.lastEditTime, "compact")}
                  </div>
                )}
              </dd>
            </div>
          </dl>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog
        open={Boolean(uploadModalType && isPremiumUser)}
        onOpenChange={(open) => {
          if (!open) setUploadModalType(null);
        }}
      >
        <DialogContent className="sm:max-w-md rounded-2xl border-0 bg-background/95 p-6 shadow-2xl backdrop-blur-xl dark:bg-zinc-950/95">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">
              {uploadModalType === "md" ? "Загрузить Markdown файл" : "Загрузить JSON файл"}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              {uploadModalType === "md"
                ? "Выберите или перетащите .md файл для обновления содержимого заметки"
                : "Выберите или перетащите .json файл для обновления содержимого заметки"}
            </DialogDescription>
          </DialogHeader>

          <div className="mt-2">
            <Dropzone
              accept={
                uploadModalType === "md"
                  ? { "text/markdown": [".md", ".markdown"], "text/plain": [".md", ".markdown"] }
                  : { "application/json": [".json"] }
              }
              maxFiles={1}
              onDrop={(acceptedFiles: File[]) => {
                if (uploadModalType === "md") {
                  uploadMd(acceptedFiles);
                } else {
                  uploadJson(acceptedFiles);
                }
                setUploadModalType(null);
              }}
              onError={(err) => {
                console.error(err);
                toast.error("Ошибка при выборе файла");
              }}
            >
              <DropzoneEmptyState />
              <DropzoneContent />
            </Dropzone>
          </div>

          <DialogFooter className="mt-4 sm:justify-end">
            <Button
              onClick={() => setUploadModalType(null)}
              className="w-full sm:w-auto rounded-xl"
              variant="outline"
            >
              Закрыть
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

Menu.Skeleton = function MenuSkeleton() {
  return <Skeleton className="h-8 w-8" />;
};
