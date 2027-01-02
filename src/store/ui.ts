import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { remapPath } from '../lib/notePath';

export type ContextPanelTab = 'details' | 'links' | 'insights' | 'agent' | 'outline';

export type NoteView = 'tree' | 'flat';

export type PanelSide = 'left' | 'right';

/** The unpinned panel floating over the editor. A peek (not held) closes when the pointer leaves. */
export interface OpenPanel {
  side: PanelSide;
  held: boolean;
}

export interface TabSession {
  paths: string[];
  active: string | null;
}

const PANEL_MIN = 180;
const PANEL_MAX = 480;
const clamp = (w: number) => Math.max(PANEL_MIN, Math.min(PANEL_MAX, w));

interface UiState {
  noteView: NoteView;
  setNoteView: (view: NoteView) => void;
  /** Expanded tree folders, per vault path. */
  expandedFolders: Record<string, string[]>;
  setFolderExpanded: (vaultPath: string, folder: string, expanded: boolean) => void;
  /** Follows a moved folder, or forgets a deleted one when `to` is null. */
  remapFolders: (vaultPath: string, from: string, to: string | null) => void;
  /** Where new notes are created; empty for the vault root. */
  selectedFolder: string;
  setSelectedFolder: (folder: string) => void;
  selectedTag: string | null;
  setSelectedTag: (tag: string | null) => void;
  sidebarWidth: number;
  contextPanelWidth: number;
  contextPanelTab: ContextPanelTab;
  /** Pinned panels take room in the layout; unpinned ones float over the editor. */
  pinnedPanels: Record<PanelSide, boolean>;
  openPanel: OpenPanel | null;
  setPanelPinned: (side: PanelSide, pinned: boolean) => void;
  /** Shortcut behaviour: unpins a pinned panel, otherwise opens or closes the floating one. */
  togglePanel: (side: PanelSide) => void;
  /** Holds an unpinned panel open. */
  revealPanel: (side: PanelSide) => void;
  peekPanel: (side: PanelSide) => void;
  endPeek: (side: PanelSide) => void;
  closePanel: (side: PanelSide) => void;
  advancedSearchOpen: boolean;
  setSidebarWidth: (w: number) => void;
  setContextPanelWidth: (w: number) => void;
  setContextPanelTab: (tab: ContextPanelTab) => void;
  setAdvancedSearchOpen: (open: boolean) => void;
  scrollToHeading: ((key: string) => void) | null;
  registerScrollToHeading: (fn: ((key: string) => void) | null) => void;
  collapsedSections: Record<string, string[]>;
  toggleSectionCollapsed: (noteId: string, key: string) => void;
  setCollapsedSections: (noteId: string, keys: string[]) => void;
  /** Open tabs, per vault path. */
  tabSessions: Record<string, TabSession>;
  setTabSession: (vaultPath: string, session: TabSession) => void;
  completedTours: string[];
  markTourCompleted: (id: string) => void;
  resetTour: (id: string) => void;
  lastSeenVersion: string;
  setLastSeenVersion: (v: string) => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set, get) => ({
      noteView: 'tree',
      setNoteView: (noteView) => set({ noteView }),
      expandedFolders: {},
      setFolderExpanded: (vaultPath, folder, expanded) =>
        set((s) => {
          const others = (s.expandedFolders[vaultPath] ?? []).filter((f) => f !== folder);
          const next = expanded ? [...others, folder] : others;
          return { expandedFolders: { ...s.expandedFolders, [vaultPath]: next } };
        }),
      remapFolders: (vaultPath, from, to) =>
        set((s) => {
          const follow = (folder: string): string[] => {
            const next = remapPath(folder, from, to ?? '');
            if (next === folder) return [folder];
            return to === null ? [] : [next];
          };
          const [selectedFolder = ''] = follow(s.selectedFolder);
          const expanded = (s.expandedFolders[vaultPath] ?? []).flatMap(follow);
          return {
            selectedFolder,
            expandedFolders: { ...s.expandedFolders, [vaultPath]: expanded },
          };
        }),
      selectedFolder: '',
      setSelectedFolder: (selectedFolder) => set({ selectedFolder }),
      selectedTag: null,
      setSelectedTag: (tag) => set({ selectedTag: tag }),
      sidebarWidth: 256,
      contextPanelWidth: 256,
      contextPanelTab: 'details',
      pinnedPanels: { left: true, right: true },
      openPanel: null,
      setPanelPinned: (side, pinned) =>
        set((s) => ({
          pinnedPanels: { ...s.pinnedPanels, [side]: pinned },
          openPanel: s.openPanel?.side === side ? null : s.openPanel,
        })),
      togglePanel: (side) => {
        const { pinnedPanels, openPanel, setPanelPinned, revealPanel, closePanel } = get();
        if (pinnedPanels[side]) setPanelPinned(side, false);
        else if (openPanel?.side === side) closePanel(side);
        else revealPanel(side);
      },
      revealPanel: (side) =>
        set((s) => (s.pinnedPanels[side] ? s : { openPanel: { side, held: true } })),
      peekPanel: (side) =>
        set((s) => (s.pinnedPanels[side] || s.openPanel?.held ? s : { openPanel: { side, held: false } })),
      endPeek: (side) =>
        set((s) => (s.openPanel?.side === side && !s.openPanel.held ? { openPanel: null } : s)),
      closePanel: (side) =>
        set((s) => (s.openPanel?.side === side ? { openPanel: null } : s)),
      advancedSearchOpen: false,
      setSidebarWidth: (w) => set({ sidebarWidth: clamp(w) }),
      setContextPanelWidth: (w) => set({ contextPanelWidth: clamp(w) }),
      setContextPanelTab: (tab) => set({ contextPanelTab: tab }),
      setAdvancedSearchOpen: (open) => set({ advancedSearchOpen: open }),
      scrollToHeading: null,
      registerScrollToHeading: (fn) => set({ scrollToHeading: fn }),
      collapsedSections: {},
      toggleSectionCollapsed: (noteId, key) =>
        set((s) => {
          const current = s.collapsedSections[noteId] ?? []
          const next = current.includes(key)
            ? current.filter((k) => k !== key)
            : [...current, key]
          return { collapsedSections: { ...s.collapsedSections, [noteId]: next } }
        }),
      tabSessions: {},
      setTabSession: (vaultPath, session) =>
        set((s) => ({ tabSessions: { ...s.tabSessions, [vaultPath]: session } })),
      setCollapsedSections: (noteId, keys) =>
        set((s) => ({ collapsedSections: { ...s.collapsedSections, [noteId]: keys } })),
      completedTours: [],
      markTourCompleted: (id) =>
        set((s) => ({
          completedTours: s.completedTours.includes(id) ? s.completedTours : [...s.completedTours, id],
        })),
      resetTour: (id) =>
        set((s) => ({ completedTours: s.completedTours.filter((t) => t !== id) })),
      lastSeenVersion: '',
      setLastSeenVersion: (v) => set({ lastSeenVersion: v }),
    }),
    {
      name: 'm3m-ui',
      partialize: (s) => ({
        noteView: s.noteView,
        expandedFolders: s.expandedFolders,
        sidebarWidth: s.sidebarWidth,
        contextPanelWidth: s.contextPanelWidth,
        contextPanelTab: s.contextPanelTab,
        pinnedPanels: s.pinnedPanels,
        advancedSearchOpen: s.advancedSearchOpen,
        collapsedSections: s.collapsedSections,
        tabSessions: s.tabSessions,
        completedTours: s.completedTours,
        lastSeenVersion: s.lastSeenVersion,
      }),
    }
  )
);
