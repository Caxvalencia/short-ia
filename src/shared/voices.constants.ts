/**
 * Constantes y Enums de Voces Oficiales (OpenAI, ElevenLabs, Gemini)
 */

export enum GeminiTtsVoice {
  SADALTAGER = 'Sadaltager',
  ZEPHYR = 'Zephyr',
  PUCK = 'Puck',
  CHARON = 'Charon',
  KORE = 'Kore',
  FENRIR = 'Fenrir',
  AOEDE = 'Aoede',
  LEDA = 'Leda',
  ORUS = 'Orus',
  PULCHERRIMA = 'Pulcherrima',
  SCHEDAR = 'Schedar',
  GACRUX = 'Gacrux',
  ACHERNAR = 'Achernar',
  ACHIRD = 'Achird',
  ALGENIB = 'Algenib',
  ALGIEBA = 'Algieba',
  ALNILAM = 'Alnilam',
  AUTONOE = 'Autonoe',
  CALLIRRHOE = 'Callirrhoe',
  DESPINA = 'Despina',
  ENCELADUS = 'Enceladus',
  ERINOME = 'Erinome',
  IAPETUS = 'Iapetus',
  LAOMEDEIA = 'Laomedeia',
  RASALGETHI = 'Rasalgethi',
  SADACHBIA = 'Sadachbia',
  SULAFAT = 'Sulafat',
  UMBRIEL = 'Umbriel',
  VINDEMIATRIX = 'Vindemiatrix',
  ZUBENELGENUBI = 'Zubenelgenubi',
}

export enum OpenAITtsVoice {
  ALLOY = 'alloy',
  ECHO = 'echo',
  FABLE = 'fable',
  ONYX = 'onyx',
  NOVA = 'nova',
  SHIMMER = 'shimmer',
  ASH = 'ash',
  BALLAD = 'ballad',
  CORAL = 'coral',
  SAGE = 'sage',
  VERSE = 'verse',
  MARIN = 'marin',
  CEDAR = 'cedar',
}

export enum ElevenLabsVoice {
  RACHEL = '21m00Tcm4TlvDq8ikWAM',
  DOMI = 'AZnzlk1XvdvUeBnXmlld',
  BELLA = 'EXAVITQu4vr4xnSDxMaL',
  ANTONI = 'ErXwobaYiN019PkySvjV',
  ELLI = 'MF3mGyEYCl7XYWbV9V6O',
  JOSH = 'TxGEqnScnAW6rJJIhmI5',
  ARNOLD = 'VR6AewLTigWG4xVJgXi7',
  ADAM = 'pNInz6obpgDQGcFmaJgB',
  SAM = 'yoZ06a61x3lmErQVoT5t',
  BRIAN = 'nPczCjzI2devNBz1zQrb',
  DANIEL = 'onwK4e9ZLuTAKqWW03F9',
  LIAM = 'TX3LPaxmHKxFdv7VOQHJ',
  CHARLOTTE = 'XB0fDUnXU5powFXDhCwa',
  ALICE = 'Xb7hH8MSUJpSbSDYk0k2',
  MATILDA = 'XrExE9yKIg1WjnnlVkGX',
  GEORGE = 'JBFqnCBsd6RMkjVDRZzb',
  CALLUM = 'N2lVS1w4EtoT3dr4eOWO',
  CHARLIE = 'IKne3meq5aSn9XLyUdCD',
  CHRIS = 'iP95p4xoKVk53GoZ742B',
  ERIC = 'cjVigY5qzO86Huf0OWal',
  JESSICA = 'cgSgspJ2msm6clMCkdW9',
  LAURA = 'FGY2WhTYpPnrIDTdsKH5',
  LILY = 'pFZP5JQG7iQjIQuC4Bku',
  RIVER = 'SAz9YHcvj6GT2YYXdXww',
  WILL = 'bIHbv24MWmeRgasZH58o',
}

// Voces Predeterminadas por Proveedor
export const DEFAULT_OPENAI_TTS_VOICE = OpenAITtsVoice.ALLOY;
export const DEFAULT_ELEVENLABS_VOICE_ID = ElevenLabsVoice.RACHEL;
export const DEFAULT_GEMINI_TTS_VOICE = GeminiTtsVoice.SADALTAGER;
