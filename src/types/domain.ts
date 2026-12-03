export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';
export type PreferredTheme = 'vintage_paper' | 'midnight_editorial';

export type PresentationFileType = 'pdf' | 'pptx';
export type PresentationStatus =
  | 'pending_upload'
  | 'processing'
  | 'ready'
  | 'failed'
  | 'expired';

export type SessionMode = 'practice' | 'impromptu' | 'presentation';
export type InteractionMode = 'live_interaction' | 'post_qa' | 'full_simulation';
export type AudiencePersona =
  | 'strict_judge'
  | 'curious_audience'
  | 'investor_panel'
  | 'academic_examiner';

export type SessionStatus =
  | 'created'
  | 'preparing'
  | 'ready'
  | 'active'
  | 'paused'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'cancelled';

export type QuestionTriggerType = 'live_pause' | 'post_presentation' | 'follow_up';
export type QuestionStatus = 'pending' | 'answered' | 'skipped';

export type EvaluationStatus = 'processing' | 'completed' | 'failed';
export type MetricCategory = 'delivery_fluency' | 'content' | 'qa';
export type MeasurementKind = 'observed' | 'derived' | 'ai_assessed';

export type ProcessingJobType = 'presentation_extract' | 'session_evaluate';
export type ProcessingJobStatus = 'queued' | 'running' | 'completed' | 'failed';

export const PRESENTATION_MAX_BYTES = 26_214_400; // 25 MB
export const PRESENTATION_MAX_SLIDES = 40;
export const DELIVERY_FLUENCY_VERSION = 'v1.0';
export const EVALUATION_VERSION = 'v1.0';

export interface Profile {
  id: string;
  displayName: string;
  speakingGoals: string[];
  experienceLevel: ExperienceLevel;
  preferredTheme: PreferredTheme;
  onboardingCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Presentation {
  id: string;
  userId: string;
  title: string;
  fileName: string;
  fileType: PresentationFileType;
  fileSizeBytes: number;
  storagePath: string;
  status: PresentationStatus;
  uploadExpiresAt: string;
  slideCount: number | null;
  deckSummary: string | null;
  keyClaims: string[];
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PresentationSlide {
  id: string;
  presentationId: string;
  userId: string;
  slideNumber: number;
  title: string | null;
  rawText: string;
  speakerNotes: string | null;
  aiSummary: string | null;
  keyPoints: string[];
  createdAt: string;
}

export interface PracticeSession {
  id: string;
  userId: string;
  presentationId: string | null;
  title: string;
  sessionMode: SessionMode;
  interactionMode: InteractionMode;
  persona: AudiencePersona;
  status: SessionStatus;
  currentSlideNumber: number | null;
  impromptuTopic: string | null;
  durationSeconds: number;
  startedAt: string | null;
  endedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Transcript {
  id: string;
  sessionId: string;
  userId: string;
  fullText: string;
  wordCount: number;
  language: string;
  createdAt: string;
  updatedAt: string;
}

export interface TranscriptSegment {
  id: string;
  transcriptId: string;
  sessionId: string;
  userId: string;
  clientEventId: string;
  sequenceNumber: number;
  slideNumber: number | null;
  text: string;
  startMs: number;
  endMs: number;
  fillerWords: string[];
  createdAt: string;
}

export interface AudienceQuestion {
  id: string;
  sessionId: string;
  userId: string;
  parentQuestionId: string | null;
  persona: AudiencePersona;
  triggerType: QuestionTriggerType;
  slideNumber: number | null;
  questionText: string;
  rationale: string | null;
  status: QuestionStatus;
  createdAt: string;
}

export interface PresenterAnswer {
  id: string;
  questionId: string;
  sessionId: string;
  userId: string;
  answerText: string;
  durationSeconds: number | null;
  relevanceScore: number | null;
  clarityScore: number | null;
  aiFeedback: string | null;
  needsFollowup: boolean;
  createdAt: string;
}

export interface DeliveryFluencySummary {
  speakingWpm: number;
  fillerCount: number;
  fillerRatePerMin: number;
  intentionalPauseCount: number;
  longPauseCount: number;
  longPauseRatio: number;
  speechDurationSeconds: number;
  speakingConsistencyScore: number;
  insufficientSpeechData: boolean;
  deliveryFluencyScore: number | null;
  version: string;
}

export interface ContentEvaluationSummary {
  logicalStructureScore: number;
  topicRelevanceScore: number;
  explanationDepthScore: number;
  argumentQualityScore: number;
  answerQualityScore: number | null;
  verifiableAccuracyNotes: string[];
  feedback: string;
}

export interface SessionEvaluation {
  id: string;
  sessionId: string;
  userId: string;
  status: EvaluationStatus;
  overallScore: number | null;
  deliveryFluencyScore: number | null;
  contentScore: number | null;
  qaScore: number | null;
  deliverySummary: DeliveryFluencySummary | Record<string, never>;
  contentSummary: ContentEvaluationSummary | Record<string, never>;
  strengths: string[];
  improvements: string[];
  insufficientSpeechData: boolean;
  limitationsNote: string;
  evaluationVersion: string;
  deliveryFluencyVersion: string;
  modelVersion: string | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EvaluationMetric {
  id: string;
  evaluationId: string;
  sessionId: string;
  userId: string;
  category: MetricCategory;
  metricKey: string;
  metricValue: number;
  unit: string | null;
  measurementKind: MeasurementKind;
  createdAt: string;
}
