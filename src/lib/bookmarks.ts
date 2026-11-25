import type { BookmarkItem } from '../types/radio';

const STORAGE_KEY = 'shabahang_bookmarks_v1';

export function loadBookmarks(): BookmarkItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is BookmarkItem =>
        Boolean(item && typeof item.id === 'string' && typeof item.firstLine === 'string')
    );
  } catch {
    return [];
  }
}

export function saveBookmarks(items: BookmarkItem[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore quota or storage restriction errors cleanly
  }
}

export function makeBookmarkId(poemId: number, firstLine: string): string {
  return `${poemId}::${firstLine.trim().slice(0, 48)}`;
}
