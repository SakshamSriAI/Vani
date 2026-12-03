import type {
  AudiencePersona,
  AudienceQuestion,
  DeliveryFluencySummary,
  EvaluationMetric,
  EvaluationStatus,
  ExperienceLevel,
  InteractionMode,
  PracticeSession,
  PreferredTheme,
  Presentation,
  PresentationFileType,
  PresentationSlide,
  PresentationStatus,
  PresenterAnswer,
  Profile,
  QuestionTriggerType,
  SessionEvaluation,
  SessionMode,
  SessionStatus,
  Transcript,
  TranscriptSegment,
} from './domain';

export type ApiErrorCode =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'INVALID_STATE_TRANSITION'
  | 'CONFLICT'
  | 'FILE_TOO_LARGE'
  | 'UNSUPPORTED_MEDIA_TYPE'
  | 'VALIDATION_ERROR'
  | 'RATE_LIMITED'
  | 'UPSTREAM_AI_ERROR'
  | 'INTERNAL_ERROR';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages?: number;
}

export interface ApiSuccessResponse<T> {
  data: T;
  meta?: PaginationMeta;
}

export interface ApiErrorResponse {
  error: {
    code: ApiErrorCode;
    message: string;
    details?: unknown;
  };
}

// Auth
export interface RegisterRequest {
  email: string;
  password: string;
  displayName?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthUserSummary {
  id: string;
  email: string | null;
  emailConfirmedAt: string | null;
}

export interface AuthSessionResponse {
  user: AuthUserSummary;
  requiresEmailConfirmation: boolean;
}

export interface LogoutResponse {
  loggedOut: boolean;
}

export interface CurrentUserResponse {
  user: AuthUserSummary;
  profile: Profile;
}

// Profile
export interface UpdateProfileRequest {
  displayName?: string;
  speakingGoals?: string[];
  experienceLevel?: ExperienceLevel;
  preferredTheme?: PreferredTheme;
  onboardingCompleted?: boolean;
}

// Presentations
export interface CreatePresentationUploadUrlRequest {
  fileName: string;
  fileType: PresentationFileType;
  fileSizeBytes: number;
  title?: string;
}

export interface CreatePresentationUploadUrlResponse {
  presentationId: string;
  uploadUrl: string;
  storagePath: string;
  expiresAt: string;
}

export interface PresentationStatusResponse {
  id: string;
  status: PresentationStatus;
  slideCount: number | null;
  errorMessage: string | null;
}

export interface PresentationDetailResponse {
  presentation: Presentation;
  slides: PresentationSlide[];
}

// Sessions
export interface CreateSessionRequest {
  title: string;
  sessionMode: SessionMode;
  interactionMode?: InteractionMode;
  persona?: AudiencePersona;
  presentationId?: string;
  impromptuTopic?: string;
}

export interface UpdateSessionRequest {
  status?: SessionStatus;
  currentSlideNumber?: number;
  durationSeconds?: number;
}

export interface CompleteSessionRequest {
  finalDurationSeconds?: number;
}

export interface CompleteSessionResponse {
  session: PracticeSession;
  evaluationStatus: EvaluationStatus;
}

// STT & Transcript
export interface CreateSttTokenRequest {
  sessionId: string;
}

export interface CreateSttTokenResponse {
  token: string;
  expiresAt: string;
  wsUrl: string;
}

export interface TranscriptSegmentInput {
  clientEventId: string;
  sequenceNumber: number;
  text: string;
  startMs: number;
  endMs: number;
  slideNumber?: number;
}

export interface AppendTranscriptRequest {
  segments: TranscriptSegmentInput[];
}

export interface AppendTranscriptResponse {
  insertedCount: number;
  wordCount: number;
}

export interface TranscriptResponse {
  transcript: Transcript | null;
  segments: TranscriptSegment[];
}

// Audience Q&A & Impromptu
export interface GenerateQuestionRequest {
  triggerType: QuestionTriggerType;
  currentSlideNumber?: number;
  recentTranscriptWindow?: string;
}

export interface SubmitAnswerRequest {
  questionId: string;
  answerText: string;
  durationSeconds?: number;
}

export interface SubmitAnswerResponse {
  answer: PresenterAnswer;
  followUpQuestion: AudienceQuestion | null;
}

export interface GenerateImpromptuTopicRequest {
  category?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
}

export interface GenerateImpromptuTopicResponse {
  topic: string;
  framingHint: string;
  prepSeconds: number;
}

// Evaluation & Analytics
export interface SessionEvaluationResponse {
  status: EvaluationStatus;
  evaluation: SessionEvaluation | null;
  metrics: EvaluationMetric[];
  errorMessage: string | null;
}

export interface AnalyticsTrendPoint {
  date: string;
  sessionId: string;
  deliveryFluencyScore: number | null;
  contentScore: number | null;
  overallScore: number | null;
  speakingWpm: number | null;
  fillerRatePerMin: number | null;
}

export interface AnalyticsSummaryResponse {
  totalSessions: number;
  averageDeliveryFluency: number | null;
  averageContentScore: number | null;
  averageWpm: number | null;
  trends: AnalyticsTrendPoint[];
  recentFocusAreas: string[];
}

export type {
  DeliveryFluencySummary,
  Profile,
  Presentation,
  PracticeSession,
  AudienceQuestion,
};
