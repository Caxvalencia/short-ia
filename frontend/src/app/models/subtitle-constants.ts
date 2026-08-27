import { SubtitlePosition } from '@short-ia/shared';

export interface FontOption {
  value: string;
  label: string;
}

interface Option<T = string> {
  key: T;
  label: string;
}

export { SubtitlePosition };

export const SUBTITLE_FONTS: Option[] = [
  { key: 'Montserrat', label: 'createJob.fontMontserrat' },
  { key: 'Anton', label: 'createJob.fontAnton' },
  { key: 'Bebas Neue', label: 'createJob.fontBebasNeue' },
  { key: 'Poppins', label: 'createJob.fontPoppins' },
  { key: 'Roboto', label: 'createJob.fontRoboto' },
  { key: 'Oswald', label: 'createJob.fontOswald' },
  { key: 'Archivo Black', label: 'createJob.fontArchivoBlack' },
  { key: 'Permanent Marker', label: 'createJob.fontPermanentMarker' },
  { key: 'Pacifico', label: 'createJob.fontPacifico' },
  { key: 'Righteous', label: 'createJob.fontRighteous' },
  { key: 'Inter', label: 'createJob.fontInter' },
  { key: 'Arial Black', label: 'createJob.fontArialBlack' },
  { key: 'Impact', label: 'createJob.fontImpact' },
  { key: 'Courier New', label: 'createJob.fontCourierNew' },
  { key: 'Trebuchet MS', label: 'createJob.fontTrebuchetMS' },
  { key: 'Georgia', label: 'createJob.fontGeorgia' },
  { key: 'Verdana', label: 'createJob.fontVerdana' },
  { key: 'Helvetica', label: 'createJob.fontHelvetica' },
  { key: 'Comic Sans MS', label: 'createJob.fontComicSansMS' },
];

export const SUBTITLE_SIZES: Option[] = [
  { key: '60', label: 'createJob.subSizeVerySmall' },
  { key: '80', label: 'createJob.subSizeSmall' },
  { key: '100', label: 'createJob.subSizeNormal' },
  { key: '120', label: 'createJob.subSizeMedium' },
  { key: '150', label: 'createJob.subSizeLarge' },
  { key: '180', label: 'createJob.subSizeExtraLarge' },
  { key: '200', label: 'createJob.subSizeVeryLarge' },
  { key: '240', label: 'createJob.subSizeGiant' },
  { key: '280', label: 'createJob.subSizeSuperGiant' },
];

export const SUBTITLE_POSITIONS: Option<SubtitlePosition>[] = [
  { key: SubtitlePosition.TOP, label: 'createJob.subPosTop' },
  { key: SubtitlePosition.CENTER, label: 'createJob.subPosCenter' },
  { key: SubtitlePosition.BOTTOM, label: 'createJob.subPosBottom' },
];
