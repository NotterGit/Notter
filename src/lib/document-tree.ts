export interface DocumentTreeItem {
  id: string;
  _id: string;
  title: string;
  userId: string;
  icon?: string | null;
  coverImage?: string | null;
  isArchived?: boolean;
  isAcrhived?: boolean;
  isPublished?: boolean;
  isPrivate?: boolean;
  isPinned?: boolean;
  order?: number;
  parentDocument?: string | null;
  parentDocumentId?: string | null;
  shortId?: string | null;
  isShort?: boolean;
  content?: string | null;
  creatorName?: string | null;
  userName?: string | null;
  lastEditor?: string | null;
  lastEditTime?: string | null;
  verifed?: boolean;
  verified?: boolean;
  views?: number;
  createdAt?: Date | string;
  _creationTime?: number;
}

export interface FlatTreeItem {
  doc: DocumentTreeItem;
  level: number;
  hasChildren: boolean;
  isExpanded: boolean;
  parentId?: string;
}

export function buildChildrenMap(
  documents?: DocumentTreeItem[]
): Map<string, DocumentTreeItem[]> {
  const map = new Map<string, DocumentTreeItem[]>();
  if (!documents) return map;

  for (const doc of documents) {
    const parentKey = (doc.parentDocument || doc.parentDocumentId) ? String(doc.parentDocument || doc.parentDocumentId) : "root";
    const list = map.get(parentKey) || [];
    list.push(doc);
    map.set(parentKey, list);
  }

  for (const list of map.values()) {
    list.sort((a, b) => {
      const aPinned = Boolean(a.isPinned);
      const bPinned = Boolean(b.isPinned);
      if (aPinned !== bPinned) {
        return aPinned ? -1 : 1;
      }
      const orderDiff = (a.order ?? 0) - (b.order ?? 0);
      if (orderDiff !== 0) return orderDiff;
      const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return aTime - bTime;
    });
  }

  return map;
}

export function isDescendant(
  ancestorId: string,
  targetId?: string,
  allDocs?: DocumentTreeItem[]
): boolean {
  if (!targetId || targetId === "root") return false;
  if (targetId === ancestorId) return true;
  if (!allDocs) return false;

  let current: string | undefined = targetId;
  const visited = new Set<string>();

  while (current && current !== "root") {
    if (current === ancestorId) return true;
    if (visited.has(current)) break;
    visited.add(current);

    const doc = allDocs.find((d) => d.id === current || d._id === current);
    current = doc?.parentDocument || doc?.parentDocumentId ? String(doc.parentDocument || doc.parentDocumentId) : undefined;
  }

  return false;
}

export function flattenTree(
  parentId: string,
  level: number,
  childrenMap: Map<string, DocumentTreeItem[]>,
  expanded: Record<string, boolean>,
  draggingDocId: string | null | Set<string>
): FlatTreeItem[] {
  const children = childrenMap.get(parentId) || [];
  const result: FlatTreeItem[] = [];

  for (const doc of children) {
    const docId = doc.id || doc._id;
    const docChildren = childrenMap.get(docId) || [];
    const hasChildren = docChildren.length > 0;
    const isDocExpanded = Boolean(expanded[docId]);
    const isBeingDragged =
      draggingDocId instanceof Set
        ? draggingDocId.has(docId)
        : draggingDocId === docId;

    result.push({
      doc,
      level,
      hasChildren,
      isExpanded: isDocExpanded,
      parentId: doc.parentDocument || doc.parentDocumentId ? String(doc.parentDocument || doc.parentDocumentId) : undefined,
    });

    if (isDocExpanded && !isBeingDragged) {
      result.push(
        ...flattenTree(docId, level + 1, childrenMap, expanded, draggingDocId)
      );
    }
  }

  return result;
}

export function getTargetPlacement(
  draggedDocId: string | Set<string>,
  destIndex: number,
  visibleItems: FlatTreeItem[],
  childrenMap: Map<string, DocumentTreeItem[]>
): { targetParentId?: string; targetOrder: number } {
  const isExcluded = (id: string) =>
    draggedDocId instanceof Set ? draggedDocId.has(id) : id === draggedDocId;

  const remaining = visibleItems.filter((item) => !isExcluded(item.doc.id || item.doc._id));

  if (destIndex === 0) {
    const first = remaining[0];
    return {
      targetParentId: first ? first.parentId : undefined,
      targetOrder: 0,
    };
  }

  if (destIndex >= remaining.length) {
    const last = remaining[remaining.length - 1];
    const parentIdKey = last?.parentId ?? "root";
    const siblings = (childrenMap.get(parentIdKey) || []).filter((d) => !isExcluded(d.id || d._id));
    return {
      targetParentId: last?.parentId,
      targetOrder: siblings.length,
    };
  }

  const prev = remaining[destIndex - 1];
  const next = remaining[destIndex];

  if (prev && prev.isExpanded && next && next.parentId === (prev.doc.id || prev.doc._id)) {
    return {
      targetParentId: prev.doc.id || prev.doc._id,
      targetOrder: 0,
    };
  }

  if (next) {
    const parentIdKey = next.parentId ?? "root";
    const siblings = (childrenMap.get(parentIdKey) || []).filter((d) => !isExcluded(d.id || d._id));
    const nextSiblingIndex = siblings.findIndex((d) => (d.id || d._id) === (next.doc.id || next.doc._id));
    const targetOrder = nextSiblingIndex !== -1 ? nextSiblingIndex : siblings.length;
    return {
      targetParentId: next.parentId,
      targetOrder,
    };
  }

  const parentIdKey = prev?.parentId ?? "root";
  const siblings = (childrenMap.get(parentIdKey) || []).filter((d) => !isExcluded(d.id || d._id));
  const prevSiblingIndex = siblings.findIndex((d) => (d.id || d._id) === (prev.doc.id || prev.doc._id));
  return {
    targetParentId: prev?.parentId,
    targetOrder: prevSiblingIndex !== -1 ? prevSiblingIndex + 1 : siblings.length,
  };
}

export function getReorderUpdates(
  movingDocs: DocumentTreeItem[],
  targetParentId: string | undefined,
  targetOrder: number,
  childrenMap: Map<string, DocumentTreeItem[]>
) {
  const movingIds = new Set(movingDocs.map((doc) => doc._id));
  const targetParentKey = targetParentId ?? "root";
  const affectedParents = new Set(
    movingDocs.map((doc) => doc.parentDocument || doc.parentDocumentId || "root")
  );
  affectedParents.add(targetParentKey);

  return Array.from(affectedParents).flatMap((parentKey) => {
    const currentSiblings = childrenMap.get(parentKey) || [];
    const nextSiblings = currentSiblings.filter((doc) => !movingIds.has(doc._id));

    if (parentKey === targetParentKey) {
      const clampedOrder = Math.max(0, Math.min(targetOrder, nextSiblings.length));
      nextSiblings.splice(clampedOrder, 0, ...movingDocs);
    }

    // Pinned notes are always shown before unpinned notes, regardless of their stored order.
    const visibleSiblings = [
      ...nextSiblings.filter((doc) => doc.isPinned),
      ...nextSiblings.filter((doc) => !doc.isPinned),
    ];

    if (
      visibleSiblings.length === currentSiblings.length &&
      visibleSiblings.every((doc, index) => doc._id === currentSiblings[index]._id)
    ) {
      return [];
    }

    return nextSiblings.map((doc, index) => ({
      id: doc._id,
      order: index,
      parentDocument: parentKey === "root" ? null : parentKey,
    }));
  });
}
