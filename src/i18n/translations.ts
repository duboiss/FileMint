export type Language = 'fr' | 'en' | 'es' | 'de';

export interface TranslationDictionary {
  // App & Common
  appName: string;
  tagline: string;
  cancel: string;
  close: string;
  confirm: string;
  continue: string;
  save: string;
  back: string;
  delete: string;
  reset: string;
  systemLanguage: string;
  french: string;
  english: string;
  spanish: string;
  german: string;
  kbUnit: string;
  mbUnit: string;
  pagesWord: string;
  pageWord: string;
  filesWord: string;
  pdfProfileSlugReadable: string;
  pdfProfileSlugBalanced: string;
  destinationShort: string;
  spaceKey: string;
  renamedTag: string;
  lifetimeSavedInline: string;
  lifetimeFilesSingleInline: string;
  noTelemetryShort: string;

  // Welcome / First Run Modal
  welcomeTitle: string;
  welcomeSubtitle: string;
  chooseLanguage: string;
  chooseLanguageDesc: string;
  getStarted: string;

  // Header
  settingsTooltip: string;
  themeLight: string;
  themeDark: string;
  themeSystem: string;
  themeSystemDesc: string;
  themeSystemWindows: string;
  chooseTheme: string;
  defaultLabel: string;

  // Dropzone
  dropTitle: string;
  dropSubtitle: string;
  selectFiles: string;
  imagesCardTitle: string;
  imagesCardSubtitle: string;
  pdfCardTitle: string;
  pdfCardSubtitle: string;
  privacyBadge: string;
  privacyBadgeShort: string;

  // FileList
  fileQueue: string;
  fileCountSingle: string;
  fileCountPlural: string;
  clearAll: string;
  addMore: string;
  removeFileTooltip: string;

  // Image Config Panel
  tabPresets: string;
  tabManipulate: string;
  tabResize: string;
  tabCompress: string;
  tabConvert: string;
  manipulationTitle: string;
  rotationTitle: string;
  rotate0: string;
  rotate90: string;
  rotate180: string;
  rotate270: string;
  rotateCwQuick: string;
  flipTitle: string;
  flipHorizontal: string;
  flipVertical: string;
  flipHorizontalLabel: string;
  flipVerticalLabel: string;
  colorEffectsTitle: string;
  grayscale: string;
  grayscaleDesc: string;
  filterNone: string;
  filterNoneDesc: string;
  filterGrayscale: string;
  filterGrayscaleDesc: string;
  filterSepia: string;
  filterSepiaDesc: string;
  filterInvert: string;
  filterInvertDesc: string;
  filterBinarize: string;
  filterBinarizeDesc: string;
  resetManipulations: string;
  presetNone: string;
  presetNoneDesc: string;
  presetWeb: string;
  presetWebDesc: string;
  presetQuality: string;
  presetQualityDesc: string;
  presetLight: string;
  presetLightDesc: string;
  presetCustom: string;
  customProfilesTitle: string;
  createProfile: string;
  saveCurrentAsProfile: string;
  profileNamePlaceholder: string;
  profileNameRequired: string;
  maxProfilesReached: string;
  deleteProfile: string;
  renameProfile: string;
  updateProfileWithCurrent: string;
  restoreDefaultProfiles: string;
  profileUpdated: string;
  noCustomProfiles: string;
  noCustomProfilesDesc: string;
  exportProfiles: string;
  importProfiles: string;
  exportImportTitle: string;
  exportSuccess: string;
  importSuccess: string;
  importOverwriteWarning: string;
  importConfirmTitle: string;
  importConfirmMessage: string;
  importConfirmButton: string;
  importErrorInvalidJson: string;
  importErrorNoValidProfiles: string;
  detectedProfilesInFile: string;
  resizeMode: string;
  resizeNone: string;
  resizePercentage: string;
  resizeMaxBounds: string;
  resizeExact: string;
  targetPercentage: string;
  maxDimensions: string;
  maxWidth: string;
  maxHeight: string;
  exactDimensions: string;
  width: string;
  height: string;
  maintainAspect: string;
  doNotUpscale: string;
  compressionLevel: string;
  enableCompression: string;
  enableCompressionDesc: string;
  noCompression: string;
  noCompressionDesc: string;
  noCompressionTitle: string;
  noCompressionNotice: string;
  noCompressionBadge: string;
  compressionModeQuality: string;
  compressionModeTargetSize: string;
  targetSizeTitle: string;
  targetSizeDesc: string;
  targetSizeQuickPills: string;
  targetSizeCustomLabel: string;
  pdfPresetProfiles: string;
  pdfTargetSizeDesc: string;
  encodingQuality: string;
  qualityLight: string;
  qualityBalanced: string;
  qualityMax: string;
  lossless: string;
  losslessDesc: string;
  metadataPrivacyTitle: string;
  metadataPrivacyDesc: string;
  metadataRemoveGps: string;
  metadataRemoveGpsDesc: string;
  metadataRemoveAll: string;
  metadataRemoveAllDesc: string;
  metadataKeepAll: string;
  metadataKeepAllDesc: string;
  gpsDetectedBadge: string;
  gpsCleanBadge: string;
  gpsDetectedNotice: string;
  outputFormatTitle: string;
  keepOriginal: string;
  keepOriginalDesc: string;
  webpDesc: string;
  avifDesc: string;
  jpegDesc: string;
  pngDesc: string;
  formatAvif: string;
  transparencyWarning: string;
  transparencyWarningDesc: string;

  // PDF Config Panel
  pdfProfileTitle: string;
  profileBalanced: string;
  profileBalancedDesc: string;
  profileReadable: string;
  profileReadableDesc: string;
  profileCompact: string;
  profileCompactDesc: string;
  advancedOptions: string;
  optimizeStructure: string;
  optimizeStructureDesc: string;
  recompressStreams: string;
  recompressStreamsDesc: string;
  pdfBadgeRecommended: string;
  pdfBadgeOffice: string;
  pdfBadgeScans: string;
  pdfSafetyNote: string;

  // Preview
  noFileSelected: string;
  initial: string;
  result: string;
  projected: string;
  calculating: string;
  previewLoading: string;
  previewUnavailable: string;
  viewSideBySide: string;
  viewSplit: string;
  viewSingle: string;
  noChangesToCompare: string;
  noChangesToPerform: string;
  noChangesHelp: string;
  optimizeWithQualityPreset: string;
  compressionExplanationNote: string;
  originalFileNoChanges: string;
  enlarge: string;
  clickToEnlarge: string;
  zoomIn: string;
  zoomOut: string;
  resetZoom: string;
  dragToPan: string;
  shortcuts: string;
  shortcutEsc: string;
  shortcutZoom: string;
  shortcutReset: string;
  loupeTitle: string;
  loupeTooltip: string;
  loupeZoomToggle: string;
  loupeShortcutHint: string;
  zoomFit: string;
  pdfProfileSelected: string;
  pdfExplanation: string;
  pdfPage1Preview: string;
  viewVisualPreview: string;
  viewDocumentDetails: string;
  initialWeight: string;
  estimatedWeight: string;
  estimatedSizeTooltip: string;
  savings: string;

  // PDF Advanced Tools (Merge & Split)
  tabPdfCompress: string;
  tabPdfMerge: string;
  tabPdfSplit: string;
  pdfMergeTitle: string;
  pdfMergeDesc: string;
  pdfMergeNeedsTwo: string;
  pdfMergeTotalPages: string;
  pdfMergeOutputNameLabel: string;
  pdfMergeOutputNamePlaceholder: string;
  pdfMergeButton: string;
  pdfSplitTitle: string;
  pdfSplitDesc: string;
  pdfSplitActionSingle: string;
  pdfSplitActionSingleDesc: string;
  pdfSplitActionSeparate: string;
  pdfSplitActionSeparateDesc: string;
  pdfSplitRangeLabel: string;
  pdfSplitRangePlaceholder: string;
  pdfSplitRangeHelp: string;
  pdfSelectAll: string;
  pdfDeselectAll: string;
  pdfInvertSelection: string;
  pdfSelectEven: string;
  pdfSelectOdd: string;
  pdfSelectedPagesCount: string;
  pdfExtractButton: string;
  pdfSplitAllButton: string;
  pdfMoveUp: string;
  pdfMoveDown: string;
  pdfPageNumber: string;

  // PDF to Image
  tabPdfToImage: string;
  pdfToImageTitle: string;
  pdfToImageDesc: string;
  pdfToImageFormatLabel: string;
  pdfToImageDpiLabel: string;
  pdfToImageDpiWeb: string;
  pdfToImageDpiStandard: string;
  pdfToImageDpiHigh: string;
  pdfToImageDpiPrint: string;
  pdfToImageQualityLabel: string;
  pdfToImageLossless: string;
  pdfToImageLosslessDesc: string;
  pdfToImageLosslessPngNote: string;
  pdfToImageTransparentBg: string;
  pdfToImageTransparentBgDesc: string;
  pdfToImageWhiteBgNote: string;
  pdfToImageButton: string;
  pdfToImageEstimatedDims: string;
  pdfToImagePageError: string;
  pdfToImageResultSubtitle: string;
  pdfToImageTotalSize: string;
  pdfToImageSourceSize: string;

  // Destination & Launch
  destinationFolder: string;
  destinationAndNaming: string;
  namingPatternTitle: string;
  namingPatternDesc: string;
  namingPatternPlaceholder: string;
  namingPatternPreview: string;
  namingPresetDefault: string;
  tagOriginalName: string;
  tagWidth: string;
  tagHeight: string;
  tagQuality: string;
  tagIndex: string;
  tagDate: string;
  tagFormat: string;
  tagPdfProfile: string;
  subfolderNameLabel: string;
  subfolderNamePlaceholder: string;
  exportLocationSection: string;
  defaultExportMode: string;
  defaultSubfolderName: string;
  defaultCustomFolder: string;
  renamedNotice: string;
  sourceFile: string;
  namingPatternPdfPlaceholder: string;
  modeSubfolder: string;
  modeSubfolderDesc: string;
  modeSame: string;
  modeSameDesc: string;
  modeCustom: string;
  chooseCustom: string;
  suffixLabel: string;
  overwriteModalTitle: string;
  overwriteModalWarning: string;
  overwriteCheckbox: string;
  launchBatch: string;

  // Batch Progress & Summary
  processingTitle: string;
  cancelBatch: string;
  cancelling: string;
  batchCompleted: string;
  batchCancelled: string;
  totalFiles: string;
  spaceSaved: string;
  successRate: string;
  openDestination: string;
  newBatch: string;

  // Settings
  settingsTitle: string;
  lifetimeStatsTitle: string;
  lifetimeSpaceSaved: string;
  lifetimeFilesOptimized: string;
  lifetimeLocalNotice: string;
  lifetimeMilestone: string;
  lifetimePill: string;
  lifetimePillSavedSingle: string;
  lifetimePillFiles: string;
  lifetimePillFilesSingle: string;
  resetStats: string;
  resetStatsConfirm: string;
  generalSection: string;
  appearance: string;
  themeDarkLabel: string;
  themeLightLabel: string;
  autoSwitchToFileLabel: string;
  autoSwitchToFileDesc: string;
  languageSection: string;
  defaultTabSection: string;
  defaultPresetSection: string;
  systemIntegration: string;
  contextMenuLabel: string;
  contextMenuDesc: string;
  contextMenuLevelTitle: string;
  contextMenuDisabled: string;
  contextMenuDisabledDesc: string;
  contextMenuModern: string;
  contextMenuModernDesc: string;
  contextMenuClassic: string;
  contextMenuClassicDesc: string;
  contextMenuRefreshNotice: string;
  contextMenuApplying: string;
  contextMenuBadgeRecommended: string;
  contextMenuWelcomeTitle: string;
  contextMenuWelcomeSubtitle: string;
  contextMenuReadyTitle: string;
  contextMenuReadyDesc: string;
  osBadgeWindows: string;
  osBadgeMac: string;
  osBadgeLinux: string;
  macOSIntegrationTitle: string;
  macOSIntegrationDesc: string;
  macOSDockFeature: string;
  macOSWatchFolderFeature: string;
  macOSGatekeeperTip: string;
  macOSCopyCommand: string;
  macOSCopied: string;
  linuxIntegrationTitle: string;
  linuxIntegrationDesc: string;
  linuxDesktopFeature: string;
  linuxWatchFolderFeature: string;
  linuxCliFeature: string;
  watchFolderSection: string;
  watchFolderDesc: string;
  watchFoldersSection: string;
  watchFoldersDesc: string;
  addWatchFolder: string;
  watchFolderEmpty: string;
  watchFolderEmptyDesc: string;
  watchFolderName: string;
  watchFolderNamePlaceholder: string;
  deleteWatchFolder: string;
  watchFoldersActivePlural: string;
  watchFoldersActiveSingular: string;
  duplicateWatchFolderAlert: string;
  watchFolderResetDest: string;
  watchFolderEnable: string;
  watchFolderEnableDesc: string;
  watchFolderPath: string;
  watchFolderBrowse: string;
  watchFolderSelectPlaceholder: string;
  watchFolderDestPath: string;
  watchFolderDefaultSubfolder: string;
  watchFolderDeleteSource: string;
  watchFolderDeleteSourceDesc: string;
  watchFolderStatusActive: string;
  watchFolderStatusIdle: string;
  watchFolderProcessedToast: string;
  watchFolderProfileLabel: string;
  watchFolderProfileDefault: string;
  updatesSection: string;
  updateCheckLabel: string;
  updateCheckDesc: string;
  checkForUpdatesNow: string;
  checking: string;
  upToDate: string;
  updateAvailable: string;
  updateAction: string;
  updateRestartToApply: string;
  updateRestartShort: string;
  updateRetry: string;
  openDownloadPage: string;
  updateDownloadAndInstall: string;
  updateDownloading: string;
  updateInstalling: string;
  updateError: string;
  updateReleaseNotes: string;
  privacySection: string;
  privacyP1: string;
  privacyItem1: string;
  privacyItem2: string;
  privacyItem3: string;
  madeWithLove: string;
  namingVariablesLabel: string;
  recommended: string;
  mirrorSummary: string;
  bwSummary: string;
  sepiaSummary: string;
  invertSummary: string;
  binarizeSummary: string;
  noGpsSummary: string;
  noExifSummary: string;
  initializing: string;
  progressLabel: string;
  alreadySavedCount: string;
  optimizedLocally: string;
  failedCount: string;
  processedFilesDetails: string;
  liveOptimizedPreview: string;
  previewDimensions: string;
  pixelLimitHint: string;
  unsupportedFilesAlert: string;
  duplicateFilesAlert: string;
  fileLoadError: string;
  pdfSplitModeTitle: string;
  pdfMergeOrderTitle: string;
  watchFolderDefaultName: string;
  watchFolderDisableTooltip: string;
  watchFolderEnableTooltip: string;
  watchFolderSameAsInputError: string;
  errorBoundaryTitle: string;
  errorBoundaryDesc: string;
  errorBoundaryDetails: string;
  errorBoundaryCopy: string;
  errorBoundaryCopied: string;
  errorBoundaryReload: string;
}

export const translations: Record<Language, TranslationDictionary> = {
  fr: {
    appName: 'FileMint',
    tagline: 'Optimiseur & convertisseur local pour images et PDF',
    cancel: 'Annuler',
    close: 'Fermer',
    confirm: 'Confirmer',
    continue: 'Continuer',
    save: 'Enregistrer',
    back: 'Retour',
    delete: 'Supprimer',
    reset: 'Réinitialiser',
    systemLanguage: 'Langue système',
    french: 'Français',
    english: 'English',
    spanish: 'Español',
    german: 'Deutsch',
    kbUnit: 'Ko',
    mbUnit: 'Mo',
    pagesWord: 'pages',
    pageWord: 'page',
    filesWord: 'fichiers',
    pdfProfileSlugReadable: 'lisible',
    pdfProfileSlugBalanced: 'equilibre',
    destinationShort: 'Dossier',
    spaceKey: 'Espace',
    renamedTag: 'renommé',
    lifetimeSavedInline: "d'espace économisé",
    lifetimeFilesSingleInline: 'fichier optimisé',
    noTelemetryShort: "Aucune donnée ni télémétrie n'est transmise sur internet.",

    welcomeTitle: 'Bienvenue sur FileMint',
    welcomeSubtitle: 'Traitement 100% local, hors ligne et respectueux de votre vie privée.',
    chooseLanguage: 'Choisissez la langue de l\'application :',
    chooseLanguageDesc: 'Vous pourrez modifier ce choix à tout moment dans les réglages.',
    getStarted: 'Commencer',

    settingsTooltip: 'Paramètres et préférences',
    themeLight: 'Clair',
    themeDark: 'Sombre',
    themeSystem: 'Système',
    themeSystemDesc: 'Suit automatiquement le thème de Windows',
    themeSystemWindows: 'Réglage Windows',
    chooseTheme: 'Choisissez le thème de l\'application :',
    defaultLabel: 'Défaut',

    dropTitle: 'Glissez-déposez vos fichiers ici',
    dropSubtitle: 'Prend en charge les images (JPEG, PNG, WebP, AVIF, HEIC, GIF, BMP, TIFF) et les documents PDF. Traitement par lot jusqu\'à 500 fichiers.',
    selectFiles: 'Sélectionner des fichiers',
    imagesCardTitle: 'Images & Photos',
    imagesCardSubtitle: 'Redimensionner, pivoter, miroirs, niveaux de gris et convertir vers WebP, AVIF, JPEG, PNG.',
    pdfCardTitle: 'Documents PDF',
    pdfCardSubtitle: 'Optimisation structurelle et compression locale des flux sans perte de clarté.',
    privacyBadge: '100% local & hors ligne : aucun fichier n\'est transmis à un serveur.',
    privacyBadgeShort: '100% local & hors ligne',

    fileQueue: 'File de traitement',
    fileCountSingle: 'fichier',
    fileCountPlural: 'fichiers',
    clearAll: 'Tout effacer',
    addMore: 'Ajouter',
    removeFileTooltip: 'Retirer ce fichier',

    tabPresets: 'Profils',
    tabManipulate: 'Retouche',
    tabResize: 'Taille',
    tabCompress: 'Qualité',
    tabConvert: 'Format',
    manipulationTitle: 'Retouche & Effets',
    rotationTitle: 'Rotation de l\'image',
    rotate0: '0° (Normale)',
    rotate90: '90° (Droite)',
    rotate180: '180° (Demi-tour)',
    rotate270: '270° (Gauche)',
    rotateCwQuick: 'Pivoter de 90°',
    flipTitle: 'Retournement (Effet miroir)',
    flipHorizontal: 'Miroir horizontal',
    flipVertical: 'Miroir vertical',
    flipHorizontalLabel: 'Horizontal',
    flipVerticalLabel: 'Vertical',
    colorEffectsTitle: 'Effets de couleur',
    grayscale: 'Niveaux de gris (Noir & Blanc)',
    grayscaleDesc: 'Convertit l\'image en monochrome pur sans altérer la netteté.',
    filterNone: 'Aucun',
    filterNoneDesc: 'Conserve les couleurs naturelles d\'origine.',
    filterGrayscale: 'N&B',
    filterGrayscaleDesc: 'Niveaux de gris doux et équilibrés.',
    filterSepia: 'Sépia',
    filterSepiaDesc: 'Teinte chaude et rétro façon tirage argentique.',
    filterInvert: 'Négatif',
    filterInvertDesc: 'Inverse les couleurs (effet négatif photo).',
    filterBinarize: 'N&B Pur',
    filterBinarizeDesc: 'Seuillage 1-bit à fort contraste (noir et blanc stricts).',
    resetManipulations: 'Réinitialiser les retouches',
    presetNone: 'Aucun',
    presetNoneDesc: 'Conserve le fichier d\'origine sans modification, redimensionnement ni compression.',
    presetWeb: 'Web',
    presetWebDesc: 'Max 1920×1080 px, format WebP, qualité 75%',
    presetQuality: 'Qualité',
    presetQualityDesc: 'Dimensions d\'origine préservées, format source, qualité 92%',
    presetLight: 'Léger',
    presetLightDesc: 'Échelle 75%, format WebP, compression renforcée (qualité 60%)',
    presetCustom: 'Personnalisé',
    customProfilesTitle: 'Profils personnalisés',
    createProfile: 'Créer un profil',
    saveCurrentAsProfile: 'Enregistrer la configuration actuelle',
    profileNamePlaceholder: 'Nom du profil (ex. : Pour mon blog 1200px)',
    profileNameRequired: 'Veuillez saisir un nom pour ce profil',
    maxProfilesReached: 'Limite maximale de 20 profils atteinte',
    deleteProfile: 'Supprimer ce profil',
    renameProfile: 'Renommer ce profil',
    updateProfileWithCurrent: 'Mettre à jour avec les réglages actuels',
    restoreDefaultProfiles: 'Rétablir les profils par défaut',
    profileUpdated: 'Profil mis à jour !',
    noCustomProfiles: 'Aucun profil personnalisé',
    noCustomProfilesDesc: 'Ajustez vos réglages (dimensions, compression, format), puis enregistrez votre profil pour le réutiliser en un clic.',
    exportProfiles: 'Exporter (JSON)',
    importProfiles: 'Importer (JSON)',
    exportImportTitle: 'Export / Import des profils',
    exportSuccess: 'Profils exportés avec succès !',
    importSuccess: 'Profils importés avec succès !',
    importOverwriteWarning: 'L\'importation écrase et remplace tous vos profils actuels.',
    importConfirmTitle: 'Écraser et importer les profils ?',
    importConfirmMessage: 'Cette opération va définitivement écraser vos profils actuels pour les remplacer par les {count} profil(s) du fichier JSON. Voulez-vous continuer ?',
    importConfirmButton: 'Écraser et importer',
    importErrorInvalidJson: 'Le fichier sélectionné n\'est pas un JSON valide.',
    importErrorNoValidProfiles: 'Aucun profil d\'image valide n\'a été trouvé dans ce fichier.',
    detectedProfilesInFile: 'Profil(s) détecté(s) dans le fichier :',
    resizeMode: 'Mode de redimensionnement',
    resizeNone: 'Dimensions d\'origine',
    resizePercentage: 'Pourcentage',
    resizeMaxBounds: 'Limite maximale',
    resizeExact: 'Largeur × Hauteur',
    targetPercentage: 'Pourcentage cible :',
    maxDimensions: 'Dimensions maximales admissibles :',
    maxWidth: 'Largeur max (px)',
    maxHeight: 'Hauteur max (px)',
    exactDimensions: 'Dimensions exactes cibles :',
    width: 'Largeur (px)',
    height: 'Hauteur (px)',
    maintainAspect: 'Conserver les proportions de l\'image',
    doNotUpscale: 'Ne jamais agrandir une image plus petite',
    compressionLevel: 'Niveau de compression',
    enableCompression: 'Activer la compression',
    enableCompressionDesc: 'Optimise le poids des fichiers selon le niveau de qualité choisi',
    noCompression: 'Sans compression',
    noCompressionDesc: 'Conserve la qualité source intacte à 100% sans compression destructrice',
    noCompressionTitle: 'Compression désactivée',
    noCompressionNotice: 'Les images ne subiront aucune compression destructrice. Si aucun redimensionnement ou effet n\'est appliqué, les fichiers originaux restent strictement intacts.',
    noCompressionBadge: 'Qualité source',
    compressionModeQuality: 'Qualité manuelle',
    compressionModeTargetSize: 'Taille cible max',
    targetSizeTitle: 'Poids cible maximal',
    targetSizeDesc: 'FileMint optimise automatiquement la compression et les dimensions pour que le fichier ne dépasse jamais ce seuil (idéal pour formulaires administratifs et uploads).',
    targetSizeQuickPills: 'Objectifs fréquents :',
    targetSizeCustomLabel: 'Taille limite :',
    pdfPresetProfiles: 'Profils prédéfinis',
    pdfTargetSizeDesc: 'FileMint rééchantillonne les flux et images intégrées pour que le document final respecte cette limite de poids.',
    encodingQuality: 'Qualité d\'encodage :',
    qualityLight: 'Léger',
    qualityBalanced: 'Équilibré',
    qualityMax: 'Max',
    lossless: 'Compression sans perte (Lossless)',
    losslessDesc: 'Optimise les chunks PNG et WebP sans modifier un seul pixel.',
    metadataPrivacyTitle: 'Protection de la vie privée & Métadonnées',
    metadataPrivacyDesc: 'Gérez les données sensibles enregistrées dans vos photos (localisation GPS, appareil, date).',
    metadataRemoveGps: 'Supprimer le GPS uniquement',
    metadataRemoveGpsDesc: 'Recommandé : efface les coordonnées géographiques privées tout en préservant l\'appareil, la date et les réglages.',
    metadataRemoveAll: 'Supprimer toutes les métadonnées',
    metadataRemoveAllDesc: 'Nettoyage total (EXIF, GPS, auteur, appareil) pour une confidentialité maximale et des fichiers plus légers.',
    metadataKeepAll: 'Conserver toutes les métadonnées',
    metadataKeepAllDesc: 'Garde l\'intégralité des métadonnées EXIF et GPS d\'origine.',
    gpsDetectedBadge: 'GPS détecté',
    gpsCleanBadge: 'GPS anonymisé',
    gpsDetectedNotice: 'Coordonnées GPS détectées dans cette photo',
    outputFormatTitle: 'Format de fichier de sortie',
    keepOriginal: 'Conserver original',
    keepOriginalDesc: 'Même format source (GIF, BMP, etc.)',
    webpDesc: 'Moderne & ultra compact',
    avifDesc: 'Nouvelle génération AV1, compression maximale & fidélité extrême',
    jpegDesc: 'Universel pour photos',
    pngDesc: 'Gère la transparence',
    formatAvif: 'AVIF (Haute efficacité)',
    transparencyWarning: 'Attention : perte de transparence',
    transparencyWarningDesc: 'Le format JPEG ne prend pas en charge la transparence. Le fond transparent sera remplacé par du blanc.',

    pdfProfileTitle: 'Profil d\'optimisation PDF',
    profileBalanced: 'Équilibré',
    profileBalancedDesc: 'Compression standard (~45% d\'économie) sans perte visuelle de texte.',
    profileReadable: 'Lisible',
    profileReadableDesc: 'Qualité supérieure (~25% d\'économie) pour documents officiels ou archivage.',
    profileCompact: 'Compact',
    profileCompactDesc: 'Compression maximale (~65% d\'économie) recommandée pour gros scans.',
    advancedOptions: 'Optimisations structurelles',
    optimizeStructure: 'Optimisation structurelle du PDF',
    optimizeStructureDesc: 'Suppression des objets orphelins, flux dupliqués et métadonnées inutiles.',
    recompressStreams: 'Recompression des flux graphiques Flate',
    recompressStreamsDesc: 'Ré-encodage interne sans perte des flux de contenu.',
    pdfBadgeRecommended: 'Recommandé',
    pdfBadgeOffice: 'Qualité bureau',
    pdfBadgeScans: 'Scans & archives',
    pdfSafetyNote: 'Le texte sélectionnable, les liens et la mise en page sont rigoureusement préservés.',

    noFileSelected: 'Aucun fichier sélectionné.',
    initial: 'Initial :',
    result: 'Résultat :',
    projected: 'Projeté :',
    calculating: 'Calcul...',
    previewLoading: 'Génération de l\'aperçu local...',
    previewUnavailable: 'Aperçu indisponible',
    viewSideBySide: 'Vue côte à côte',
    viewSplit: 'Curseur',
    viewSingle: 'Résultat seul',
    noChangesToCompare: 'Aucun changement à comparer',
    noChangesToPerform: 'Aucun changement à effectuer',
    noChangesHelp: 'Aucun changement sélectionné : activez la compression ou appliquez un profil pour lancer le traitement.',
    optimizeWithQualityPreset: 'Optimiser (Profil Qualité)',
    compressionExplanationNote: 'Même sans redimensionner, FileMint allège vos fichiers en reconstruisant la structure interne (tables d’encodage optimisées et nettoyage des métadonnées superflues).',
    originalFileNoChanges: "Fichier d'origine (aucun changement)",
    enlarge: 'Agrandir',
    clickToEnlarge: 'Cliquer pour afficher en grand',
    zoomIn: 'Zoom avant',
    zoomOut: 'Zoom arrière',
    resetZoom: 'Réinitialiser zoom',
    dragToPan: 'Glissez pour vous déplacer dans l\'image',
    shortcuts: 'Raccourcis :',
    shortcutEsc: 'Fermer',
    shortcutZoom: 'Zoomer',
    shortcutReset: 'Réinitialiser',
    loupeTitle: 'Loupe A/B',
    loupeTooltip: 'Loupe synchronisée (Touche L)',
    loupeZoomToggle: 'Grossissement loupe',
    loupeShortcutHint: 'L : Loupe • Espace : 200%/400% • Molette : Zoom',
    zoomFit: 'Ajuster',
    pdfProfileSelected: 'Profil sélectionné :',
    pdfExplanation: 'Le texte, les polices et les tracés restent parfaitement nets et lisibles.',
    pdfPage1Preview: 'Aperçu Page 1',
    viewVisualPreview: 'Aperçu visuel',
    viewDocumentDetails: 'Détails du document',
    initialWeight: 'Poids initial',
    estimatedWeight: 'Poids estimé',
    estimatedSizeTooltip: 'Valeur indicative approximative (estimée en direct)',
    savings: 'Économie',

    tabPdfCompress: 'Compresser',
    tabPdfMerge: 'Fusionner',
    tabPdfSplit: 'Découper',
    pdfMergeTitle: 'Fusionner des PDF',
    pdfMergeDesc: 'Combinez plusieurs fichiers PDF en un seul document ordonné.',
    pdfMergeNeedsTwo: 'Importez au moins 2 fichiers PDF pour activer la fusion.',
    pdfMergeTotalPages: 'Total pages à fusionner :',
    pdfMergeOutputNameLabel: 'Nom du fichier fusionné :',
    pdfMergeOutputNamePlaceholder: '{nom}_fusion.pdf',
    pdfMergeButton: 'Fusionner les PDF',
    pdfSplitTitle: 'Découpage & Extraction',
    pdfSplitDesc: 'Extrayez des pages spécifiques ou découpez le document page par page.',
    pdfSplitActionSingle: 'Extraire en 1 fichier PDF',
    pdfSplitActionSingleDesc: 'Réunit toutes les pages sélectionnées dans un nouveau document unique.',
    pdfSplitActionSeparate: '1 fichier par page (Éclater)',
    pdfSplitActionSeparateDesc: 'Découpe chaque page en un document PDF individuel indépendant.',
    pdfSplitRangeLabel: 'Plage ou numéros de pages :',
    pdfSplitRangePlaceholder: 'Ex: 1-3, 5, 8-10, pairs...',
    pdfSplitRangeHelp: 'Syntaxe type impression : 1-5, 8, 12, pairs, impairs',
    pdfSelectAll: 'Tout cocher',
    pdfDeselectAll: 'Tout décocher',
    pdfInvertSelection: 'Inverser',
    pdfSelectEven: 'Pages paires',
    pdfSelectOdd: 'Pages impaires',
    pdfSelectedPagesCount: 'page(s) sélectionnée(s)',
    pdfExtractButton: 'Extraire les pages',
    pdfSplitAllButton: 'Découper en fichiers individuels',
    pdfMoveUp: 'Monter',
    pdfMoveDown: 'Descendre',
    pdfPageNumber: 'Page',

    tabPdfToImage: 'Images',
    pdfToImageTitle: 'Convertir en images',
    pdfToImageDesc: 'Exportez tout ou partie des pages de ce PDF en fichiers image haute fidélité.',
    pdfToImageFormatLabel: 'Format de sortie',
    pdfToImageDpiLabel: 'Résolution (DPI)',
    pdfToImageDpiWeb: 'Web / Écran',
    pdfToImageDpiStandard: 'Équilibré',
    pdfToImageDpiHigh: 'Haute netteté',
    pdfToImageDpiPrint: 'Impression',
    pdfToImageQualityLabel: 'Qualité d\'encodage',
    pdfToImageLossless: 'Compression sans perte',
    pdfToImageLosslessDesc: 'Préserve chaque pixel à l\'identique (fichier plus lourd).',
    pdfToImageLosslessPngNote: 'PNG est un format sans perte optimisé automatiquement.',
    pdfToImageTransparentBg: 'Conserver la transparence',
    pdfToImageTransparentBgDesc: 'Laisse l\'arrière-plan des pages transparent au lieu du blanc.',
    pdfToImageWhiteBgNote: 'Fond blanc appliqué automatiquement (format sans transparence).',
    pdfToImageButton: 'Convertir en',
    pdfToImageEstimatedDims: 'Dimensions page 1 :',
    pdfToImagePageError: 'Impossible de convertir la page',
    pdfToImageResultSubtitle: 'image(s) générée(s) localement',
    pdfToImageTotalSize: 'Taille totale',
    pdfToImageSourceSize: 'PDF source',

    destinationFolder: 'Dossier de destination',
    destinationAndNaming: 'Dossier & Renommage',
    namingPatternTitle: 'Règle de renommage par lot (Masques)',
    namingPatternDesc: 'Utilisez des variables dynamiques pour renommer automatiquement vos fichiers.',
    namingPatternPlaceholder: 'ex. : {nom}_{largeur}x{hauteur}_q{qualite}',
    namingPatternPreview: 'Aperçu du nom généré :',
    namingPresetDefault: 'Défaut ({nom})',
    tagOriginalName: 'Nom source',
    tagWidth: 'Largeur',
    tagHeight: 'Hauteur',
    tagQuality: 'Qualité',
    tagIndex: 'Numéro (01)',
    tagDate: 'Date',
    tagFormat: 'Format',
    tagPdfProfile: 'Profil PDF',
    subfolderNameLabel: 'Nom du sous-dossier',
    subfolderNamePlaceholder: 'ex. : FileMint ou Optimisé',
    exportLocationSection: 'Emplacement d\'exportation',
    defaultExportMode: 'Comportement d\'exportation par défaut',
    defaultSubfolderName: 'Nom du sous-dossier relatif',
    defaultCustomFolder: 'Dossier fixe personnalisé',
    renamedNotice: 'Renommé automatiquement pour préserver l\'existant',
    sourceFile: 'Source',
    namingPatternPdfPlaceholder: 'ex. : {nom}_{profil}',
    modeSubfolder: 'Sous-dossier relatif (Recommandé)',
    modeSubfolderDesc: 'Crée un dossier FileMint à côté de vos fichiers sans risque d\'écrasement.',
    modeSame: 'Même dossier que l\'original',
    modeSameDesc: 'Les fichiers modifiés seront créés au même endroit avec un suffixe si besoin.',
    modeCustom: 'Dossier personnalisé...',
    chooseCustom: 'Parcourir...',
    suffixLabel: 'Suffixe optionnel (ex: _optimisé) :',
    overwriteModalTitle: 'Attention : Remplacement des fichiers originaux',
    overwriteModalWarning: 'Vous avez activé l\'écrasement direct des originaux. Cette opération est irréversible et remplacera définitivement vos fichiers sources.',
    overwriteCheckbox: 'Je comprends que les fichiers d\'origine seront définitivement écrasés',
    launchBatch: 'Lancer le traitement',

    processingTitle: 'Traitement en cours...',
    cancelBatch: 'Arrêter',
    cancelling: 'Annulation en cours...',
    batchCompleted: 'Traitement terminé avec succès !',
    batchCancelled: 'Traitement interrompu',
    totalFiles: 'Fichiers traités',
    spaceSaved: 'Espace économisé',
    successRate: 'Réussite',
    openDestination: 'Ouvrir le dossier',
    newBatch: 'Nouveau traitement',

    settingsTitle: 'Réglages de FileMint',
    lifetimeStatsTitle: 'Impact & Statistiques d\'utilisation',
    lifetimeSpaceSaved: 'Espace disque économisé',
    lifetimeFilesOptimized: 'Fichiers optimisés',
    lifetimeLocalNotice: '100% calculé et stocké localement sur cet ordinateur.',
    lifetimeMilestone: 'Impact cumulé depuis l\'installation',
    lifetimePill: 'économisés au total',
    lifetimePillSavedSingle: 'économisé au total',
    lifetimePillFiles: 'fichiers optimisés',
    lifetimePillFilesSingle: 'fichier optimisé',
    resetStats: 'Réinitialiser les compteurs',
    resetStatsConfirm: 'Voulez-vous vraiment remettre à zéro les compteurs d\'espace économisé et de fichiers ?',
    generalSection: 'Préférences générales',
    appearance: 'Apparence & Thème',
    themeDarkLabel: 'Thème Sombre',
    themeLightLabel: 'Thème Clair',
    autoSwitchToFileLabel: 'Basculer automatiquement sur le fichier ajouté',
    autoSwitchToFileDesc: 'Affiche immédiatement l’aperçu du dernier fichier importé dans la liste.',
    languageSection: 'Langue de l\'application',
    defaultTabSection: 'Onglet par défaut au chargement d\'image',
    defaultPresetSection: 'Profil image appliqué par défaut',
    systemIntegration: 'Menu contextuel Windows',
    contextMenuLabel: 'Menu contextuel (clic droit dans l\'Explorateur)',
    contextMenuDesc: 'Accédez directement à FileMint d\'un clic droit sur vos images et PDF.',
    contextMenuLevelTitle: 'Style de menu contextuel (clic droit) :',
    contextMenuDisabled: 'Désactivé',
    contextMenuDisabledDesc: 'Ne pas afficher FileMint au clic droit dans l\'Explorateur.',
    contextMenuModern: 'Moderne (Windows 11)',
    contextMenuModernDesc: 'Visible directement au premier clic droit.',
    contextMenuClassic: 'Classique (Windows 10 / 11)',
    contextMenuClassicDesc: 'Dans le menu « Afficher plus d\'options » ou sous Windows 10.',
    contextMenuRefreshNotice: 'L\'intégration s\'applique immédiatement dans l\'Explorateur Windows.',
    contextMenuApplying: 'Configuration du menu contextuel Windows en cours...',
    contextMenuBadgeRecommended: 'Recommandé',
    contextMenuWelcomeTitle: 'Menu contextuel (clic droit Windows) :',
    contextMenuWelcomeSubtitle: 'Accédez directement à FileMint au clic droit dans l\'Explorateur.',
    contextMenuReadyTitle: 'Menu contextuel Windows prêt !',
    contextMenuReadyDesc: 'FileMint est désormais accessible d\'un clic droit sur vos images et PDF.',
    osBadgeWindows: 'Windows',
    osBadgeMac: 'macOS',
    osBadgeLinux: 'Linux',
    macOSIntegrationTitle: 'Intégration macOS',
    macOSIntegrationDesc: 'FileMint s\'intègre harmonieusement à l\'environnement macOS.',
    macOSDockFeature: 'Glissez-déposez vos fichiers directement sur l\'icône du Dock ou sur la fenêtre.',
    macOSWatchFolderFeature: 'Dossiers surveillés (FSEvents) pour compresser automatiquement vos dépôts.',
    macOSGatekeeperTip: 'Astuce : si macOS affiche « FileMint est endommagé » après une mise à jour, exécutez la commande de déblocage.',
    macOSCopyCommand: 'Copier la commande',
    macOSCopied: 'Commande copiée !',
    linuxIntegrationTitle: 'Intégration Linux',
    linuxIntegrationDesc: 'FileMint s\'intègre aux environnements de bureau X11 et Wayland.',
    linuxDesktopFeature: 'Glissez-déposez vos fichiers directement dans l\'application.',
    linuxWatchFolderFeature: 'Dossiers surveillés natifs (inotify) pour optimiser vos dossiers en tâche de fond.',
    linuxCliFeature: 'Support des arguments en ligne de commande pour vos flux de travail et scripts.',
    watchFolderSection: 'Dossiers de surveillance automatique',
    watchFolderDesc: 'Compresse silencieusement en arrière-plan vos fichiers (images ou PDF) déposés dans vos dossiers surveillés.',
    watchFoldersSection: 'Dossiers de surveillance automatique',
    watchFoldersDesc: 'Compresse silencieusement en arrière-plan vos fichiers déposés dans vos dossiers avec leurs propres profils et destinations.',
    addWatchFolder: 'Ajouter un dossier surveillé',
    watchFolderEmpty: 'Aucun dossier surveillé configuré',
    watchFolderEmptyDesc: 'Ajoutez un ou plusieurs dossiers pour traiter automatiquement vos fichiers (images et PDF) dès leur dépôt avec leurs profils et dossiers de sortie dédiés.',
    watchFolderName: 'Nom de la règle (optionnel)',
    watchFolderNamePlaceholder: 'Ex: Captures, Photos, Scans...',
    deleteWatchFolder: 'Supprimer ce dossier surveillé',
    watchFoldersActivePlural: 'dossiers actifs',
    watchFoldersActiveSingular: 'dossier actif',
    duplicateWatchFolderAlert: 'Ce dossier est déjà surveillé par une autre règle.',
    watchFolderResetDest: 'Réinitialiser au sous-dossier par défaut',
    watchFolderEnable: 'Activer la surveillance automatique',
    watchFolderEnableDesc: 'Traite automatiquement les fichiers dès leur enregistrement ou dépôt dans le dossier.',
    watchFolderPath: 'Dossier surveillé :',
    watchFolderBrowse: 'Parcourir...',
    watchFolderSelectPlaceholder: 'Sélectionner un dossier à surveiller...',
    watchFolderDestPath: 'Dossier de sortie des fichiers optimisés :',
    watchFolderDefaultSubfolder: 'Sous-dossier FileMint_Optimized par défaut',
    watchFolderDeleteSource: 'Boîte de dépôt : supprimer le fichier source après succès',
    watchFolderDeleteSourceDesc: 'Idéal si vous utilisez un dossier temporaire dédié au dépôt de fichiers.',
    watchFolderStatusActive: 'Surveillance active',
    watchFolderStatusIdle: 'Surveillance en attente de configuration',
    watchFolderProcessedToast: 'Fichier optimisé automatiquement :',
    watchFolderProfileLabel: 'Profil d\'optimisation appliqué :',
    watchFolderProfileDefault: 'Profil par défaut de l\'application',
    updatesSection: 'Mises à jour logicielles',
    updateCheckLabel: 'Vérification automatique au démarrage',
    updateCheckDesc: 'Consulte discrètement GitHub Releases (sans télémétrie ni envoi de données privées).',
    checkForUpdatesNow: 'Vérifier maintenant',
    checking: 'Vérification en cours...',
    upToDate: 'FileMint est à jour',
    updateAvailable: 'Nouvelle version disponible !',
    updateAction: 'Mettre à jour vers v{version}',
    updateRestartToApply: 'Redémarrer pour appliquer la mise à jour',
    updateRestartShort: 'Redémarrer',
    updateRetry: 'Erreur • Réessayer',
    openDownloadPage: 'Télécharger',
    updateDownloadAndInstall: 'Mettre à jour et redémarrer',
    updateDownloading: 'Téléchargement de la mise à jour...',
    updateInstalling: 'Mise à jour et redémarrage...',
    updateError: 'Échec du téléchargement de la mise à jour',
    updateReleaseNotes: 'Notes de version',
    privacySection: 'Engagement de confidentialité & Traitement local',
    privacyP1: 'FileMint est conçu dès sa conception pour respecter scrupuleusement votre vie privée :',
    privacyItem1: 'Zéro télémétrie, zéro traceur, zéro cookie, aucun compte utilisateur requis.',
    privacyItem2: '100% Hors-Ligne : vos images, documents et données restent exclusivement sur votre machine.',
    privacyItem3: 'Seule une requête de lecture publique vers GitHub Releases est effectuée si la recherche de mises à jour est activée.',
    madeWithLove: 'FileMint v1.0 • Moteur natif Rust & Tauri • Conçu pour Windows 11 & macOS',
    namingVariablesLabel: 'Variables :',
    recommended: 'Recommandé',
    mirrorSummary: 'Miroir',
    bwSummary: 'N&B',
    sepiaSummary: 'Sépia',
    invertSummary: 'Négatif',
    binarizeSummary: 'N&B Pur',
    noGpsSummary: 'Sans GPS',
    noExifSummary: 'Sans EXIF',
    initializing: 'Initialisation...',
    progressLabel: 'Progression',
    alreadySavedCount: 'Déjà {amount} économisés !',
    optimizedLocally: 'optimisé(s) localement',
    failedCount: 'échec(s)',
    processedFilesDetails: 'Détail des fichiers traités',
    liveOptimizedPreview: 'Aperçu du résultat en direct',
    previewDimensions: 'Dimensions dans l\'aperçu',
    pixelLimitHint: '1 à 16 384 px',
    unsupportedFilesAlert: 'Aucun fichier pris en charge détecté (formats supportés : JPG, PNG, WebP, AVIF, HEIC, GIF, BMP, TIFF et PDF).',
    duplicateFilesAlert: 'Tous les fichiers sélectionnés sont déjà présents dans la file.',
    fileLoadError: 'Impossible d\'accéder aux métadonnées des fichiers sélectionnés.',
    pdfSplitModeTitle: 'Mode de découpage',
    pdfMergeOrderTitle: 'ordre de fusion',
    watchFolderDefaultName: 'Dossier',
    watchFolderDisableTooltip: 'Désactiver ce dossier surveillé',
    watchFolderEnableTooltip: 'Activer ce dossier surveillé',
    watchFolderSameAsInputError: 'Le dossier de sortie ne peut pas être identique au dossier surveillé.',
    errorBoundaryTitle: 'Une erreur inattendue est survenue',
    errorBoundaryDesc: 'L’interface a rencontré un problème. Vos fichiers originaux n’ont pas été modifiés.',
    errorBoundaryDetails: 'Détails techniques',
    errorBoundaryCopy: 'Copier les détails',
    errorBoundaryCopied: 'Copié !',
    errorBoundaryReload: 'Recharger l’application',
  },

  en: {
    appName: 'FileMint',
    tagline: 'Local image and PDF optimizer and converter',
    cancel: 'Cancel',
    close: 'Close',
    confirm: 'Confirm',
    continue: 'Continue',
    save: 'Save',
    back: 'Back',
    delete: 'Delete',
    reset: 'Reset',
    systemLanguage: 'System language',
    french: 'Français',
    english: 'English',
    spanish: 'Español',
    german: 'Deutsch',
    kbUnit: 'KB',
    mbUnit: 'MB',
    pagesWord: 'pages',
    pageWord: 'page',
    filesWord: 'files',
    pdfProfileSlugReadable: 'readable',
    pdfProfileSlugBalanced: 'balanced',
    destinationShort: 'Folder',
    spaceKey: 'Space',
    renamedTag: 'renamed',
    lifetimeSavedInline: 'disk space saved',
    lifetimeFilesSingleInline: 'optimized file',
    noTelemetryShort: 'Zero telemetry, no files or usage data are ever sent over internet.',

    welcomeTitle: 'Welcome to FileMint',
    welcomeSubtitle: '100% local, offline, and privacy-first file optimization.',
    chooseLanguage: 'Choose your preferred language:',
    chooseLanguageDesc: 'You can change this choice at any time in the settings.',
    getStarted: 'Get Started',

    settingsTooltip: 'Settings and preferences',
    themeLight: 'Light',
    themeDark: 'Dark',
    themeSystem: 'System',
    themeSystemDesc: 'Automatically follows Windows theme',
    themeSystemWindows: 'Windows setting',
    chooseTheme: 'Choose application theme:',
    defaultLabel: 'Default',

    dropTitle: 'Drag and drop your files here',
    dropSubtitle: 'Supports images (JPEG, PNG, WebP, AVIF, HEIC, GIF, BMP, TIFF) and PDF documents. Batch processing up to 500 files.',
    selectFiles: 'Select files',
    imagesCardTitle: 'Images & Photos',
    imagesCardSubtitle: 'Resize, rotate, flip, grayscale, and convert to WebP, AVIF, JPEG, or PNG.',
    pdfCardTitle: 'PDF Documents',
    pdfCardSubtitle: 'Structural optimization and local stream compression without text degradation.',
    privacyBadge: '100% local & offline: no files are ever uploaded or transmitted.',
    privacyBadgeShort: '100% local & offline',

    fileQueue: 'Processing Queue',
    fileCountSingle: 'file',
    fileCountPlural: 'files',
    clearAll: 'Clear all',
    addMore: 'Add files',
    removeFileTooltip: 'Remove this file',

    tabPresets: 'Presets',
    tabManipulate: 'Adjust',
    tabResize: 'Resize',
    tabCompress: 'Quality',
    tabConvert: 'Format',
    manipulationTitle: 'Adjustments & Effects',
    rotationTitle: 'Image rotation',
    rotate0: '0° (Normal)',
    rotate90: '90° (Right)',
    rotate180: '180° (Half-turn)',
    rotate270: '270° (Left)',
    rotateCwQuick: 'Rotate 90°',
    flipTitle: 'Flip (Mirror)',
    flipHorizontal: 'Flip horizontal',
    flipVertical: 'Flip vertical',
    flipHorizontalLabel: 'Horizontal',
    flipVerticalLabel: 'Vertical',
    colorEffectsTitle: 'Color effects',
    grayscale: 'Grayscale (Black & White)',
    grayscaleDesc: 'Converts image to pure monochrome while retaining crisp details.',
    filterNone: 'None',
    filterNoneDesc: 'Preserves original natural colors.',
    filterGrayscale: 'B&W',
    filterGrayscaleDesc: 'Smooth and balanced grayscale levels.',
    filterSepia: 'Sepia',
    filterSepiaDesc: 'Warm vintage photographic tone.',
    filterInvert: 'Invert',
    filterInvertDesc: 'Inverts colors (photo negative effect).',
    filterBinarize: 'Pure B&W',
    filterBinarizeDesc: 'High-contrast 1-bit thresholding (strict black & white).',
    resetManipulations: 'Reset adjustments',
    presetNone: 'None',
    presetNoneDesc: 'Preserves the original file without modification, resizing, or compression.',
    presetWeb: 'Web',
    presetWebDesc: 'Max 1920×1080 px, WebP format, 75% quality',
    presetQuality: 'Quality',
    presetQualityDesc: 'Original dimensions preserved, source format, 92% quality',
    presetLight: 'Light',
    presetLightDesc: '75% scale, WebP format, aggressive compression (60% quality)',
    presetCustom: 'Custom',
    customProfilesTitle: 'Custom profiles',
    createProfile: 'Create profile',
    saveCurrentAsProfile: 'Save current settings as profile',
    profileNamePlaceholder: 'Profile name (e.g., For my blog 1200px)',
    profileNameRequired: 'Please enter a name for this profile',
    maxProfilesReached: 'Maximum limit of 20 profiles reached',
    deleteProfile: 'Delete this profile',
    renameProfile: 'Rename this profile',
    updateProfileWithCurrent: 'Update with current settings',
    restoreDefaultProfiles: 'Restore default profiles',
    profileUpdated: 'Profile updated!',
    noCustomProfiles: 'No custom profiles yet',
    noCustomProfilesDesc: 'Adjust your settings (resize, compression, format), then save your profile to reuse it in a single click.',
    exportProfiles: 'Export (JSON)',
    importProfiles: 'Import (JSON)',
    exportImportTitle: 'Profiles Export / Import',
    exportSuccess: 'Profiles exported successfully!',
    importSuccess: 'Profiles imported successfully!',
    importOverwriteWarning: 'Importing will overwrite and replace all of your existing profiles.',
    importConfirmTitle: 'Overwrite and import profiles?',
    importConfirmMessage: 'This will permanently overwrite your current profiles with the {count} profile(s) from the JSON file. Do you want to continue?',
    importConfirmButton: 'Overwrite & Import',
    importErrorInvalidJson: 'The selected file is not a valid JSON file.',
    importErrorNoValidProfiles: 'No valid image profiles were found in this file.',
    detectedProfilesInFile: 'Profile(s) detected in file:',
    resizeMode: 'Resize mode',
    resizeNone: 'Original dimensions',
    resizePercentage: 'Percentage',
    resizeMaxBounds: 'Maximum bounds',
    resizeExact: 'Width × Height',
    targetPercentage: 'Target percentage:',
    maxDimensions: 'Maximum allowed dimensions:',
    maxWidth: 'Max width (px)',
    maxHeight: 'Max height (px)',
    exactDimensions: 'Exact target dimensions:',
    width: 'Width (px)',
    height: 'Height (px)',
    maintainAspect: 'Maintain aspect ratio',
    doNotUpscale: 'Never upscale smaller images',
    compressionLevel: 'Compression level',
    enableCompression: 'Enable compression',
    enableCompressionDesc: 'Optimizes file size based on the chosen quality level',
    noCompression: 'No compression',
    noCompressionDesc: 'Keeps source quality 100% intact with no lossy compression',
    noCompressionTitle: 'Compression disabled',
    noCompressionNotice: 'Images will not undergo any lossy compression. If no resizing or effect is applied, original files remain strictly bit-exact.',
    noCompressionBadge: 'Source quality',
    compressionModeQuality: 'Manual Quality',
    compressionModeTargetSize: 'Target Max Size',
    targetSizeTitle: 'Maximum target file size',
    targetSizeDesc: 'FileMint automatically adjusts compression and dimensions so the file never exceeds this limit (ideal for administrative portals and email attachments).',
    targetSizeQuickPills: 'Quick targets:',
    targetSizeCustomLabel: 'Size limit:',
    pdfPresetProfiles: 'Preset profiles',
    pdfTargetSizeDesc: 'FileMint recompresses streams and embedded images so the final PDF stays below this target file size.',
    encodingQuality: 'Encoding quality:',
    qualityLight: 'Light',
    qualityBalanced: 'Balanced',
    qualityMax: 'Max',
    lossless: 'Lossless compression',
    losslessDesc: 'Optimizes PNG and WebP chunks without altering a single pixel.',
    metadataPrivacyTitle: 'Privacy & Metadata Protection',
    metadataPrivacyDesc: 'Manage sensitive data embedded in your photos (GPS location, camera, date).',
    metadataRemoveGps: 'Remove GPS only',
    metadataRemoveGpsDesc: 'Recommended: strips private geographic coordinates while keeping camera, date, and shooting settings.',
    metadataRemoveAll: 'Remove all metadata',
    metadataRemoveAllDesc: 'Full scrub (EXIF, GPS, author, camera) for maximum privacy and lighter files.',
    metadataKeepAll: 'Keep all metadata',
    metadataKeepAllDesc: 'Keeps original EXIF and GPS metadata intact.',
    gpsDetectedBadge: 'GPS detected',
    gpsCleanBadge: 'GPS stripped',
    gpsDetectedNotice: 'GPS coordinates detected in this photo',
    outputFormatTitle: 'Output file format',
    keepOriginal: 'Keep original',
    keepOriginalDesc: 'Same source format (GIF, BMP, etc.)',
    webpDesc: 'Modern & ultra compact',
    avifDesc: 'Next-gen AV1 format, maximum compression & extreme fidelity',
    jpegDesc: 'Universal for photos',
    pngDesc: 'Supports transparency',
    formatAvif: 'AVIF (High-Efficiency)',
    transparencyWarning: 'Warning: transparency loss',
    transparencyWarningDesc: 'JPEG does not support transparency. Transparent areas will be replaced with white.',

    pdfProfileTitle: 'PDF optimization profile',
    profileBalanced: 'Balanced',
    profileBalancedDesc: 'Standard compression (~45% savings) without visible text loss.',
    profileReadable: 'Readable',
    profileReadableDesc: 'Higher quality (~25% savings) for official documents or archiving.',
    profileCompact: 'Compact',
    profileCompactDesc: 'Maximum compression (~65% savings) recommended for large scans.',
    advancedOptions: 'Structural optimizations',
    optimizeStructure: 'PDF structural optimization',
    optimizeStructureDesc: 'Remove orphan objects, duplicate streams, and unused metadata.',
    recompressStreams: 'Recompress Flate graphic streams',
    recompressStreamsDesc: 'Lossless internal re-encoding of content streams.',
    pdfBadgeRecommended: 'Recommended',
    pdfBadgeOffice: 'Office quality',
    pdfBadgeScans: 'Scans & archives',
    pdfSafetyNote: 'Selectable text, hyperlinks, and document layout are strictly preserved.',

    noFileSelected: 'No file selected.',
    initial: 'Initial:',
    result: 'Result:',
    projected: 'Projected:',
    calculating: 'Calculating...',
    previewLoading: 'Generating local preview...',
    previewUnavailable: 'Preview unavailable',
    viewSideBySide: 'Side by side',
    viewSplit: 'Split slider',
    viewSingle: 'Result only',
    noChangesToCompare: 'No changes to compare',
    noChangesToPerform: 'No changes to perform',
    noChangesHelp: 'No changes selected: enable compression or apply a profile to start processing.',
    optimizeWithQualityPreset: 'Optimize (Quality Profile)',
    compressionExplanationNote: 'Even without resizing, FileMint reduces file size by optimizing internal structure (encoding tables and stripping unnecessary metadata).',
    originalFileNoChanges: 'Original file (no changes)',
    enlarge: 'Enlarge',
    clickToEnlarge: 'Click to view full screen',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    resetZoom: 'Reset zoom',
    dragToPan: 'Drag to pan around the image',
    shortcuts: 'Shortcuts:',
    shortcutEsc: 'Close',
    shortcutZoom: 'Zoom',
    shortcutReset: 'Reset',
    loupeTitle: 'A/B Loupe',
    loupeTooltip: 'Synchronized Loupe (Key L)',
    loupeZoomToggle: 'Loupe magnification',
    loupeShortcutHint: 'L: Loupe • Space: 200%/400% • Wheel: Zoom',
    zoomFit: 'Fit',
    pdfProfileSelected: 'Selected profile:',
    pdfExplanation: 'Text, typography, and vectors remain crisp and fully readable.',
    pdfPage1Preview: 'Page 1 Preview',
    viewVisualPreview: 'Visual preview',
    viewDocumentDetails: 'Document details',
    initialWeight: 'Initial size',
    estimatedWeight: 'Estimated size',
    estimatedSizeTooltip: 'Approximate indicative value (live estimate)',
    savings: 'Savings',

    tabPdfCompress: 'Compress',
    tabPdfMerge: 'Merge',
    tabPdfSplit: 'Split',
    pdfMergeTitle: 'Merge PDFs',
    pdfMergeDesc: 'Combine multiple PDF files into a single ordered document.',
    pdfMergeNeedsTwo: 'Import at least 2 PDF files to enable merging.',
    pdfMergeTotalPages: 'Total pages to merge:',
    pdfMergeOutputNameLabel: 'Merged file name:',
    pdfMergeOutputNamePlaceholder: '{nom}_fusion.pdf',
    pdfMergeButton: 'Merge PDFs',
    pdfSplitTitle: 'Split & Extract',
    pdfSplitDesc: 'Extract specific pages or split the document page by page.',
    pdfSplitActionSingle: 'Extract into 1 PDF file',
    pdfSplitActionSingleDesc: 'Combines all selected pages into a single new document.',
    pdfSplitActionSeparate: '1 file per page (Burst)',
    pdfSplitActionSeparateDesc: 'Splits each page into an individual standalone PDF file.',
    pdfSplitRangeLabel: 'Page range or numbers:',
    pdfSplitRangePlaceholder: 'E.g. 1-3, 5, 8-10, even...',
    pdfSplitRangeHelp: 'Standard print syntax: 1-5, 8, 12, even, odd',
    pdfSelectAll: 'Select all',
    pdfDeselectAll: 'Deselect all',
    pdfInvertSelection: 'Invert',
    pdfSelectEven: 'Even pages',
    pdfSelectOdd: 'Odd pages',
    pdfSelectedPagesCount: 'page(s) selected',
    pdfExtractButton: 'Extract pages',
    pdfSplitAllButton: 'Split into individual files',
    pdfMoveUp: 'Move up',
    pdfMoveDown: 'Move down',
    pdfPageNumber: 'Page',

    tabPdfToImage: 'Images',
    pdfToImageTitle: 'Convert to images',
    pdfToImageDesc: 'Export selected or all pages of this PDF as high-fidelity image files.',
    pdfToImageFormatLabel: 'Output format',
    pdfToImageDpiLabel: 'Resolution (DPI)',
    pdfToImageDpiWeb: 'Web / Screen',
    pdfToImageDpiStandard: 'Balanced',
    pdfToImageDpiHigh: 'High sharpness',
    pdfToImageDpiPrint: 'Print',
    pdfToImageQualityLabel: 'Encoding quality',
    pdfToImageLossless: 'Lossless compression',
    pdfToImageLosslessDesc: 'Preserves every pixel identically (larger file size).',
    pdfToImageLosslessPngNote: 'PNG is a lossless format optimized automatically.',
    pdfToImageTransparentBg: 'Keep transparent background',
    pdfToImageTransparentBgDesc: 'Keeps page backgrounds transparent instead of white.',
    pdfToImageWhiteBgNote: 'White background applied automatically (no alpha support).',
    pdfToImageButton: 'Convert to',
    pdfToImageEstimatedDims: 'Page 1 dimensions:',
    pdfToImagePageError: 'Failed to convert page',
    pdfToImageResultSubtitle: 'image(s) generated locally',
    pdfToImageTotalSize: 'Total size',
    pdfToImageSourceSize: 'Source PDF',

    destinationFolder: 'Destination folder',
    destinationAndNaming: 'Folder & Renaming',
    namingPatternTitle: 'Batch Renaming Pattern (Masks)',
    namingPatternDesc: 'Use dynamic variables to automatically rename your files.',
    namingPatternPlaceholder: 'e.g.: {name}_{width}x{height}_q{quality}',
    namingPatternPreview: 'Generated name preview:',
    namingPresetDefault: 'Default ({name})',
    tagOriginalName: 'Source name',
    tagWidth: 'Width',
    tagHeight: 'Height',
    tagQuality: 'Quality',
    tagIndex: 'Index (01)',
    tagDate: 'Date',
    tagFormat: 'Format',
    tagPdfProfile: 'PDF Profile',
    subfolderNameLabel: 'Subfolder name',
    subfolderNamePlaceholder: 'e.g.: FileMint or Optimized',
    exportLocationSection: 'Export Destination',
    defaultExportMode: 'Default export behavior',
    defaultSubfolderName: 'Relative subfolder name',
    defaultCustomFolder: 'Custom fixed folder',
    renamedNotice: 'Automatically renamed to preserve existing original',
    sourceFile: 'Source',
    namingPatternPdfPlaceholder: 'e.g.: {name}_{profile}',
    modeSubfolder: 'Relative subfolder (Recommended)',
    modeSubfolderDesc: 'Creates a FileMint folder alongside your files without overwrite risk.',
    modeSame: 'Same folder as original',
    modeSameDesc: 'Modified files will be created in the same place with a suffix if needed.',
    modeCustom: 'Custom folder...',
    chooseCustom: 'Browse...',
    suffixLabel: 'Optional suffix (e.g. _optimized):',
    overwriteModalTitle: 'Warning: Overwriting original files',
    overwriteModalWarning: 'You have enabled direct overwrite of original files. This operation is irreversible and will permanently replace your source files.',
    overwriteCheckbox: 'I understand that original files will be permanently overwritten',
    launchBatch: 'Start processing',

    processingTitle: 'Processing files...',
    cancelBatch: 'Stop',
    cancelling: 'Cancelling...',
    batchCompleted: 'Processing completed successfully!',
    batchCancelled: 'Processing cancelled',
    totalFiles: 'Files processed',
    spaceSaved: 'Space saved',
    successRate: 'Success rate',
    openDestination: 'Open folder',
    newBatch: 'New batch',

    settingsTitle: 'FileMint Settings',
    lifetimeStatsTitle: 'Impact & Lifetime Statistics',
    lifetimeSpaceSaved: 'Disk space saved',
    lifetimeFilesOptimized: 'Optimized files',
    lifetimeLocalNotice: '100% computed and stored locally on this machine.',
    lifetimeMilestone: 'Lifetime impact since installation',
    lifetimePill: 'saved in total',
    lifetimePillSavedSingle: 'saved in total',
    lifetimePillFiles: 'files optimized',
    lifetimePillFilesSingle: 'file optimized',
    resetStats: 'Reset counters',
    resetStatsConfirm: 'Are you sure you want to reset all lifetime storage and file counters?',
    generalSection: 'General Preferences',
    appearance: 'Appearance & Theme',
    themeDarkLabel: 'Dark Theme',
    themeLightLabel: 'Light Theme',
    autoSwitchToFileLabel: 'Automatically switch to newly added files',
    autoSwitchToFileDesc: 'Immediately shows the preview of the latest file added to the list.',
    languageSection: 'Application Language',
    defaultTabSection: 'Default tab on image upload',
    defaultPresetSection: 'Default image profile',
    systemIntegration: 'Windows Context Menu',
    contextMenuLabel: 'Context menu (right-click in Explorer)',
    contextMenuDesc: 'Access FileMint directly with a right-click on your images and PDFs.',
    contextMenuLevelTitle: 'Context menu style (right-click):',
    contextMenuDisabled: 'Disabled',
    contextMenuDisabledDesc: 'Do not show FileMint on right-click in Explorer.',
    contextMenuModern: 'Modern (Windows 11)',
    contextMenuModernDesc: 'Directly visible on the primary right-click menu.',
    contextMenuClassic: 'Classic (Windows 10 / 11)',
    contextMenuClassicDesc: 'Inside "Show more options" or on Windows 10.',
    contextMenuRefreshNotice: 'Integration applies immediately in Windows Explorer.',
    contextMenuApplying: 'Configuring Windows context menu...',
    contextMenuBadgeRecommended: 'Recommended',
    contextMenuWelcomeTitle: 'Context menu (Windows right-click):',
    contextMenuWelcomeSubtitle: 'Access FileMint directly via right-click in Explorer.',
    contextMenuReadyTitle: 'Windows context menu ready!',
    contextMenuReadyDesc: 'FileMint is now accessible via right-click on your images and PDFs.',
    osBadgeWindows: 'Windows',
    osBadgeMac: 'macOS',
    osBadgeLinux: 'Linux',
    macOSIntegrationTitle: 'macOS Integration',
    macOSIntegrationDesc: 'FileMint seamlessly integrates with your macOS desktop.',
    macOSDockFeature: 'Drag & drop your files directly onto the Dock icon or window.',
    macOSWatchFolderFeature: 'Native watch folders (FSEvents) to automatically optimize dropped files.',
    macOSGatekeeperTip: 'Tip: if macOS shows "FileMint is damaged" upon updating, run the quarantine fix command.',
    macOSCopyCommand: 'Copy command',
    macOSCopied: 'Command copied!',
    linuxIntegrationTitle: 'Linux Integration',
    linuxIntegrationDesc: 'FileMint integrates smoothly with X11 and Wayland desktop environments.',
    linuxDesktopFeature: 'Drag & drop files directly into the application window.',
    linuxWatchFolderFeature: 'Native watch folders (inotify) to optimize files in background.',
    linuxCliFeature: 'Command-line argument support for your scripts and workflows.',
    watchFolderSection: 'Automatic Watch Folders',
    watchFolderDesc: 'Silently optimizes in the background any file (image or PDF) dropped into your watched folders.',
    watchFoldersSection: 'Automatic Watch Folders',
    watchFoldersDesc: 'Silently compresses in background files dropped into your folders with their own profiles and output destinations.',
    addWatchFolder: 'Add watched folder',
    watchFolderEmpty: 'No watched folders configured',
    watchFolderEmptyDesc: 'Add one or more watched folders to automatically process files (images and PDFs) as soon as they are dropped, with dedicated profiles and destinations.',
    watchFolderName: 'Rule name (optional)',
    watchFolderNamePlaceholder: 'E.g.: Screenshots, Photos, Scans...',
    deleteWatchFolder: 'Delete this watched folder',
    watchFoldersActivePlural: 'active folders',
    watchFoldersActiveSingular: 'active folder',
    duplicateWatchFolderAlert: 'This folder is already watched by another rule.',
    watchFolderResetDest: 'Reset to default subfolder',
    watchFolderEnable: 'Enable automatic folder watching',
    watchFolderEnableDesc: 'Automatically compresses files as soon as they are saved or dropped into the folder.',
    watchFolderPath: 'Watched folder:',
    watchFolderBrowse: 'Browse...',
    watchFolderSelectPlaceholder: 'Select a folder to watch...',
    watchFolderDestPath: 'Optimized files destination folder:',
    watchFolderDefaultSubfolder: 'Default FileMint_Optimized subfolder',
    watchFolderDeleteSource: 'Drop box mode: delete source file after success',
    watchFolderDeleteSourceDesc: 'Perfect if you use a dedicated temporary folder for dropping files.',
    watchFolderStatusActive: 'Watching active',
    watchFolderStatusIdle: 'Watcher waiting for setup',
    watchFolderProcessedToast: 'File automatically optimized:',
    watchFolderProfileLabel: 'Applied optimization profile:',
    watchFolderProfileDefault: 'Application default profile',
    updatesSection: 'Software Updates',
    updateCheckLabel: 'Automatic check on startup',
    updateCheckDesc: 'Discreetly checks GitHub Releases (no telemetry, no private data sent).',
    checkForUpdatesNow: 'Check now',
    checking: 'Checking...',
    upToDate: 'FileMint is up to date',
    updateAvailable: 'New version available!',
    updateAction: 'Update to v{version}',
    updateRestartToApply: 'Restart to apply update',
    updateRestartShort: 'Restart',
    updateRetry: 'Error • Retry',
    openDownloadPage: 'Download',
    updateDownloadAndInstall: 'Update and restart',
    updateDownloading: 'Downloading update...',
    updateInstalling: 'Updating and restarting...',
    updateError: 'Failed to download update',
    updateReleaseNotes: 'Release notes',
    privacySection: 'Privacy Commitment & Local Processing',
    privacyP1: 'FileMint is engineered from the ground up to scrupulously respect your privacy:',
    privacyItem1: 'Zero telemetry, zero trackers, zero cookies, no user account required.',
    privacyItem2: '100% Offline: your images, documents, and data remain strictly on your device.',
    privacyItem3: 'Only a single read request to GitHub Releases is performed if update check is enabled.',
    madeWithLove: 'FileMint v1.0 • Native Rust & Tauri Engine • Built for Windows 11 & macOS',
    namingVariablesLabel: 'Variables:',
    recommended: 'Recommended',
    mirrorSummary: 'Mirror',
    bwSummary: 'B&W',
    sepiaSummary: 'Sepia',
    invertSummary: 'Invert',
    binarizeSummary: 'Pure B&W',
    noGpsSummary: 'No GPS',
    noExifSummary: 'No EXIF',
    initializing: 'Initializing...',
    progressLabel: 'Progress',
    alreadySavedCount: 'Already {amount} saved!',
    optimizedLocally: 'optimized locally',
    failedCount: 'failed',
    processedFilesDetails: 'Processed files details',
    liveOptimizedPreview: 'Live Optimized Preview',
    previewDimensions: 'Live preview dimensions',
    pixelLimitHint: '1 to 16,384 px',
    unsupportedFilesAlert: 'No supported files detected (supported formats: JPG, PNG, WebP, AVIF, HEIC, GIF, BMP, TIFF and PDF).',
    duplicateFilesAlert: 'All selected files are already in the queue.',
    fileLoadError: 'Unable to access metadata for selected files.',
    pdfSplitModeTitle: 'Split mode',
    pdfMergeOrderTitle: 'merge order',
    watchFolderDefaultName: 'Folder',
    watchFolderDisableTooltip: 'Disable this watched folder',
    watchFolderEnableTooltip: 'Enable this watched folder',
    watchFolderSameAsInputError: 'The output folder cannot be identical to the watched folder.',
    errorBoundaryTitle: 'An unexpected error occurred',
    errorBoundaryDesc: 'The interface ran into a problem. Your original files have not been modified.',
    errorBoundaryDetails: 'Technical details',
    errorBoundaryCopy: 'Copy details',
    errorBoundaryCopied: 'Copied!',
    errorBoundaryReload: 'Reload application',
  },

  es: {
    appName: 'FileMint',
    tagline: 'Optimizador y conversor local de imágenes y PDF',
    cancel: 'Cancelar',
    close: 'Cerrar',
    confirm: 'Confirmar',
    continue: 'Continuar',
    save: 'Guardar',
    back: 'Volver',
    delete: 'Eliminar',
    reset: 'Restablecer',
    systemLanguage: 'Idioma del sistema',
    french: 'Français',
    english: 'English',
    spanish: 'Español',
    german: 'Deutsch',
    kbUnit: 'KB',
    mbUnit: 'MB',
    pagesWord: 'páginas',
    pageWord: 'página',
    filesWord: 'archivos',
    pdfProfileSlugReadable: 'legible',
    pdfProfileSlugBalanced: 'equilibrado',
    destinationShort: 'Carpeta',
    spaceKey: 'Espacio',
    renamedTag: 'renombrado',
    lifetimeSavedInline: 'de espacio ahorrado',
    lifetimeFilesSingleInline: 'archivo optimizado',
    noTelemetryShort: 'Cero telemetría: ningún archivo ni dato se envía por internet.',

    welcomeTitle: 'Bienvenido a FileMint',
    welcomeSubtitle: 'Procesamiento 100% local, sin conexión y respetuoso con tu privacidad.',
    chooseLanguage: 'Elige el idioma de la aplicación:',
    chooseLanguageDesc: 'Puedes cambiarlo en cualquier momento en los ajustes.',
    getStarted: 'Comenzar',

    settingsTooltip: 'Ajustes y preferencias',
    themeLight: 'Claro',
    themeDark: 'Oscuro',
    themeSystem: 'Sistema',
    themeSystemDesc: 'Sigue automáticamente el tema del sistema',
    themeSystemWindows: 'Ajuste del sistema',
    chooseTheme: 'Elige el tema de la aplicación:',
    defaultLabel: 'Predeterminado',

    dropTitle: 'Arrastra y suelta tus archivos aquí',
    dropSubtitle: 'Compatible con imágenes (JPEG, PNG, WebP, AVIF, HEIC, GIF, BMP, TIFF) y documentos PDF. Procesamiento por lotes hasta 500 archivos.',
    selectFiles: 'Seleccionar archivos',
    imagesCardTitle: 'Imágenes y fotos',
    imagesCardSubtitle: 'Redimensiona, rota, refleja, aplica filtros y convierte a WebP, AVIF, JPEG y PNG.',
    pdfCardTitle: 'Documentos PDF',
    pdfCardSubtitle: 'Compresión estructural local, fusión, división y conversión a imágenes.',
    privacyBadge: '100% local y sin conexión: ningún archivo se envía a ningún servidor.',
    privacyBadgeShort: '100% local y sin conexión',

    fileQueue: 'Cola de procesamiento',
    fileCountSingle: 'archivo',
    fileCountPlural: 'archivos',
    clearAll: 'Limpiar todo',
    addMore: 'Añadir',
    removeFileTooltip: 'Quitar este archivo',

    tabPresets: 'Perfiles',
    tabManipulate: 'Retoque',
    tabResize: 'Tamaño',
    tabCompress: 'Calidad',
    tabConvert: 'Formato',
    manipulationTitle: 'Retoque y efectos',
    rotationTitle: 'Rotación de imagen',
    rotate0: '0° (Normal)',
    rotate90: '90° (Derecha)',
    rotate180: '180° (Invertir)',
    rotate270: '270° (Izquierda)',
    rotateCwQuick: 'Rotar 90°',
    flipTitle: 'Volteo (Efecto espejo)',
    flipHorizontal: 'Espejo horizontal',
    flipVertical: 'Espejo vertical',
    flipHorizontalLabel: 'Horizontal',
    flipVerticalLabel: 'Vertical',
    colorEffectsTitle: 'Efectos de color',
    grayscale: 'Escala de grises (B/N)',
    grayscaleDesc: 'Convierte la imagen a monocromo puro manteniendo la nitidez.',
    filterNone: 'Ninguno',
    filterNoneDesc: 'Conserva los colores naturales originales.',
    filterGrayscale: 'B/N',
    filterGrayscaleDesc: 'Escala de grises suave y equilibrada.',
    filterSepia: 'Sepia',
    filterSepiaDesc: 'Tono cálido y retro estilo copia fotográfica.',
    filterInvert: 'Negativo',
    filterInvertDesc: 'Invierte los colores (efecto negativo).',
    filterBinarize: 'B/N Puro',
    filterBinarizeDesc: 'Umbral de 1 bit de alto contraste (blanco y negro estricto).',
    resetManipulations: 'Restablecer retoques',
    presetNone: 'Ninguno',
    presetNoneDesc: 'Conserva el archivo original sin cambios, redimensionamiento ni compresión.',
    presetWeb: 'Web',
    presetWebDesc: 'Máx. 1920×1080 px, formato WebP, calidad 75%',
    presetQuality: 'Calidad',
    presetQualityDesc: 'Dimensiones originales, formato fuente, calidad 92%',
    presetLight: 'Ligero',
    presetLightDesc: 'Escala 75%, formato WebP, compresión alta (calidad 60%)',
    presetCustom: 'Personalizado',
    customProfilesTitle: 'Perfiles personalizados',
    createProfile: 'Crear perfil',
    saveCurrentAsProfile: 'Guardar configuración actual',
    profileNamePlaceholder: 'Nombre del perfil (ej.: Para blog 1200px)',
    profileNameRequired: 'Introduce un nombre para este perfil',
    maxProfilesReached: 'Límite máximo de 20 perfiles alcanzado',
    deleteProfile: 'Eliminar este perfil',
    renameProfile: 'Renombrar este perfil',
    updateProfileWithCurrent: 'Actualizar con los ajustes actuales',
    restoreDefaultProfiles: 'Restaurar perfiles predeterminados',
    profileUpdated: '¡Perfil actualizado!',
    noCustomProfiles: 'Sin perfiles personalizados',
    noCustomProfilesDesc: 'Ajusta tamaño, compresión y formato, y guarda tu perfil para reutilizarlo en un clic.',
    exportProfiles: 'Exportar (JSON)',
    importProfiles: 'Importar (JSON)',
    exportImportTitle: 'Exportar / Importar perfiles',
    exportSuccess: '¡Perfiles exportados correctamente!',
    importSuccess: '¡Perfiles importados correctamente!',
    importOverwriteWarning: 'La importación sobrescribirá y reemplazará todos tus perfiles actuales.',
    importConfirmTitle: '¿Sobrescribir e importar perfiles?',
    importConfirmMessage: 'Esta operación reemplazará definitivamente tus perfiles actuales por los {count} perfil(es) del archivo JSON. ¿Deseas continuar?',
    importConfirmButton: 'Sobrescribir e importar',
    importErrorInvalidJson: 'El archivo seleccionado no es un JSON válido.',
    importErrorNoValidProfiles: 'No se encontraron perfiles de imagen válidos en este archivo.',
    detectedProfilesInFile: 'Perfil(es) detectado(s) en el archivo:',
    resizeMode: 'Modo de redimensionamiento',
    resizeNone: 'Dimensiones originales',
    resizePercentage: 'Porcentaje',
    resizeMaxBounds: 'Límite máximo',
    resizeExact: 'Ancho × Alto',
    targetPercentage: 'Porcentaje objetivo:',
    maxDimensions: 'Dimensiones máximas permitidas:',
    maxWidth: 'Ancho máx. (px)',
    maxHeight: 'Alto máx. (px)',
    exactDimensions: 'Dimensiones exactas:',
    width: 'Ancho (px)',
    height: 'Alto (px)',
    maintainAspect: 'Mantener la proporción de la imagen',
    doNotUpscale: 'Nunca ampliar imágenes más pequeñas',
    compressionLevel: 'Nivel de compresión',
    enableCompression: 'Activar compresión',
    enableCompressionDesc: 'Optimiza el tamaño del archivo según la calidad elegida',
    noCompression: 'Sin compresión',
    noCompressionDesc: 'Conserva la calidad original al 100% sin compresión con pérdida',
    noCompressionTitle: 'Compresión desactivada',
    noCompressionNotice: 'Las imágenes no sufrirán compresión con pérdida. Sin cambios de tamaño ni efectos, los archivos originales permanecen intactos.',
    noCompressionBadge: 'Calidad original',
    compressionModeQuality: 'Calidad manual',
    compressionModeTargetSize: 'Tamaño máx.',
    targetSizeTitle: 'Peso máximo objetivo',
    targetSizeDesc: 'FileMint ajusta automáticamente la compresión y las dimensiones para no superar este límite (ideal para formularios y subidas).',
    targetSizeQuickPills: 'Objetivos frecuentes:',
    targetSizeCustomLabel: 'Tamaño límite:',
    pdfPresetProfiles: 'Perfiles predefinidos',
    pdfTargetSizeDesc: 'FileMint recomprime los flujos e imágenes integradas para que el PDF final cumpla este límite.',
    encodingQuality: 'Calidad de codificación:',
    qualityLight: 'Ligero',
    qualityBalanced: 'Equilibrado',
    qualityMax: 'Máx.',
    lossless: 'Compresión sin pérdida (Lossless)',
    losslessDesc: 'Optimiza PNG y WebP sin alterar ni un solo píxel.',
    metadataPrivacyTitle: 'Privacidad y metadatos',
    metadataPrivacyDesc: 'Gestiona los datos sensibles guardados en tus fotos (ubicación GPS, cámara, fecha).',
    metadataRemoveGps: 'Eliminar solo el GPS',
    metadataRemoveGpsDesc: 'Recomendado: borra las coordenadas GPS privadas conservando cámara, fecha y ajustes.',
    metadataRemoveAll: 'Eliminar todos los metadatos',
    metadataRemoveAllDesc: 'Limpieza total (EXIF, GPS, autor, cámara) para máxima privacidad y menor peso.',
    metadataKeepAll: 'Conservar todos los metadatos',
    metadataKeepAllDesc: 'Mantiene intactos todos los metadatos EXIF y GPS originales.',
    gpsDetectedBadge: 'GPS detectado',
    gpsCleanBadge: 'GPS anonimizado',
    gpsDetectedNotice: 'Coordenadas GPS detectadas en esta foto',
    outputFormatTitle: 'Formato de salida',
    keepOriginal: 'Mantener original',
    keepOriginalDesc: 'Mismo formato fuente (GIF, BMP, etc.)',
    webpDesc: 'Moderno y muy compacto',
    avifDesc: 'Nueva generación AV1, máxima compresión y fidelidad',
    jpegDesc: 'Universal para fotos',
    pngDesc: 'Admite transparencia',
    formatAvif: 'AVIF (Alta eficiencia)',
    transparencyWarning: 'Atención: pérdida de transparencia',
    transparencyWarningDesc: 'El formato JPEG no admite transparencia. El fondo transparente se reemplazará por blanco.',

    pdfProfileTitle: 'Perfil de optimización PDF',
    profileBalanced: 'Equilibrado',
    profileBalancedDesc: 'Compresión estándar sin pérdida visual en el texto.',
    profileReadable: 'Legible',
    profileReadableDesc: 'Calidad superior ideal para documentos oficiales o archivo.',
    profileCompact: 'Compacto',
    profileCompactDesc: 'Compresión máxima recomendada para escaneos pesados.',
    advancedOptions: 'Optimizaciones estructurales',
    optimizeStructure: 'Optimización estructural del PDF',
    optimizeStructureDesc: 'Elimina objetos huérfanos, flujos duplicados y metadatos innecesarios.',
    recompressStreams: 'Recompresión de flujos Flate',
    recompressStreamsDesc: 'Recodificación interna sin pérdida de los flujos de contenido.',
    pdfBadgeRecommended: 'Recomendado',
    pdfBadgeOffice: 'Calidad oficina',
    pdfBadgeScans: 'Escaneos y archivo',
    pdfSafetyNote: 'El texto seleccionable, los enlaces y la maquetación se conservan intactos.',

    noFileSelected: 'Ningún archivo seleccionado.',
    initial: 'Inicial:',
    result: 'Resultado:',
    projected: 'Estimado:',
    calculating: 'Calculando...',
    previewLoading: 'Generando vista previa local...',
    previewUnavailable: 'Vista previa no disponible',
    viewSideBySide: 'Lado a lado',
    viewSplit: 'Deslizador',
    viewSingle: 'Solo resultado',
    noChangesToCompare: 'Sin cambios para comparar',
    noChangesToPerform: 'Sin cambios por realizar',
    noChangesHelp: 'No hay cambios seleccionados: activa la compresión o aplica un perfil para iniciar.',
    optimizeWithQualityPreset: 'Optimizar (Perfil Calidad)',
    compressionExplanationNote: 'Incluso sin redimensionar, FileMint reduce el tamaño reconstruyendo las tablas internas y limpiando metadatos innecesarios.',
    originalFileNoChanges: 'Archivo original (sin cambios)',
    enlarge: 'Ampliar',
    clickToEnlarge: 'Clic para ampliar',
    zoomIn: 'Acercar',
    zoomOut: 'Alejar',
    resetZoom: 'Restablecer zoom',
    dragToPan: 'Arrastra para moverte por la imagen',
    shortcuts: 'Atajos:',
    shortcutEsc: 'Cerrar',
    shortcutZoom: 'Zoom',
    shortcutReset: 'Restablecer',
    loupeTitle: 'Lupa A/B',
    loupeTooltip: 'Lupa sincronizada (Tecla L)',
    loupeZoomToggle: 'Aumento de la lupa',
    loupeShortcutHint: 'L: Lupa • Espacio: 200%/400% • Rueda: Zoom',
    zoomFit: 'Ajustar',
    pdfProfileSelected: 'Perfil seleccionado:',
    pdfExplanation: 'El texto, las fuentes y los trazos permanecen nítidos y legibles.',
    pdfPage1Preview: 'Vista página 1',
    viewVisualPreview: 'Vista visual',
    viewDocumentDetails: 'Detalles del documento',
    initialWeight: 'Peso inicial',
    estimatedWeight: 'Peso estimado',
    estimatedSizeTooltip: 'Valor indicativo aproximado (estimado en directo)',
    savings: 'Ahorro',

    tabPdfCompress: 'Comprimir',
    tabPdfMerge: 'Unir',
    tabPdfSplit: 'Dividir',
    pdfMergeTitle: 'Unir PDFs',
    pdfMergeDesc: 'Combina varios archivos PDF en un único documento ordenado.',
    pdfMergeNeedsTwo: 'Importa al menos 2 archivos PDF para activar la fusión.',
    pdfMergeTotalPages: 'Total de páginas a unir:',
    pdfMergeOutputNameLabel: 'Nombre del archivo unido:',
    pdfMergeOutputNamePlaceholder: '{nom}_fusion.pdf',
    pdfMergeButton: 'Unir PDFs',
    pdfSplitTitle: 'Dividir y extraer',
    pdfSplitDesc: 'Extrae páginas específicas o divide el documento página por página.',
    pdfSplitActionSingle: 'Extraer en 1 archivo PDF',
    pdfSplitActionSingleDesc: 'Reúne todas las páginas seleccionadas en un nuevo documento único.',
    pdfSplitActionSeparate: '1 archivo por página',
    pdfSplitActionSeparateDesc: 'Divide cada página en un documento PDF independiente.',
    pdfSplitRangeLabel: 'Rango o números de página:',
    pdfSplitRangePlaceholder: 'Ej.: 1-3, 5, 8-10, even...',
    pdfSplitRangeHelp: 'Sintaxis: 1-5, 8, 12, even, odd, pairs, impairs',
    pdfSelectAll: 'Marcar todo',
    pdfDeselectAll: 'Desmarcar todo',
    pdfInvertSelection: 'Invertir',
    pdfSelectEven: 'Pares',
    pdfSelectOdd: 'Impares',
    pdfSelectedPagesCount: 'página(s) seleccionada(s)',
    pdfExtractButton: 'Extraer páginas',
    pdfSplitAllButton: 'Dividir en archivos individuales',
    pdfMoveUp: 'Subir',
    pdfMoveDown: 'Bajar',
    pdfPageNumber: 'Página',

    tabPdfToImage: 'Imágenes',
    pdfToImageTitle: 'Convertir a imágenes',
    pdfToImageDesc: 'Exporta las páginas elegidas de este PDF como archivos de imagen.',
    pdfToImageFormatLabel: 'Formato de salida',
    pdfToImageDpiLabel: 'Resolución (DPI)',
    pdfToImageDpiWeb: 'Web / Pantalla',
    pdfToImageDpiStandard: 'Equilibrado',
    pdfToImageDpiHigh: 'Alta nitidez',
    pdfToImageDpiPrint: 'Impresión',
    pdfToImageQualityLabel: 'Calidad de codificación',
    pdfToImageLossless: 'Compresión sin pérdida',
    pdfToImageLosslessDesc: 'Conserva cada píxel idéntico (archivo más grande).',
    pdfToImageLosslessPngNote: 'PNG es un formato sin pérdida optimizado automáticamente.',
    pdfToImageTransparentBg: 'Conservar transparencia',
    pdfToImageTransparentBgDesc: 'Deja el fondo de las páginas transparente en lugar de blanco.',
    pdfToImageWhiteBgNote: 'Fondo blanco aplicado automáticamente (sin canal alfa).',
    pdfToImageButton: 'Convertir a',
    pdfToImageEstimatedDims: 'Dimensiones página 1:',
    pdfToImagePageError: 'No se pudo convertir la página',
    pdfToImageResultSubtitle: 'imagen(es) generada(s) localmente',
    pdfToImageTotalSize: 'Tamaño total',
    pdfToImageSourceSize: 'PDF fuente',

    destinationFolder: 'Carpeta de destino',
    destinationAndNaming: 'Carpeta y nombres',
    namingPatternTitle: 'Regla de renombrado por lotes',
    namingPatternDesc: 'Usa variables dinámicas para renombrar automáticamente tus archivos.',
    namingPatternPlaceholder: 'ej.: {nom}_{largeur}x{hauteur}_q{qualite}',
    namingPatternPreview: 'Vista previa del nombre:',
    namingPresetDefault: 'Predet. ({nom})',
    tagOriginalName: 'Nombre fuente',
    tagWidth: 'Ancho',
    tagHeight: 'Alto',
    tagQuality: 'Calidad',
    tagIndex: 'Índice (01)',
    tagDate: 'Fecha',
    tagFormat: 'Formato',
    tagPdfProfile: 'Perfil PDF',
    subfolderNameLabel: 'Nombre de la subcarpeta',
    subfolderNamePlaceholder: 'ej.: FileMint u Optimizado',
    exportLocationSection: 'Ubicación de exportación',
    defaultExportMode: 'Comportamiento de exportación predeterminado',
    defaultSubfolderName: 'Nombre de subcarpeta relativa',
    defaultCustomFolder: 'Carpeta fija personalizada',
    renamedNotice: 'Renombrado automáticamente para conservar el original',
    sourceFile: 'Origen',
    namingPatternPdfPlaceholder: 'ej.: {nom}_{profil}',
    modeSubfolder: 'Subcarpeta relativa (Recomendado)',
    modeSubfolderDesc: 'Crea una carpeta FileMint junto a tus archivos sin sobrescribirlos.',
    modeSame: 'Misma carpeta que el original',
    modeSameDesc: 'Los archivos modificados se guardarán en el mismo sitio con sufijo si hace falta.',
    modeCustom: 'Carpeta personalizada...',
    chooseCustom: 'Examinar...',
    suffixLabel: 'Sufijo opcional (ej.: _optimizado):',
    overwriteModalTitle: 'Atención: sobrescribir originales',
    overwriteModalWarning: 'Has activado la sobrescritura directa. Esta acción es irreversible y reemplazará permanentemente tus archivos fuente.',
    overwriteCheckbox: 'Entiendo que los archivos originales serán sobrescritos',
    launchBatch: 'Iniciar procesamiento',

    processingTitle: 'Procesando...',
    cancelBatch: 'Detener',
    cancelling: 'Cancelando...',
    batchCompleted: '¡Procesamiento completado!',
    batchCancelled: 'Procesamiento interrumpido',
    totalFiles: 'Archivos procesados',
    spaceSaved: 'Espacio ahorrado',
    successRate: 'Éxito',
    openDestination: 'Abrir carpeta',
    newBatch: 'Nuevo lote',

    settingsTitle: 'Ajustes de FileMint',
    lifetimeStatsTitle: 'Impacto y estadísticas',
    lifetimeSpaceSaved: 'Espacio en disco ahorrado',
    lifetimeFilesOptimized: 'Archivos optimizados',
    lifetimeLocalNotice: '100% calculado y guardado localmente en este equipo.',
    lifetimeMilestone: 'Impacto acumulado desde la instalación',
    lifetimePill: 'ahorrados en total',
    lifetimePillSavedSingle: 'ahorrado en total',
    lifetimePillFiles: 'archivos optimizados',
    lifetimePillFilesSingle: 'archivo optimizado',
    resetStats: 'Reiniciar contadores',
    resetStatsConfirm: '¿Seguro que quieres poner a cero los contadores de espacio ahorrado y archivos?',
    generalSection: 'Preferencias generales',
    appearance: 'Apariencia y tema',
    themeDarkLabel: 'Tema oscuro',
    themeLightLabel: 'Tema claro',
    autoSwitchToFileLabel: 'Cambiar automáticamente al archivo añadido',
    autoSwitchToFileDesc: 'Muestra al instante la vista previa del último archivo importado.',
    languageSection: 'Idioma de la aplicación',
    defaultTabSection: 'Pestaña inicial al abrir imágenes',
    defaultPresetSection: 'Perfil de imagen predeterminado',
    systemIntegration: 'Menú contextual de Windows',
    contextMenuLabel: 'Menú contextual (clic derecho en el Explorador)',
    contextMenuDesc: 'Accede a FileMint con clic derecho sobre tus imágenes y PDF.',
    contextMenuLevelTitle: 'Estilo del menú contextual (clic derecho):',
    contextMenuDisabled: 'Desactivado',
    contextMenuDisabledDesc: 'No mostrar FileMint en el clic derecho del Explorador.',
    contextMenuModern: 'Moderno (Windows 11)',
    contextMenuModernDesc: 'Visible directamente en el primer clic derecho.',
    contextMenuClassic: 'Clásico (Windows 10 / 11)',
    contextMenuClassicDesc: 'Dentro de «Mostrar más opciones» o en Windows 10.',
    contextMenuRefreshNotice: 'La integración se aplica al instante en el Explorador de Windows.',
    contextMenuApplying: 'Configurando menú contextual de Windows...',
    contextMenuBadgeRecommended: 'Recomendado',
    contextMenuWelcomeTitle: 'Menú contextual (clic derecho Windows):',
    contextMenuWelcomeSubtitle: 'Accede directamente a FileMint desde el Explorador.',
    contextMenuReadyTitle: '¡Menú contextual listo!',
    contextMenuReadyDesc: 'FileMint ya está disponible con clic derecho sobre tus imágenes y PDF.',
    osBadgeWindows: 'Windows',
    osBadgeMac: 'macOS',
    osBadgeLinux: 'Linux',
    macOSIntegrationTitle: 'Integración macOS',
    macOSIntegrationDesc: 'FileMint se integra de forma nativa con macOS.',
    macOSDockFeature: 'Arrastra y suelta archivos directamente en el icono del Dock o la ventana.',
    macOSWatchFolderFeature: 'Carpetas vigiladas (FSEvents) para comprimir automáticamente tus archivos.',
    macOSGatekeeperTip: 'Consejo: si macOS muestra «FileMint está dañado» tras actualizar, ejecuta este comando.',
    macOSCopyCommand: 'Copiar comando',
    macOSCopied: '¡Comando copiado!',
    linuxIntegrationTitle: 'Integración Linux',
    linuxIntegrationDesc: 'FileMint es compatible con entornos X11 y Wayland.',
    linuxDesktopFeature: 'Arrastra y suelta tus archivos directamente en la aplicación.',
    linuxWatchFolderFeature: 'Carpetas vigiladas nativas (inotify) para optimizar en segundo plano.',
    linuxCliFeature: 'Soporte de argumentos por línea de comandos para scripts y automatizaciones.',
    watchFolderSection: 'Carpetas vigiladas',
    watchFolderDesc: 'Comprime en segundo plano los archivos depositados en tus carpetas vigiladas.',
    watchFoldersSection: 'Carpetas vigiladas',
    watchFoldersDesc: 'Comprime en segundo plano los archivos depositados en cada carpeta con su perfil y destino.',
    addWatchFolder: 'Añadir carpeta vigilada',
    watchFolderEmpty: 'Sin carpetas vigiladas',
    watchFolderEmptyDesc: 'Añade una o varias carpetas para procesar automáticamente imágenes y PDF al guardarlos allí.',
    watchFolderName: 'Nombre de la regla (opcional)',
    watchFolderNamePlaceholder: 'Ej.: Capturas, Fotos, Escaneos...',
    deleteWatchFolder: 'Eliminar esta carpeta vigilada',
    watchFoldersActivePlural: 'carpetas activas',
    watchFoldersActiveSingular: 'carpeta activa',
    duplicateWatchFolderAlert: 'Esta carpeta ya está vigilada por otra regla.',
    watchFolderResetDest: 'Restablecer a subcarpeta predeterminada',
    watchFolderEnable: 'Activar vigilancia automática',
    watchFolderEnableDesc: 'Procesa automáticamente los archivos al guardarlos o soltarlos en la carpeta.',
    watchFolderPath: 'Carpeta vigilada:',
    watchFolderBrowse: 'Examinar...',
    watchFolderSelectPlaceholder: 'Selecciona una carpeta a vigilar...',
    watchFolderDestPath: 'Carpeta de salida:',
    watchFolderDefaultSubfolder: 'Subcarpeta FileMint_Optimized predeterminada',
    watchFolderDeleteSource: 'Modo buzón: eliminar el original tras éxito',
    watchFolderDeleteSourceDesc: 'Ideal si usas una carpeta temporal solo para soltar archivos.',
    watchFolderStatusActive: 'Vigilancia activa',
    watchFolderStatusIdle: 'Vigilancia pendiente de configuración',
    watchFolderProcessedToast: 'Archivo optimizado automáticamente:',
    watchFolderProfileLabel: 'Perfil de optimización:',
    watchFolderProfileDefault: 'Perfil predeterminado de la app',
    updatesSection: 'Actualizaciones',
    updateCheckLabel: 'Comprobar automáticamente al iniciar',
    updateCheckDesc: 'Consulta GitHub Releases discretamente (sin telemetría ni datos privados).',
    checkForUpdatesNow: 'Comprobar ahora',
    checking: 'Comprobando...',
    upToDate: 'FileMint está actualizado',
    updateAvailable: '¡Nueva versión disponible!',
    updateAction: 'Actualizar a v{version}',
    updateRestartToApply: 'Reiniciar para aplicar la actualización',
    updateRestartShort: 'Reiniciar',
    updateRetry: 'Error • Reintentar',
    openDownloadPage: 'Descargar',
    updateDownloadAndInstall: 'Actualizar y reiniciar',
    updateDownloading: 'Descargando actualización...',
    updateInstalling: 'Actualizando y reiniciando...',
    updateError: 'Error al descargar la actualización',
    updateReleaseNotes: 'Notas de la versión',
    privacySection: 'Privacidad y procesamiento local',
    privacyP1: 'FileMint está diseñado desde cero para respetar tu privacidad:',
    privacyItem1: 'Cero telemetría, cero rastreadores, cero cookies, sin cuentas de usuario.',
    privacyItem2: '100% sin conexión: tus imágenes y documentos nunca salen de tu equipo.',
    privacyItem3: 'Solo se realiza una consulta pública a GitHub Releases si activas la búsqueda de actualizaciones.',
    madeWithLove: 'FileMint • Motor nativo Rust & Tauri • Windows, macOS y Linux',
    namingVariablesLabel: 'Variables:',
    recommended: 'Recomendado',
    mirrorSummary: 'Espejo',
    bwSummary: 'B/N',
    sepiaSummary: 'Sepia',
    invertSummary: 'Negativo',
    binarizeSummary: 'B/N Puro',
    noGpsSummary: 'Sin GPS',
    noExifSummary: 'Sin EXIF',
    initializing: 'Inicializando...',
    progressLabel: 'Progreso',
    alreadySavedCount: '¡Ya {amount} ahorrados!',
    optimizedLocally: 'optimizado(s) localmente',
    failedCount: 'error(es)',
    processedFilesDetails: 'Detalle de archivos procesados',
    liveOptimizedPreview: 'Vista previa en directo',
    previewDimensions: 'Dimensiones de vista previa',
    pixelLimitHint: '1 a 16 384 px',
    unsupportedFilesAlert: 'No se detectaron archivos compatibles (JPG, PNG, WebP, AVIF, HEIC, GIF, BMP, TIFF y PDF).',
    duplicateFilesAlert: 'Todos los archivos seleccionados ya están en la cola.',
    fileLoadError: 'No se pudieron leer los metadatos de los archivos seleccionados.',
    pdfSplitModeTitle: 'Modo de división',
    pdfMergeOrderTitle: 'orden de fusión',
    watchFolderDefaultName: 'Carpeta',
    watchFolderDisableTooltip: 'Desactivar esta carpeta vigilada',
    watchFolderEnableTooltip: 'Activar esta carpeta vigilada',
    watchFolderSameAsInputError: 'La carpeta de salida no puede ser igual a la carpeta vigilada.',
    errorBoundaryTitle: 'Se ha producido un error inesperado',
    errorBoundaryDesc: 'La interfaz encontró un problema. Tus archivos originales no han sido modificados.',
    errorBoundaryDetails: 'Detalles técnicos',
    errorBoundaryCopy: 'Copiar detalles',
    errorBoundaryCopied: '¡Copiado!',
    errorBoundaryReload: 'Recargar aplicación',
  },

  de: {
    appName: 'FileMint',
    tagline: 'Lokaler Bild- und PDF-Optimierer und -Konverter',
    cancel: 'Abbrechen',
    close: 'Schließen',
    confirm: 'Bestätigen',
    continue: 'Weiter',
    save: 'Speichern',
    back: 'Zurück',
    delete: 'Löschen',
    reset: 'Zurücksetzen',
    systemLanguage: 'Systemsprache',
    french: 'Français',
    english: 'English',
    spanish: 'Español',
    german: 'Deutsch',
    kbUnit: 'KB',
    mbUnit: 'MB',
    pagesWord: 'Seiten',
    pageWord: 'Seite',
    filesWord: 'Dateien',
    pdfProfileSlugReadable: 'lesbar',
    pdfProfileSlugBalanced: 'ausgewogen',
    destinationShort: 'Ordner',
    spaceKey: 'Leertaste',
    renamedTag: 'umbenannt',
    lifetimeSavedInline: 'Speicherplatz gespart',
    lifetimeFilesSingleInline: 'optimierte Datei',
    noTelemetryShort: 'Keine Telemetrie: Dateien und Daten verlassen niemals Ihren Computer.',

    welcomeTitle: 'Willkommen bei FileMint',
    welcomeSubtitle: '100% lokale Offline-Verarbeitung – absolut privat und sicher.',
    chooseLanguage: 'Anwendungssprache wählen:',
    chooseLanguageDesc: 'Sie können dies jederzeit in den Einstellungen ändern.',
    getStarted: 'Loslegen',

    settingsTooltip: 'Einstellungen',
    themeLight: 'Hell',
    themeDark: 'Dunkel',
    themeSystem: 'System',
    themeSystemDesc: 'Folgt automatisch dem Systemdesign',
    themeSystemWindows: 'Systemeinstellung',
    chooseTheme: 'Design wählen:',
    defaultLabel: 'Standard',

    dropTitle: 'Dateien hier ablegen',
    dropSubtitle: 'Unterstützt Bilder (JPEG, PNG, WebP, AVIF, HEIC, GIF, BMP, TIFF) und PDF-Dokumente. Stapelverarbeitung bis 500 Dateien.',
    selectFiles: 'Dateien auswählen',
    imagesCardTitle: 'Bilder & Fotos',
    imagesCardSubtitle: 'Skalieren, drehen, spiegeln, filtern und in WebP, AVIF, JPEG, PNG konvertieren.',
    pdfCardTitle: 'PDF-Dokumente',
    pdfCardSubtitle: 'Lokale Komprimierung, Zusammenführen, Teilen und Umwandlung in Bilder.',
    privacyBadge: '100% lokal & offline: Keine Datei wird an einen Server gesendet.',
    privacyBadgeShort: '100% lokal & offline',

    fileQueue: 'Warteschlange',
    fileCountSingle: 'Datei',
    fileCountPlural: 'Dateien',
    clearAll: 'Alle leeren',
    addMore: 'Hinzufügen',
    removeFileTooltip: 'Datei entfernen',

    tabPresets: 'Profile',
    tabManipulate: 'Retusche',
    tabResize: 'Größe',
    tabCompress: 'Qualität',
    tabConvert: 'Format',
    manipulationTitle: 'Retusche & Effekte',
    rotationTitle: 'Bilddrehung',
    rotate0: '0° (Normal)',
    rotate90: '90° (Rechts)',
    rotate180: '180° (Drehen)',
    rotate270: '270° (Links)',
    rotateCwQuick: 'Um 90° drehen',
    flipTitle: 'Spiegeln',
    flipHorizontal: 'Horizontal spiegeln',
    flipVertical: 'Vertikal spiegeln',
    flipHorizontalLabel: 'Horizontal',
    flipVerticalLabel: 'Vertikal',
    colorEffectsTitle: 'Farbeffekte',
    grayscale: 'Graustufen (S/W)',
    grayscaleDesc: 'Wandelt das Bild verlustfrei in klares Schwarz-Weiß um.',
    filterNone: 'Keine',
    filterNoneDesc: 'Behält die natürlichen Originalfarben bei.',
    filterGrayscale: 'S/W',
    filterGrayscaleDesc: 'Ausgewogene, weiche Graustufen.',
    filterSepia: 'Sepia',
    filterSepiaDesc: 'Warmer Retro-Farbton wie beim Analogabzug.',
    filterInvert: 'Negativ',
    filterInvertDesc: 'Kehrt die Farben um (Negativ-Effekt).',
    filterBinarize: 'Reines S/W',
    filterBinarizeDesc: 'Kontrastreiches 1-Bit-Schwarz-Weiß.',
    resetManipulations: 'Retusche zurücksetzen',
    presetNone: 'Keine',
    presetNoneDesc: 'Behält die Originaldatei ohne Änderungen oder Komprimierung bei.',
    presetWeb: 'Web',
    presetWebDesc: 'Max. 1920×1080 px, WebP, Qualität 75%',
    presetQuality: 'Qualität',
    presetQualityDesc: 'Originalmaße, Quellformat, Qualität 92%',
    presetLight: 'Leicht',
    presetLightDesc: 'Skalierung 75%, WebP, starke Kompression (60%)',
    presetCustom: 'Benutzerdefiniert',
    customProfilesTitle: 'Eigene Profile',
    createProfile: 'Neues Profil',
    saveCurrentAsProfile: 'Aktuelle Einstellungen speichern',
    profileNamePlaceholder: 'Profilname (z. B. Blog 1200px)',
    profileNameRequired: 'Bitte einen Profilnamen eingeben',
    maxProfilesReached: 'Maximal 20 Profile erreicht',
    deleteProfile: 'Profil löschen',
    renameProfile: 'Profil umbenennen',
    updateProfileWithCurrent: 'Mit aktuellen Einstellungen aktualisieren',
    restoreDefaultProfiles: 'Standardprofile wiederherstellen',
    profileUpdated: 'Profil aktualisiert!',
    noCustomProfiles: 'Keine eigenen Profile',
    noCustomProfilesDesc: 'Passen Sie Größe, Kompression und Format an und speichern Sie Ihr Profil für später.',
    exportProfiles: 'Export (JSON)',
    importProfiles: 'Import (JSON)',
    exportImportTitle: 'Profile exportieren / importieren',
    exportSuccess: 'Profile erfolgreich exportiert!',
    importSuccess: 'Profile erfolgreich importiert!',
    importOverwriteWarning: 'Beim Import werden alle vorhandenen Profile überschrieben.',
    importConfirmTitle: 'Profile überschreiben und importieren?',
    importConfirmMessage: 'Dadurch werden Ihre bisherigen Profile dauerhaft durch {count} Profil(e) aus der JSON-Datei ersetzt. Fortfahren?',
    importConfirmButton: 'Überschreiben & importieren',
    importErrorInvalidJson: 'Die ausgewählte Datei ist kein gültiges JSON.',
    importErrorNoValidProfiles: 'Keine gültigen Bildprofile in dieser Datei gefunden.',
    detectedProfilesInFile: 'Gefundene Profile in der Datei:',
    resizeMode: 'Skalierungsmodus',
    resizeNone: 'Originalmaße',
    resizePercentage: 'Prozent',
    resizeMaxBounds: 'Max. Grenzen',
    resizeExact: 'Breite × Höhe',
    targetPercentage: 'Zielprozent:',
    maxDimensions: 'Maximale Abmessungen:',
    maxWidth: 'Max. Breite (px)',
    maxHeight: 'Max. Höhe (px)',
    exactDimensions: 'Exakte Zielmaße:',
    width: 'Breite (px)',
    height: 'Höhe (px)',
    maintainAspect: 'Seitenverhältnis beibehalten',
    doNotUpscale: 'Kleinere Bilder niemals vergrößern',
    compressionLevel: 'Komprimierungsstufe',
    enableCompression: 'Komprimierung aktivieren',
    enableCompressionDesc: 'Optimiert die Dateigröße nach gewählter Qualitätsstufe',
    noCompression: 'Ohne Kompression',
    noCompressionDesc: 'Behält 100% der Originalqualität ohne Qualitätsverlust bei',
    noCompressionTitle: 'Komprimierung deaktiviert',
    noCompressionNotice: 'Es erfolgt keine verlustbehaftete Kompression. Ohne Skalierung oder Effekte bleiben die Originale unverändert.',
    noCompressionBadge: 'Originalqualität',
    compressionModeQuality: 'Manuelle Qualität',
    compressionModeTargetSize: 'Max. Zielgröße',
    targetSizeTitle: 'Maximale Zielgröße',
    targetSizeDesc: 'FileMint optimiert Kompression und Maße automatisch, damit das Limit nie überschritten wird.',
    targetSizeQuickPills: 'Häufige Limits:',
    targetSizeCustomLabel: 'Dateigrößenlimit:',
    pdfPresetProfiles: 'Vorgabeprofile',
    pdfTargetSizeDesc: 'FileMint komprimiert eingebettete Bilder und Streams neu, um dieses Ziel zu erreichen.',
    encodingQuality: 'Kodierungsqualität:',
    qualityLight: 'Leicht',
    qualityBalanced: 'Ausgewogen',
    qualityMax: 'Max.',
    lossless: 'Verlustfreie Kompression',
    losslessDesc: 'Optimiert PNG und WebP, ohne ein einziges Pixel zu verändern.',
    metadataPrivacyTitle: 'Datenschutz & Metadaten',
    metadataPrivacyDesc: 'Verwalten Sie sensible Fotodaten (GPS-Standort, Kamera, Datum).',
    metadataRemoveGps: 'Nur GPS entfernen',
    metadataRemoveGpsDesc: 'Empfohlen: Entfernt private GPS-Daten, behält Kamera, Datum und Einstellungen.',
    metadataRemoveAll: 'Alle Metadaten entfernen',
    metadataRemoveAllDesc: 'Vollständige Bereinigung (EXIF, GPS, Autor, Kamera) für maximale Privatsphäre.',
    metadataKeepAll: 'Alle Metadaten behalten',
    metadataKeepAllDesc: 'Bewahrt sämtliche originalen EXIF- und GPS-Daten auf.',
    gpsDetectedBadge: 'GPS erkannt',
    gpsCleanBadge: 'GPS entfernt',
    gpsDetectedNotice: 'GPS-Koordinaten in diesem Foto erkannt',
    outputFormatTitle: 'Ausgabeformat',
    keepOriginal: 'Original behalten',
    keepOriginalDesc: 'Gleiches Quellformat (GIF, BMP usw.)',
    webpDesc: 'Modern & sehr kompakt',
    avifDesc: 'AV1-Standard, höchste Kompression & Schärfe',
    jpegDesc: 'Universell für Fotos',
    pngDesc: 'Unterstützt Transparenz',
    formatAvif: 'AVIF (Hocheffizient)',
    transparencyWarning: 'Hinweis: Transparenzverlust',
    transparencyWarningDesc: 'JPEG unterstützt keine Transparenz. Transparente Bereiche werden weiß hinterlegt.',

    pdfProfileTitle: 'PDF-Optimierungsprofil',
    profileBalanced: 'Ausgewogen',
    profileBalancedDesc: 'Standardkompression ohne sichtbaren Textverlust.',
    profileReadable: 'Lesbar',
    profileReadableDesc: 'Hohe Qualität für offizielle Dokumente und Archive.',
    profileCompact: 'Kompakt',
    profileCompactDesc: 'Maximale Kompression für große Scans.',
    advancedOptions: 'Strukturoptimierungen',
    optimizeStructure: 'PDF-Struktur optimieren',
    optimizeStructureDesc: 'Entfernt verwaiste Objekte, doppelte Streams und unnötige Metadaten.',
    recompressStreams: 'Flate-Streams neu komprimieren',
    recompressStreamsDesc: 'Verlustfreie interne Neukodierung von Inhalts-Streams.',
    pdfBadgeRecommended: 'Empfohlen',
    pdfBadgeOffice: 'Büroqualität',
    pdfBadgeScans: 'Scans & Archiv',
    pdfSafetyNote: 'Auswählbarer Text, Links und Layout bleiben vollständig erhalten.',

    noFileSelected: 'Keine Datei ausgewählt.',
    initial: 'Original:',
    result: 'Ergebnis:',
    projected: 'Geschätzt:',
    calculating: 'Berechne...',
    previewLoading: 'Lokale Vorschau wird erstellt...',
    previewUnavailable: 'Vorschau nicht verfügbar',
    viewSideBySide: 'Nebeneinander',
    viewSplit: 'Schieberegler',
    viewSingle: 'Nur Ergebnis',
    noChangesToCompare: 'Keine Änderungen zum Vergleich',
    noChangesToPerform: 'Keine Änderungen ausgewählt',
    noChangesHelp: 'Keine Änderung aktiv: Aktivieren Sie die Komprimierung oder wählen Sie ein Profil.',
    optimizeWithQualityPreset: 'Optimieren (Qualitätsprofil)',
    compressionExplanationNote: 'Auch ohne Größenänderung verkleinert FileMint Dateien durch optimierte Kodierungstabellen und Bereinigung von Metadaten.',
    originalFileNoChanges: 'Originaldatei (unverändert)',
    enlarge: 'Vergrößern',
    clickToEnlarge: 'Zum Vergrößern klicken',
    zoomIn: 'Vergrößern',
    zoomOut: 'Verkleinern',
    resetZoom: 'Zoom zurücksetzen',
    dragToPan: 'Ziehen zum Verschieben',
    shortcuts: 'Kürzel:',
    shortcutEsc: 'Schließen',
    shortcutZoom: 'Zoom',
    shortcutReset: 'Zurücksetzen',
    loupeTitle: 'A/B-Lupe',
    loupeTooltip: 'Synchronisierte Lupe (Taste L)',
    loupeZoomToggle: 'Lupenvergrößerung',
    loupeShortcutHint: 'L: Lupe • Leertaste: 200%/400% • Mausrad: Zoom',
    zoomFit: 'Einpassen',
    pdfProfileSelected: 'Gewähltes Profil:',
    pdfExplanation: 'Text, Schriften und Vektoren bleiben gestochen scharf.',
    pdfPage1Preview: 'Vorschau Seite 1',
    viewVisualPreview: 'Visuelle Vorschau',
    viewDocumentDetails: 'Dokumentdetails',
    initialWeight: 'Ausgangsgröße',
    estimatedWeight: 'Geschätzte Größe',
    estimatedSizeTooltip: 'Richtwert (live geschätzt)',
    savings: 'Ersparnis',

    tabPdfCompress: 'Kompr.',
    tabPdfMerge: 'Fügen',
    tabPdfSplit: 'Teilen',
    pdfMergeTitle: 'PDFs zusammenführen',
    pdfMergeDesc: 'Kombinieren Sie mehrere PDFs in der gewünschten Reihenfolge.',
    pdfMergeNeedsTwo: 'Fügen Sie mindestens 2 PDF-Dateien hinzu, um sie zu verbinden.',
    pdfMergeTotalPages: 'Gesamtseitenzahl:',
    pdfMergeOutputNameLabel: 'Name der Zieldatei:',
    pdfMergeOutputNamePlaceholder: '{nom}_zusammengefuehrt.pdf',
    pdfMergeButton: 'PDFs verbinden',
    pdfSplitTitle: 'Teilen & Extrahieren',
    pdfSplitDesc: 'Extrahieren Sie einzelne Seiten oder teilen Sie jede Seite als eigene Datei.',
    pdfSplitActionSingle: 'In 1 PDF extrahieren',
    pdfSplitActionSingleDesc: 'Fasst alle gewählten Seiten in einem neuen Dokument zusammen.',
    pdfSplitActionSeparate: '1 Datei pro Seite',
    pdfSplitActionSeparateDesc: 'Speichert jede Seite als eigene PDF-Datei.',
    pdfSplitRangeLabel: 'Seitenbereich:',
    pdfSplitRangePlaceholder: 'Z. B. 1-3, 5, 8-10, even...',
    pdfSplitRangeHelp: 'Syntax: 1-5, 8, 12, even, odd',
    pdfSelectAll: 'Alle',
    pdfDeselectAll: 'Keine',
    pdfInvertSelection: 'Umkehren',
    pdfSelectEven: 'Gerade',
    pdfSelectOdd: 'Ungerade',
    pdfSelectedPagesCount: 'Seite(n) gewählt',
    pdfExtractButton: 'Seiten extrahieren',
    pdfSplitAllButton: 'In Einzelseiten teilen',
    pdfMoveUp: 'Nach oben',
    pdfMoveDown: 'Nach unten',
    pdfPageNumber: 'Seite',

    tabPdfToImage: 'Bilder',
    pdfToImageTitle: 'In Bilder konvertieren',
    pdfToImageDesc: 'Exportieren Sie gewählte PDF-Seiten als hochwertige Bilddateien.',
    pdfToImageFormatLabel: 'Ausgabeformat',
    pdfToImageDpiLabel: 'Auflösung (DPI)',
    pdfToImageDpiWeb: 'Web / Bildschirm',
    pdfToImageDpiStandard: 'Ausgewogen',
    pdfToImageDpiHigh: 'Hohe Schärfe',
    pdfToImageDpiPrint: 'Druck',
    pdfToImageQualityLabel: 'Kodierungsqualität',
    pdfToImageLossless: 'Verlustfreie Kompression',
    pdfToImageLosslessDesc: 'Erhält jedes Pixel exakt (größere Datei).',
    pdfToImageLosslessPngNote: 'PNG ist verlustfrei und wird automatisch optimiert.',
    pdfToImageTransparentBg: 'Transparenz behalten',
    pdfToImageTransparentBgDesc: 'Lässt Seitenhintergründe transparent statt weiß.',
    pdfToImageWhiteBgNote: 'Weißer Hintergrund wird automatisch angewandt.',
    pdfToImageButton: 'Konvertieren in',
    pdfToImageEstimatedDims: 'Maße Seite 1:',
    pdfToImagePageError: 'Seite konnte nicht konvertiert werden',
    pdfToImageResultSubtitle: 'Bild(er) lokal erzeugt',
    pdfToImageTotalSize: 'Gesamtgröße',
    pdfToImageSourceSize: 'Quell-PDF',

    destinationFolder: 'Zielordner',
    destinationAndNaming: 'Ordner & Namen',
    namingPatternTitle: 'Umbenennungsregel (Muster)',
    namingPatternDesc: 'Nutzen Sie Platzhalter zum automatischen Umbenennen Ihrer Dateien.',
    namingPatternPlaceholder: 'z. B.: {nom}_{largeur}x{hauteur}_q{qualite}',
    namingPatternPreview: 'Namensvorschau:',
    namingPresetDefault: 'Standard ({nom})',
    tagOriginalName: 'Dateiname',
    tagWidth: 'Breite',
    tagHeight: 'Höhe',
    tagQuality: 'Qualität',
    tagIndex: 'Nummer (01)',
    tagDate: 'Datum',
    tagFormat: 'Format',
    tagPdfProfile: 'PDF-Profil',
    subfolderNameLabel: 'Unterordnername',
    subfolderNamePlaceholder: 'z. B.: FileMint oder Optimiert',
    exportLocationSection: 'Exportziel',
    defaultExportMode: 'Standard-Exportmodus',
    defaultSubfolderName: 'Relativer Unterordner',
    defaultCustomFolder: 'Fester Benutzerordner',
    renamedNotice: 'Automatisch umbenannt, um Original zu erhalten',
    sourceFile: 'Quelle',
    namingPatternPdfPlaceholder: 'z. B.: {nom}_{profil}',
    modeSubfolder: 'Unterordner (Empfohlen)',
    modeSubfolderDesc: 'Erstellt einen FileMint-Ordner neben den Originalen ohne Überschreiben.',
    modeSame: 'Gleicher Ordner',
    modeSameDesc: 'Dateien werden am selben Ort gespeichert (mit Suffix falls nötig).',
    modeCustom: 'Eigener Ordner...',
    chooseCustom: 'Durchsuchen...',
    suffixLabel: 'Optionales Suffix (z. B. _opt):',
    overwriteModalTitle: 'Achtung: Originale überschreiben',
    overwriteModalWarning: 'Sie haben das direkte Überschreiben aktiviert. Dieser Vorgang ersetzt Ihre Quelldateien unwiderruflich.',
    overwriteCheckbox: 'Mir ist bewusst, dass Originaldateien dauerhaft überschrieben werden',
    launchBatch: 'Verarbeitung starten',

    processingTitle: 'Verarbeitung läuft...',
    cancelBatch: 'Stopp',
    cancelling: 'Abbruch...',
    batchCompleted: 'Erfolgreich abgeschlossen!',
    batchCancelled: 'Verarbeitung abgebrochen',
    totalFiles: 'Verarbeitete Dateien',
    spaceSaved: 'Gesparter Platz',
    successRate: 'Erfolgsquote',
    openDestination: 'Ordner öffnen',
    newBatch: 'Neuer Auftrag',

    settingsTitle: 'FileMint-Einstellungen',
    lifetimeStatsTitle: 'Bilanz & Statistiken',
    lifetimeSpaceSaved: 'Gesparter Speicherplatz',
    lifetimeFilesOptimized: 'Optimierte Dateien',
    lifetimeLocalNotice: '100% lokal auf diesem Computer berechnet und gespeichert.',
    lifetimeMilestone: 'Gesamteinsparung seit Installation',
    lifetimePill: 'insgesamt gespart',
    lifetimePillSavedSingle: 'insgesamt gespart',
    lifetimePillFiles: 'optimierte Dateien',
    lifetimePillFilesSingle: 'optimierte Datei',
    resetStats: 'Zähler zurücksetzen',
    resetStatsConfirm: 'Möchten Sie die Zähler für gesparten Platz und Dateien wirklich zurücksetzen?',
    generalSection: 'Allgemeine Einstellungen',
    appearance: 'Darstellung & Design',
    themeDarkLabel: 'Dunkel',
    themeLightLabel: 'Hell',
    autoSwitchToFileLabel: 'Automatisch zur hinzugefügten Datei wechseln',
    autoSwitchToFileDesc: 'Zeigt sofort die Vorschau der zuletzt importierten Datei an.',
    languageSection: 'Anwendungssprache',
    defaultTabSection: 'Start-Tab für Bilder',
    defaultPresetSection: 'Standard-Bildprofil',
    systemIntegration: 'Windows-Kontextmenü',
    contextMenuLabel: 'Kontextmenü (Rechtsklick im Explorer)',
    contextMenuDesc: 'Starten Sie FileMint per Rechtsklick auf Bilder und PDFs.',
    contextMenuLevelTitle: 'Stil des Kontextmenüs:',
    contextMenuDisabled: 'Deaktiviert',
    contextMenuDisabledDesc: 'FileMint nicht im Explorer-Kontextmenü anzeigen.',
    contextMenuModern: 'Modern (Windows 11)',
    contextMenuModernDesc: 'Direkt im ersten Rechtsklick-Menü sichtbar.',
    contextMenuClassic: 'Klassisch (Windows 10 / 11)',
    contextMenuClassicDesc: 'Unter „Weitere Optionen anzeigen“ oder in Windows 10.',
    contextMenuRefreshNotice: 'Die Änderung gilt sofort im Windows-Explorer.',
    contextMenuApplying: 'Windows-Kontextmenü wird konfiguriert...',
    contextMenuBadgeRecommended: 'Empfohlen',
    contextMenuWelcomeTitle: 'Windows-Kontextmenü (Rechtsklick):',
    contextMenuWelcomeSubtitle: 'Direkter Zugriff auf FileMint im Explorer.',
    contextMenuReadyTitle: 'Kontextmenü bereit!',
    contextMenuReadyDesc: 'FileMint ist jetzt per Rechtsklick auf Bilder und PDFs erreichbar.',
    osBadgeWindows: 'Windows',
    osBadgeMac: 'macOS',
    osBadgeLinux: 'Linux',
    macOSIntegrationTitle: 'macOS-Integration',
    macOSIntegrationDesc: 'FileMint integriert sich nahtlos in macOS.',
    macOSDockFeature: 'Dateien direkt auf das Dock-Symbol oder ins Fenster ziehen.',
    macOSWatchFolderFeature: 'Überwachte Ordner (FSEvents) für automatische Optimierung.',
    macOSGatekeeperTip: 'Tipp: Falls macOS „FileMint ist beschädigt“ meldet, führen Sie diesen Befehl aus.',
    macOSCopyCommand: 'Befehl kopieren',
    macOSCopied: 'Befehl kopiert!',
    linuxIntegrationTitle: 'Linux-Integration',
    linuxIntegrationDesc: 'FileMint läuft unter X11 und Wayland.',
    linuxDesktopFeature: 'Dateien direkt per Drag & Drop in die App ziehen.',
    linuxWatchFolderFeature: 'Überwachte Ordner (inotify) im Hintergrund.',
    linuxCliFeature: 'Kommandozeilen-Unterstützung für Skripte und Workflows.',
    watchFolderSection: 'Überwachte Ordner',
    watchFolderDesc: 'Optimiert automatisch Dateien, die in überwachten Ordnern abgelegt werden.',
    watchFoldersSection: 'Überwachte Ordner',
    watchFoldersDesc: 'Optimiert Dateien in jedem Ordner automatisch mit eigenem Profil und Ziel.',
    addWatchFolder: 'Ordner hinzufügen',
    watchFolderEmpty: 'Keine überwachten Ordner',
    watchFolderEmptyDesc: 'Fügen Sie Ordner hinzu, um Bilder und PDFs automatisch beim Ablegen zu optimieren.',
    watchFolderName: 'Regelname (optional)',
    watchFolderNamePlaceholder: 'z. B.: Screenshots, Fotos, Scans...',
    deleteWatchFolder: 'Überwachten Ordner entfernen',
    watchFoldersActivePlural: 'aktive Ordner',
    watchFoldersActiveSingular: 'aktiver Ordner',
    duplicateWatchFolderAlert: 'Dieser Ordner wird bereits überwacht.',
    watchFolderResetDest: 'Auf Standard-Unterordner zurücksetzen',
    watchFolderEnable: 'Automatische Überwachung aktivieren',
    watchFolderEnableDesc: 'Verarbeitet Dateien sofort nach dem Speichern oder Ablegen.',
    watchFolderPath: 'Überwachter Ordner:',
    watchFolderBrowse: 'Durchsuchen...',
    watchFolderSelectPlaceholder: 'Ordner zum Überwachen wählen...',
    watchFolderDestPath: 'Ausgabeordner:',
    watchFolderDefaultSubfolder: 'Standard: Unterordner FileMint_Optimized',
    watchFolderDeleteSource: 'Drop-Box: Quelldatei nach Erfolg löschen',
    watchFolderDeleteSourceDesc: 'Ideal für einen temporären Ablageordner.',
    watchFolderStatusActive: 'Überwachung aktiv',
    watchFolderStatusIdle: 'Konfiguration ausstehend',
    watchFolderProcessedToast: 'Automatisch optimiert:',
    watchFolderProfileLabel: 'Optimierungsprofil:',
    watchFolderProfileDefault: 'Standardprofil der App',
    updatesSection: 'Software-Updates',
    updateCheckLabel: 'Beim Start automatisch prüfen',
    updateCheckDesc: 'Fragt GitHub Releases diskret ab (ohne Telemetrie oder Nutzerdaten).',
    checkForUpdatesNow: 'Jetzt prüfen',
    checking: 'Prüfe...',
    upToDate: 'FileMint ist aktuell',
    updateAvailable: 'Neue Version verfügbar!',
    updateAction: 'Auf v{version} aktualisieren',
    updateRestartToApply: 'Neu starten zum Aktualisieren',
    updateRestartShort: 'Neu starten',
    updateRetry: 'Fehler • Erneut versuchen',
    openDownloadPage: 'Herunterladen',
    updateDownloadAndInstall: 'Aktualisieren & neu starten',
    updateDownloading: 'Update wird geladen...',
    updateInstalling: 'Aktualisiere & starte neu...',
    updateError: 'Update-Download fehlgeschlagen',
    updateReleaseNotes: 'Versionshinweise',
    privacySection: 'Datenschutz & lokale Verarbeitung',
    privacyP1: 'FileMint wurde von Grund auf für maximale Privatsphäre entwickelt:',
    privacyItem1: 'Keine Telemetrie, keine Tracker, keine Cookies, kein Konto erforderlich.',
    privacyItem2: '100% offline: Ihre Bilder und Dokumente bleiben auf Ihrem Gerät.',
    privacyItem3: 'Nur eine öffentliche Abfrage an GitHub Releases, sofern Updates aktiviert sind.',
    madeWithLove: 'FileMint • Rust & Tauri Engine • Windows, macOS & Linux',
    namingVariablesLabel: 'Variablen:',
    recommended: 'Empfohlen',
    mirrorSummary: 'Spiegel',
    bwSummary: 'S/W',
    sepiaSummary: 'Sepia',
    invertSummary: 'Negativ',
    binarizeSummary: 'Reines S/W',
    noGpsSummary: 'Ohne GPS',
    noExifSummary: 'Ohne EXIF',
    initializing: 'Initialisierung...',
    progressLabel: 'Fortschritt',
    alreadySavedCount: 'Bereits {amount} gespart!',
    optimizedLocally: 'lokal optimiert',
    failedCount: 'fehlgeschlagen',
    processedFilesDetails: 'Details der verarbeiteten Dateien',
    liveOptimizedPreview: 'Live-Vorschau',
    previewDimensions: 'Vorschaumaße',
    pixelLimitHint: '1 bis 16.384 px',
    unsupportedFilesAlert: 'Keine unterstützten Dateien gefunden (JPG, PNG, WebP, AVIF, HEIC, GIF, BMP, TIFF und PDF).',
    duplicateFilesAlert: 'Alle gewählten Dateien sind bereits in der Liste.',
    fileLoadError: 'Metadaten der gewählten Dateien konnten nicht gelesen werden.',
    pdfSplitModeTitle: 'Teilungsmodus',
    pdfMergeOrderTitle: 'Reihenfolge',
    watchFolderDefaultName: 'Ordner',
    watchFolderDisableTooltip: 'Überwachten Ordner deaktivieren',
    watchFolderEnableTooltip: 'Überwachten Ordner aktivieren',
    watchFolderSameAsInputError: 'Zielordner darf nicht identisch mit dem überwachten Ordner sein.',
    errorBoundaryTitle: 'Ein unerwarteter Fehler ist aufgetreten',
    errorBoundaryDesc: 'In der Oberfläche ist ein Problem aufgetreten. Ihre Originaldateien wurden nicht verändert.',
    errorBoundaryDetails: 'Technische Details',
    errorBoundaryCopy: 'Details kopieren',
    errorBoundaryCopied: 'Kopiert!',
    errorBoundaryReload: 'Anwendung neu laden',
  },
};

export const getSystemLanguage = (): Language => {
  if (typeof navigator !== 'undefined' && navigator.language) {
    const lang = navigator.language.toLowerCase();
    if (lang.startsWith('fr')) return 'fr';
    if (lang.startsWith('es')) return 'es';
    if (lang.startsWith('de')) return 'de';
  }
  return 'en';
};

