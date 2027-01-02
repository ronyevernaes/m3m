import { useEffect, useState, useRef } from 'react';
import { useVault } from './hooks/useVault';
import { useIndexUpdates } from './hooks/useIndexUpdates';
import { useTabSession } from './hooks/useTabSession';
import { useVaultRegistry } from './hooks/useVaultRegistry';
import { Sidebar } from './components/sidebar/Sidebar';
import { Editor } from './components/editor/Editor';
import { TabBar } from './components/editor/TabBar';
import { ContextPanel } from './components/context-panel/ContextPanel';
import { WelcomeScreen } from './components/vault/WelcomeScreen';
import { VaultSwitcher } from './components/vault/VaultSwitcher';
import { NewVaultDialog } from './components/vault/NewVaultDialog';
import { SettingsDialog } from './components/settings/SettingsDialog';
import { UpdateBanner } from './components/update/UpdateBanner';
import { useUpdater } from './hooks/useUpdater';
import { SidePanel } from './components/layout/SidePanel';
import { useUiStore } from './store/ui';
import { useVaultStore } from './store/vault';
import { useSettingsStore } from './store/settings';
import { useVaultSettingsStore } from './store/vaultSettings';
import { FONT_SIZE_PX, FONT_FAMILY_CSS } from './types/settings';
import { useTour } from './hooks/useTour';
import { ONBOARDING_TOUR_ID, EDITOR_TOUR_ID } from './lib/tours';
import { ChangelogDialog } from './components/changelog/ChangelogDialog';
import { version } from '../package.json';

export default function App() {
  const { currentNote, vaultPath, loadNotes, openNote, newNote, saveAllDirtyTabs, closeTab, switchTab, openTabs, activeTabPath } = useVault();
  const {
    vaults,
    activeVaultId,
    registryLoading,
    loadVaults,
    createNewVault,
    openExistingVault,
    switchVault,
    renameVaultEntry,
    removeVaultEntry,
    revealVaultEntry,
  } = useVaultRegistry();
  const { setSelectedTag, setSelectedFolder, sidebarWidth, contextPanelWidth, setSidebarWidth, setContextPanelWidth, completedTours } = useUiStore();
  const { startTour } = useTour();
  const { settings, loadSettings } = useSettingsStore();
  const { update, isInstalling, dismissed, install, dismiss } = useUpdater();
  const { vaultSettings, loaded: vaultSettingsLoaded } = useVaultSettingsStore();
  const [showNewVaultDialog, setShowNewVaultDialog] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showChangelog, setShowChangelog] = useState(() => {
    const { lastSeenVersion, setLastSeenVersion } = useUiStore.getState();
    if (lastSeenVersion !== version) {
      setLastSeenVersion(version);
      return true;
    }
    return false;
  });
  const justCreatedNoteRef = useRef(false);

  const saveAllDirtyTabsRef = useRef(saveAllDirtyTabs);
  useEffect(() => { saveAllDirtyTabsRef.current = saveAllDirtyTabs; }, [saveAllDirtyTabs]);

  useEffect(() => {
    let unlisten: (() => void) | undefined;
    const setup = async () => {
      const { getCurrentWindow } = await import('@tauri-apps/api/window');
      const appWindow = getCurrentWindow();
      unlisten = await appWindow.onCloseRequested(async (event) => {
        event.preventDefault();
        try {
          await saveAllDirtyTabsRef.current();
        } finally {
          appWindow.destroy();
        }
      });
    };
    setup();
    return () => { unlisten?.(); };
  }, []);

  // Load settings first, then vaults so the restoreLastVault setting is available.
  useEffect(() => {
    loadSettings().then(() => {
      const { settings: s } = useSettingsStore.getState();
      loadVaults(s.restoreLastVault);
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps


  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'light');
    if (settings.theme !== 'system') root.classList.add(settings.theme);
  }, [settings.theme]);

  useEffect(() => {
    document.documentElement.style.setProperty(
      '--editor-font-size',
      FONT_SIZE_PX[settings.editorFontSize],
    );
  }, [settings.editorFontSize]);

  useEffect(() => {
    document.documentElement.style.setProperty(
      '--editor-font-family',
      FONT_FAMILY_CSS[settings.editorFontFamily],
    );
  }, [settings.editorFontFamily]);

  useEffect(() => {
    if (vaultSettingsLoaded) {
      document.documentElement.style.setProperty('--editor-line-width', `${vaultSettings.lineWidth}ch`);
    } else {
      document.documentElement.style.removeProperty('--editor-line-width');
    }
  }, [vaultSettingsLoaded, vaultSettings.lineWidth]);

  const closeTabRef = useRef(closeTab);
  useEffect(() => { closeTabRef.current = closeTab; }, [closeTab]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === ',') {
        e.preventDefault();
        setShowSettings((v) => !v);
      }
      if ((e.metaKey || e.ctrlKey) && e.code === 'Backslash') {
        e.preventDefault();
        const side = e.shiftKey ? 'right' : 'left';
        // The details panel only exists while a note is open.
        if (side === 'left' || useVaultStore.getState().currentNote) {
          useUiStore.getState().togglePanel(side);
        }
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'w') {
        const { activeTabPath: path } = useVaultStore.getState();
        if (path) {
          e.preventDefault();
          closeTabRef.current(path);
        }
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  // When vault path changes, reload notes.
  useEffect(() => {
    if (vaultPath) {
      setSelectedTag(null);
      setSelectedFolder('');
      loadNotes();
    }
  }, [vaultPath]); // eslint-disable-line react-hooks/exhaustive-deps

  useIndexUpdates(loadNotes);
  useTabSession();

  // Fire the onboarding tour once, on first vault view open.
  useEffect(() => {
    if (!vaultPath) return;
    if (completedTours.includes(ONBOARDING_TOUR_ID)) return;
    requestAnimationFrame(() => {
      if (!document.querySelector('[data-tour="vault-switcher"]')) return;
      startTour(ONBOARDING_TOUR_ID);
    });
  }, [vaultPath]); // eslint-disable-line react-hooks/exhaustive-deps

  // Fire the editor tour once, immediately after the user creates their first note.
  useEffect(() => {
    if (!currentNote || !justCreatedNoteRef.current) return;
    justCreatedNoteRef.current = false;
    if (completedTours.includes(EDITOR_TOUR_ID)) return;
    requestAnimationFrame(() => {
      if (!document.querySelector('[data-tour="editor-toolbar"]')) return;
      startTour(EDITOR_TOUR_ID);
    });
  }, [currentNote]); // eslint-disable-line react-hooks/exhaustive-deps

  // First launch: no vaults registered.
  if (!registryLoading && vaults.length === 0) {
    return (
      <WelcomeScreen
        onCreateNew={createNewVault}
        onOpenExisting={openExistingVault}
      />
    );
  }

  return (
    <div className="flex h-screen w-screen overflow-clip bg-background">
      <SidePanel side="left" label="notes panel" width={sidebarWidth} onResize={setSidebarWidth} className="print:hidden">
        <Sidebar
          width={sidebarWidth}
          vaultSwitcher={
            <VaultSwitcher
              vaults={vaults}
              activeVaultId={activeVaultId}
              onSwitch={switchVault}
              onRename={renameVaultEntry}
              onRemove={removeVaultEntry}
              onReveal={revealVaultEntry}
              onCreateNew={() => setShowNewVaultDialog(true)}
            />
          }
          onNewNote={() => { justCreatedNoteRef.current = true; newNote(); }}
          onShowChangelog={() => setShowChangelog(true)}
        />
      </SidePanel>

      <main className="flex-1 flex flex-col overflow-hidden">
        {openTabs.length > 0 && (
          <TabBar
            tabs={openTabs.map((t) => ({
              path: t.note.path,
              title: t.note.frontmatter.title,
              isDirty: t.isDirty,
            }))}
            activeTabPath={activeTabPath}
            onTabClick={switchTab}
            onTabClose={closeTab}
            className="print:hidden"
          />
        )}
        <Editor onSettingsClick={() => setShowSettings(true)} />
      </main>

      {currentNote && (
        <SidePanel side="right" label="details panel" width={contextPanelWidth} onResize={setContextPanelWidth} className="print:hidden">
          <ContextPanel onOpenNote={openNote} width={contextPanelWidth} />
        </SidePanel>
      )}

      {showNewVaultDialog && (
        <NewVaultDialog
          onConfirm={async (name, path, color) => {
            await createNewVault(name, path, color);
            setShowNewVaultDialog(false);
          }}
          onCancel={() => setShowNewVaultDialog(false)}
          defaultPath={settings.defaultVaultLocation}
        />
      )}

      {showSettings && <SettingsDialog onClose={() => setShowSettings(false)} />}

      {showChangelog && <ChangelogDialog onClose={() => setShowChangelog(false)} />}

      {update && !dismissed && (
        <UpdateBanner
          update={update}
          isInstalling={isInstalling}
          onInstall={install}
          onDismiss={dismiss}
        />
      )}
    </div>
  );
}
