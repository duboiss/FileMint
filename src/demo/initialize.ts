import { translations } from '../i18n/translations';
import { applyThemeToDom, useFileMintStore as store } from '../store/useFileMintStore';
import { resetPreview } from '../store/slices/previewSlice';
import { demoPhotos, sampleBatch } from './files';
import { demoSummary } from './summary';

function showSamples(kind?: 'image' | 'pdf', profileId = store.getState().defaultImagePreset) {
  const files = sampleBatch(kind);
  const { customProfiles, applyCustomProfile, refreshPreview } = store.getState();
  store.setState({
    ...resetPreview(),
    files,
    pdfMergeOrder: files.filter((file) => file.fileType === 'pdf').map((file) => file.path),
    screen: 'config',
    activePreviewIndex: 0,
  });
  if (customProfiles.some((profile) => profile.id === profileId)) applyCustomProfile(profileId);
  else void refreshPreview();
}

export function pickDemoFiles(kind?: 'image' | 'pdf' | 'video') {
  const { screen, quickDropFiles, quickDropType, addQuickDropFiles } = store.getState();
  if (screen !== 'quick_drop') {
    if (kind !== 'video') showSamples(kind);
    return;
  }

  const type = quickDropType ?? kind;
  if (type === 'pdf') return addQuickDropFiles(['/demo/Invoice-1.pdf', '/demo/Invoice-2.pdf']);
  if (type === 'video') return addQuickDropFiles(['/demo/Dolomites.mp4', '/demo/Braies.webm']);
  const available = demoPhotos.filter((photo) => !quickDropFiles.some((file) => file.name === photo.name));
  return addQuickDropFiles(available.slice(0, 2).map((photo) => `/demo/${photo.name}`));
}

export function initializeDemo(params: URLSearchParams) {
  const demo = params.get('demo');
  const lang = params.get('lang');
  const theme = params.get('theme');
  // Screenshot overrides are ephemeral. The normal settings actions also persist to storage.
  if (lang === 'en' || lang === 'fr' || lang === 'es' || lang === 'de') {
    store.setState({ language: lang, t: translations[lang] });
    document.documentElement.lang = lang;
  }
  if (theme === 'dark' || theme === 'light') {
    store.setState({ theme });
    applyThemeToDom(theme);
  }
  if (!demo) return;
  store.setState({ showWelcomeModal: false });

  if (demo === 'image' || demo === 'config' || demo === 'results') {
    showSamples('image', 'preset_web');
    if (demo === 'results') store.setState({ screen: 'results', batchSummary: demoSummary(store.getState()) });
  } else if (demo === 'pdf' || demo === 'pdf-to-image') {
    showSamples('pdf');
    store.setState({
      pdfToolMode: demo === 'pdf' ? 'compress' : 'to_image',
      activePdfTotalPages: 3, selectedPdfPages: [1, 2, 3],
      pdfPageRangeInput: '1-3', activePdfPageSizePt: { width: 595, height: 842 },
    });
  } else if (demo === 'video') {
    store.setState({
      ...resetPreview(),
      screen: 'config',
      activePreviewIndex: 0,
      files: [{
        path: '/demo/Dolomites.mp4',
        name: 'Dolomites.mp4',
        sizeBytes: 42_600_000,
        fileType: 'video',
        format: 'MP4',
        width: 1920,
        height: 1080,
      }],
      ffmpegStatus: {
        available: true,
        ffmpeg_path: '/usr/bin/ffmpeg',
        ffprobe_path: '/usr/bin/ffprobe',
        version: '7.1',
        source: 'path',
        encoders: ['libx264', 'libx265', 'libvpx-vp9', 'libsvtav1'],
      },
      videoOptions: {
        output_format: 'mp4_h264',
        profile: 'balanced',
        max_resolution: 'original',
        strip_audio: false,
        strip_metadata: true,
      },
    });
  } else if (demo === 'settings') {
    store.getState().setSettingsOpen(true);
  } else if (demo === 'express') {
    store.getState().openQuickDropMode();
  }
}
