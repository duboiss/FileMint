import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Bookmark, ChevronDown, Globe, SlidersHorizontal } from '../icons';
import { getPresetOptions, getProfileDisplayName, useFileMintStore } from '../../store/useFileMintStore';
import type { ImageConfigTab } from '../../types';
import { ConfigPanel } from './ConfigPanel';
import { PresetsTab } from './image/PresetsTab';
import { ManipulateTab } from './image/ManipulateTab';
import { ResizeTab } from './image/ResizeTab';
import { QualityControl } from './image/QualityControl';
import { ConvertTab } from './image/ConvertTab';
import { WatermarkPanel } from './WatermarkPanel';
import { ToPdfTab } from './image/ToPdfTab';
import { ImageMetadata } from './image/ImageMetadata';
import { ImageSections, type ImageDetail } from './image/ImageSections';

type Section = ImageConfigTab | 'metadata';
type Expanded = 'presets' | 'convert' | 'compress';

export function ImageConfigPanel() {
  const {
    defaultImageTab, defaultImagePreset, activeCustomProfileId, customProfiles, applyCustomProfile, imageOptions,
    setActiveImageTab, setWatermarkOptions, defaultWatermarkText, setImageOptions, resetManipulations, t,
  } = useFileMintStore();
  const [section, setSection] = useState<Section | null>(null);
  const overview = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<Section | null>(null);

  // The preview and export controls follow the open section.
  function open(next: Section | null) {
    setSection(next);
    setActiveImageTab(next === 'metadata' ? 'convert' : next ?? 'presets');
  }

  useLayoutEffect(() => {
    setSection(defaultImageTab === 'presets' ? null : defaultImageTab);
    setActiveImageTab(defaultImageTab);
    return () => setActiveImageTab('presets');
  }, [defaultImageTab, setActiveImageTab]);

  useLayoutEffect(() => {
    if (!section && returnFocus.current) {
      overview.current?.querySelector<HTMLButtonElement>(`[data-section="${returnFocus.current}"]`)?.focus();
      returnFocus.current = null;
    }
  }, [section]);

  function close() {
    returnFocus.current = section;
    open(null);
  }

  function toggle(target: Expanded) {
    if (section === target) close();
    else open(target);
  }

  function reset() {
    const initial = useFileMintStore.getInitialState();
    if (section === 'resize') {
      const { resize_mode, maintain_aspect_ratio, do_not_upscale } = getPresetOptions('none');
      setImageOptions({ resize_mode, maintain_aspect_ratio, do_not_upscale });
    } else if (section === 'manipulate') {
      resetManipulations();
    } else if (section === 'metadata') {
      setImageOptions({ metadata_policy: 'KeepAll' });
    } else if (section === 'watermark') {
      if (imageOptions.watermark) setImageOptions({ watermark: null });
      setWatermarkOptions({ ...initial.watermarkOptions, text: defaultWatermarkText });
    } else if (section === 'to_pdf') {
      useFileMintStore.setState({
        imagesToPdfOrder: [],
        imagesToPdfExcluded: [],
        imagesToPdfScope: initial.imagesToPdfScope,
        imagesToPdfOptions: initial.imagesToPdfOptions,
      });
    } else {
      const profile = customProfiles.find((item) => item.id === defaultImagePreset) ?? customProfiles[0];
      if (profile) applyCustomProfile(profile.id);
      close();
    }
  }

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (event.defaultPrevented) return;
    if (event.key === 'Escape' && section) {
      event.stopPropagation();
      close();
      return;
    }
    const triggers = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button[data-section]'));
    const index = triggers.indexOf(event.target as HTMLButtonElement);
    if (index < 0) return;
    const last = triggers.length - 1;
    let next;
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowRight': next = index === last ? 0 : index + 1; break;
      case 'ArrowUp':
      case 'ArrowLeft': next = index === 0 ? last : index - 1; break;
      case 'Home': next = 0; break;
      case 'End': next = last; break;
      default: return;
    }
    event.preventDefault();
    triggers[next].focus();
  }

  const details: Record<ImageDetail, [string, React.ReactNode]> = {
    resize: [t.configDimensions, <ResizeTab />],
    manipulate: [t.configTransform, <ManipulateTab />],
    watermark: [t.tabWatermark, <WatermarkPanel mode="image" />],
    metadata: [t.tabPdfMetadata, <ImageMetadata />],
    to_pdf: [t.configCreatePdf, <ToPdfTab />],
  };
  if (section && section !== 'presets' && section !== 'convert' && section !== 'compress' && details[section]) {
    const [title, body] = details[section];
    return (
      <ConfigPanel key={section} title={title} onReset={reset} onBack={close}>
        {body}
      </ConfigPanel>
    );
  }

  const profile = customProfiles.find((item) => item.id === activeCustomProfileId);
  const hasProfile = profile && !['preset_none', 'none', 'custom'].includes(profile.id);
  const profileLabel = hasProfile
    ? t.configProfile.replace('{name}', () => getProfileDisplayName(profile, t))
    : !profile || profile.id === 'custom' ? t.presetCustom : t.configNoProfile;
  const Icon = !profile ? SlidersHorizontal : profile.id === 'preset_web' ? Globe : Bookmark;

  return (
    <ConfigPanel title={t.configTitle} onReset={reset}>
      <div ref={overview} onKeyDown={navigate}>
        <button
          type="button"
          className="fm-config-profile"
          data-section="presets"
          title={t.tabPresets}
          aria-expanded={section === 'presets'}
          aria-controls="image-profiles"
          onClick={() => toggle('presets')}
        >
          <Icon size={19} className="text-(--fm-accent)" aria-hidden="true" />
          <span className="flex-1 truncate text-left" title={profileLabel}>{profileLabel}</span>
          {hasProfile && <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-(--fm-accent)" />}
          <ChevronDown size={15} aria-hidden="true" className="fm-chevron text-(--fm-sub)" />
        </button>
        <div id="image-profiles" hidden={section !== 'presets'}>
          {section === 'presets' && <PresetsTab onApplied={close} />}
        </div>
        <ConvertTab expanded={section === 'convert'} onToggle={() => toggle('convert')} />
        <QualityControl expanded={section === 'compress'} onToggle={() => toggle('compress')} />
        <ImageSections onSelect={open} />
      </div>
    </ConfigPanel>
  );
}
