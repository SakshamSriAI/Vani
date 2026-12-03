import { ApiError } from '@/server/security/errors';
import { PRESENTATION_MAX_BYTES, type PresentationFileType } from '@/types/domain';

const MAX_BASE_NAME_LENGTH = 100;
const PDF_SIGNATURE = [0x25, 0x50, 0x44, 0x46, 0x2d] as const; // %PDF-
const ZIP_SIGNATURE = [0x50, 0x4b, 0x03, 0x04] as const; // PK\x03\x04

export interface SanitizedFilenameResult {
  sanitizedName: string;
  extension: PresentationFileType;
}

export interface ValidatedPresentationMetadata {
  sanitizedName: string;
  fileType: PresentationFileType;
  fileSizeBytes: number;
}

/**
 * Sanitizes a user-provided presentation filename for safe Storage path construction.
 * Strips directory paths, traversal segments, control characters, and unsafe symbols.
 * Accepts only `.pdf` and `.pptx` extensions (rejecting `.ppt` and all others).
 */
export function sanitizePresentationFilename(rawFileName: string): SanitizedFilenameResult {
  if (typeof rawFileName !== 'string') {
    throw new ApiError(422, 'VALIDATION_ERROR', 'Invalid presentation filename.');
  }

  // Remove ASCII control characters (0x00-0x1F, 0x7F)
  const withoutControls = rawFileName.replace(/[\x00-\x1f\x7f]/g, '').trim();
  if (!withoutControls) {
    throw new ApiError(422, 'VALIDATION_ERROR', 'Presentation filename cannot be empty.');
  }

  // Extract the final path segment to defeat directory prefixes and path traversal
  const segments = withoutControls.split(/[/\\]+/).filter(Boolean);
  const lastSegment = segments[segments.length - 1] ?? '';

  if (!lastSegment || lastSegment === '.' || lastSegment === '..') {
    throw new ApiError(422, 'VALIDATION_ERROR', 'Invalid presentation filename.');
  }

  const lastDot = lastSegment.lastIndexOf('.');
  if (lastDot === -1) {
    throw new ApiError(
      415,
      'UNSUPPORTED_MEDIA_TYPE',
      'Presentation filename must end with .pdf or .pptx.'
    );
  }

  const rawExt = lastSegment.slice(lastDot + 1).toLowerCase();
  if (rawExt !== 'pdf' && rawExt !== 'pptx') {
    throw new ApiError(
      415,
      'UNSUPPORTED_MEDIA_TYPE',
      'Only PDF and PPTX presentations are supported.'
    );
  }

  const rawBase = lastSegment.slice(0, lastDot);
  const safeBase = rawBase
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[._-]+|[._-]+$/g, '')
    .slice(0, MAX_BASE_NAME_LENGTH);

  const finalBase = safeBase || 'presentation';
  return {
    sanitizedName: `${finalBase}.${rawExt}`,
    extension: rawExt,
  };
}

/**
 * Validates presentation upload metadata before issuing a signed Storage upload URL.
 * Does not trust browser-provided MIME types as proof of file contents.
 */
export function validatePresentationMetadata(input: {
  fileName: string;
  fileType: string;
  fileSizeBytes: number;
}): ValidatedPresentationMetadata {
  if (input.fileType !== 'pdf' && input.fileType !== 'pptx') {
    throw new ApiError(
      415,
      'UNSUPPORTED_MEDIA_TYPE',
      'Only PDF and PPTX presentations are supported.'
    );
  }

  const { sanitizedName, extension } = sanitizePresentationFilename(input.fileName);
  if (extension !== input.fileType) {
    throw new ApiError(
      422,
      'VALIDATION_ERROR',
      'Filename extension does not match declared file type.'
    );
  }

  if (!Number.isInteger(input.fileSizeBytes) || input.fileSizeBytes <= 0) {
    throw new ApiError(422, 'VALIDATION_ERROR', 'Presentation file cannot be empty.');
  }

  if (input.fileSizeBytes > PRESENTATION_MAX_BYTES) {
    throw new ApiError(
      413,
      'FILE_TOO_LARGE',
      'Presentation file exceeds the 25 MB maximum size.'
    );
  }

  return {
    sanitizedName,
    fileType: input.fileType,
    fileSizeBytes: input.fileSizeBytes,
  };
}

function startsWithBytes(data: Uint8Array, signature: readonly number[]): boolean {
  if (data.byteLength < signature.length) return false;
  for (let i = 0; i < signature.length; i += 1) {
    if (data[i] !== signature[i]) return false;
  }
  return true;
}

/**
 * Validates the leading magic-byte signature of an uploaded presentation buffer.
 *
 * Limitation: For PPTX, verifying the ZIP local-file header (`PK\x03\x04`) confirms only
 * that the file starts with a ZIP signature—not that it is a valid PowerPoint package.
 * Full PPTX archive, XML structure, and 40-slide count validation occur in extraction.
 */
export function validatePresentationSignature(
  bytes: Buffer | Uint8Array,
  expectedType: PresentationFileType
): void {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);

  if (view.byteLength === 0) {
    throw new ApiError(422, 'VALIDATION_ERROR', 'Presentation file is empty.');
  }

  if (expectedType === 'pdf') {
    if (!startsWithBytes(view, PDF_SIGNATURE)) {
      throw new ApiError(
        422,
        'VALIDATION_ERROR',
        'File signature does not match a valid PDF document.'
      );
    }
    return;
  }

  if (!startsWithBytes(view, ZIP_SIGNATURE)) {
    throw new ApiError(
      422,
      'VALIDATION_ERROR',
      'File signature does not match a valid PPTX archive.'
    );
  }
}
