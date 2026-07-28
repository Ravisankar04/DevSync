import { create } from 'zustand';

export type OpenTab = {
  fileId: string;
  name: string;
  path: string;
  language: string;
};

type EditorState = {
  openTabs: OpenTab[];
  activeFileId: string | null;
  splitFileId: string | null;
  contents: Record<string, string>;
  sidebarOpen: boolean;
  chatOpen: boolean;
  aiOpen: boolean;
  versionsOpen: boolean;
  theme: 'vs-dark' | 'light';
  wordWrap: boolean;
  minimap: boolean;
  openFile: (tab: OpenTab) => void;
  closeFile: (fileId: string) => void;
  setActive: (fileId: string) => void;
  setSplit: (fileId: string | null) => void;
  setContent: (fileId: string, content: string) => void;
  getContent: (fileId: string | null) => string;
  toggle: (key: 'sidebarOpen' | 'chatOpen' | 'aiOpen' | 'versionsOpen' | 'wordWrap' | 'minimap') => void;
  setTheme: (theme: 'vs-dark' | 'light') => void;
};

export const useEditorStore = create<EditorState>((set, get) => ({
  openTabs: [],
  activeFileId: null,
  splitFileId: null,
  contents: {},
  sidebarOpen: true,
  chatOpen: false,
  aiOpen: false,
  versionsOpen: false,
  theme: 'vs-dark',
  wordWrap: true,
  minimap: true,
  openFile: (tab) => {
    const exists = get().openTabs.some((t) => t.fileId === tab.fileId);
    set({
      openTabs: exists ? get().openTabs : [...get().openTabs, tab],
      activeFileId: tab.fileId,
    });
  },
  closeFile: (fileId) => {
    const tabs = get().openTabs.filter((t) => t.fileId !== fileId);
    const active =
      get().activeFileId === fileId ? (tabs[tabs.length - 1]?.fileId ?? null) : get().activeFileId;
    const { [fileId]: _removed, ...rest } = get().contents;
    set({
      openTabs: tabs,
      activeFileId: active,
      splitFileId: get().splitFileId === fileId ? null : get().splitFileId,
      contents: rest,
    });
  },
  setActive: (fileId) => set({ activeFileId: fileId }),
  setSplit: (fileId) => set({ splitFileId: fileId }),
  setContent: (fileId, content) =>
    set({ contents: { ...get().contents, [fileId]: content } }),
  getContent: (fileId) => (fileId ? get().contents[fileId] ?? '' : ''),
  toggle: (key) => set({ [key]: !get()[key] }),
  setTheme: (theme) => set({ theme }),
}));
