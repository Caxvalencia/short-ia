export interface FontOption {
  value: string;
  label: string;
}

export interface SizeOption {
  value: string;
  label: string;
}

export interface PositionOption {
  value: string;
  label: string;
}

export const SUBTITLE_FONTS: FontOption[] = [
  { value: 'Arial Black', label: 'Arial Black' },
  { value: 'Impact', label: 'Impact' },
  { value: 'Courier New', label: 'Courier New' },
  { value: 'Trebuchet MS', label: 'Trebuchet MS' },
  { value: 'Georgia', label: 'Georgia' },
  { value: 'Verdana', label: 'Verdana' },
  { value: 'Helvetica', label: 'Helvetica' },
  { value: 'Comic Sans MS', label: 'Comic Sans MS' },
];

export const SUBTITLE_SIZES: SizeOption[] = [
  { value: '60', label: 'Muy Pequeño (60)' },
  { value: '80', label: 'Pequeño (80)' },
  { value: '100', label: 'Normal (100)' },
  { value: '120', label: 'Mediano (120)' },
  { value: '150', label: 'Grande (150)' },
  { value: '180', label: 'Extra Grande (180)' },
  { value: '200', label: 'Muy Grande (200)' },
  { value: '240', label: 'Gigante (240)' },
  { value: '280', label: 'Súper Gigante (280)' },
];

export const SUBTITLE_POSITIONS: PositionOption[] = [
  { value: 'bottom', label: 'Abajo' },
  { value: 'center', label: 'Centro' },
  { value: 'top', label: 'Arriba' },
];
