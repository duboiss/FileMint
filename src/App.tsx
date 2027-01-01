import { lazy, Suspense, useState } from 'react';
import { useFileMintStore } from './store/useFileMintStore';
import { useAppEvents } from './hooks/useAppEvents';
import { Header } from './components/Header';
import { Dropzone } from './components/Dropzone';
import { StudioWorkspace } from './components/studio/StudioWorkspace';
import { Notifications } from './components/shell/Notifications';
import './components/shell/shell.css';

const BatchProgress = lazy(() =>
  import('./components/BatchProgress').then((m) => ({ default: m.BatchProgress }))
);
const ResultsSummary = lazy(() =>
  import('./components/ResultsSummary').then((m) => ({ default: m.ResultsSummary }))
);
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal }))
);
const WelcomeLanguageModal = lazy(() =>
  import('./components/WelcomeLanguageModal').then((m) => ({ default: m.WelcomeLanguageModal }))
);
const QuickDropScreen = lazy(() =>
  import('./components/QuickDropScreen').then((m) => ({ default: m.QuickDropScreen }))
);

export function App() {
  const dragging = useAppEvents();
  const screen = useFileMintStore((state) =>
    state.screen === 'home' && state.files.length ? 'config' : state.screen
  );
  const showProgress = useFileMintStore((state) => state.batchRunning && !state.batchSummary);
  const settingsOpen = useFileMintStore((state) => state.settingsOpen);
  const showWelcomeModal = useFileMintStore((state) => state.showWelcomeModal);
  const [settingsSection, setSettingsSection] = useState<'general' | 'watch' | 'video'>('general');

  function openSettings(section: typeof settingsSection) {
    setSettingsSection(section);
    useFileMintStore.getState().setSettingsOpen(true);
  }

  return (
    <>
      <Header onSettings={openSettings} />
      <main className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
        <Suspense fallback={null}>
          {screen === 'home' && <Dropzone nativeDrag={dragging} onVideoSettings={() => openSettings('video')} />}
          {screen === 'config' && <StudioWorkspace nativeDrag={dragging} />}
          {screen === 'quick_drop' && <QuickDropScreen nativeDrag={dragging} />}
          {screen === 'results' && (showProgress ? <BatchProgress /> : <ResultsSummary />)}
        </Suspense>
      </main>
      <Suspense fallback={null}>
        {settingsOpen && <SettingsModal initialSection={settingsSection} />}
        {showWelcomeModal && <WelcomeLanguageModal />}
      </Suspense>
      <Notifications />
    </>
  );
}

export default App;
