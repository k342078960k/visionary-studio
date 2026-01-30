
export interface AnalysisResult {
  subject: string;
  style: string;
  scene: string;
  colorTone: string;
  composition: string;
  lens: string;
  details: string;
  fullPrompt: string;
}

export interface ProcessingState {
  step: 'idle' | 'analyzing' | 'generating_image' | 'writing_copy' | 'completed' | 'error';
  error?: string;
}

export interface GenerationResult {
  originalImage: string | null;
  generatedImage: string | null;
  analysis: AnalysisResult | null;
  copy: string | null;
  comment: string | null;
  healingCopy: string | null;
}
