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

export const SUBTITLE_FONTS: FontOption[] = [
  { value: 'Montserrat', label: 'Montserrat (Viral)' },
  { value: 'Anton', label: 'Anton (Impactante)' },
  { value: 'Bebas Neue', label: 'Bebas Neue (Condensada)' },
  { value: 'Poppins', label: 'Poppins (Moderna)' },
  { value: 'Roboto', label: 'Roboto (Limpia)' },
  { value: 'Oswald', label: 'Oswald (Titular)' },
  { value: 'Archivo Black', label: 'Archivo Black (Pesada)' },
  { value: 'Permanent Marker', label: 'Permanent Marker (Marcador)' },
  { value: 'Pacifico', label: 'Pacifico (Cursiva)' },
  { value: 'Righteous', label: 'Righteous (Futurista)' },
  { value: 'Inter', label: 'Inter' },
  { value: 'Arial Black', label: 'Arial Black' },
  { value: 'Impact', label: 'Impact' },
  { value: 'Courier New', label: 'Courier New' },
  { value: 'Trebuchet MS', label: 'Trebuchet MS' },
  { value: 'Georgia', label: 'Georgia' },
  { value: 'Verdana', label: 'Verdana' },
  { value: 'Helvetica', label: 'Helvetica' },
  { value: 'Comic Sans MS', label: 'Comic Sans MS' },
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
