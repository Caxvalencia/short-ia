export interface OnboardingStep {
  id: number;
  titleKey: string;
  iconName: string;
}

export const ONBOARDING_STEPS: OnboardingStep[] = [
  { id: 1, titleKey: 'onboarding.stepWelcome', iconName: 'Sparkles' },
  { id: 2, titleKey: 'onboarding.stepLlm', iconName: 'Cpu' },
  { id: 3, titleKey: 'onboarding.stepTts', iconName: 'Mic' },
  { id: 4, titleKey: 'onboarding.stepVisuals', iconName: 'Camera' },
  { id: 5, titleKey: 'onboarding.stepLicense', iconName: 'Key' },
  { id: 6, titleKey: 'onboarding.stepFinish', iconName: 'CheckCircle' },
];
