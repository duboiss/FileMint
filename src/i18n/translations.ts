export type Language = 'fr' | 'en';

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
  },
};

export const getSystemLanguage = (): Language => {
  if (typeof navigator !== 'undefined' && navigator.language) {
    const lang = navigator.language.toLowerCase();
    if (lang.startsWith('fr')) {
      return 'fr';
    }
  }
  return 'en';
};

