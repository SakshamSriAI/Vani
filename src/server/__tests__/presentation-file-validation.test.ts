import assert from 'node:assert/strict';
import test from 'node:test';
import { PRESENTATION_MAX_BYTES } from '../../types/domain';
import {
  sanitizePresentationFilename,
  validatePresentationMetadata,
  validatePresentationSignature,
} from '../modules/presentations/file-validation';
import { ApiError } from '../security/errors';

// --- Filename Sanitization Tests ---

test('sanitizePresentationFilename accepts normal PDF and PPTX filenames', () => {
  assert.deepEqual(sanitizePresentationFilename('Keynote_2026.pdf'), {
    sanitizedName: 'Keynote_2026.pdf',
    extension: 'pdf',
  });
  assert.deepEqual(sanitizePresentationFilename('Seed Pitch Deck.PPTX'), {
    sanitizedName: 'Seed-Pitch-Deck.pptx',
    extension: 'pptx',
  });
});

test('sanitizePresentationFilename neutralizes path traversal, separators, and control chars', () => {
  const traversal = sanitizePresentationFilename('../../etc/passwd/deck.pdf');
  assert.equal(traversal.sanitizedName, 'deck.pdf');

  const winSeparators = sanitizePresentationFilename('C:\\Users\\Alice\\slides\\pitch.pptx');
  assert.equal(winSeparators.sanitizedName, 'pitch.pptx');

  const controls = sanitizePresentationFilename('my\x00\x1fdeck\x7f.pdf');
  assert.equal(controls.sanitizedName, 'mydeck.pdf');

  const onlyUnsafe = sanitizePresentationFilename('../../../***.pdf');
  assert.equal(onlyUnsafe.sanitizedName, 'presentation.pdf');
});

test('sanitizePresentationFilename rejects empty filenames, unsupported extensions, and truncates long names', () => {
  assert.throws(
    () => sanitizePresentationFilename('   '),
    (err: unknown) => err instanceof ApiError && err.status === 422 && err.code === 'VALIDATION_ERROR'
  );

  assert.throws(
    () => sanitizePresentationFilename('legacy-slides.ppt'),
    (err: unknown) => err instanceof ApiError && err.status === 415 && err.code === 'UNSUPPORTED_MEDIA_TYPE'
  );

  assert.throws(
    () => sanitizePresentationFilename('script.exe'),
    (err: unknown) => err instanceof ApiError && err.status === 415 && err.code === 'UNSUPPORTED_MEDIA_TYPE'
  );

  const longName = `${'a'.repeat(180)}.pptx`;
  const result = sanitizePresentationFilename(longName);
  assert.equal(result.sanitizedName.length <= 105, true);
  assert.equal(result.sanitizedName.endsWith('.pptx'), true);
});

// --- Metadata Validation Tests ---

test('validatePresentationMetadata accepts valid PDF and PPTX metadata', () => {
  assert.deepEqual(
    validatePresentationMetadata({
      fileName: 'pitch.pdf',
      fileType: 'pdf',
      fileSizeBytes: 1024,
    }),
    {
      sanitizedName: 'pitch.pdf',
      fileType: 'pdf',
      fileSizeBytes: 1024,
    }
  );

  assert.deepEqual(
    validatePresentationMetadata({
      fileName: 'slides.pptx',
      fileType: 'pptx',
      fileSizeBytes: PRESENTATION_MAX_BYTES,
    }),
    {
      sanitizedName: 'slides.pptx',
      fileType: 'pptx',
      fileSizeBytes: PRESENTATION_MAX_BYTES,
    }
  );
});

test('validatePresentationMetadata rejects zero-byte, oversized, mismatched, and unsupported files', () => {
  assert.throws(
    () =>
      validatePresentationMetadata({
        fileName: 'empty.pdf',
        fileType: 'pdf',
        fileSizeBytes: 0,
      }),
    (err: unknown) => err instanceof ApiError && err.status === 422 && err.code === 'VALIDATION_ERROR'
  );

  assert.throws(
    () =>
      validatePresentationMetadata({
        fileName: 'huge.pptx',
        fileType: 'pptx',
        fileSizeBytes: PRESENTATION_MAX_BYTES + 1,
      }),
    (err: unknown) => err instanceof ApiError && err.status === 413 && err.code === 'FILE_TOO_LARGE'
  );

  assert.throws(
    () =>
      validatePresentationMetadata({
        fileName: 'trick.pdf',
        fileType: 'pptx',
        fileSizeBytes: 512,
      }),
    (err: unknown) => err instanceof ApiError && err.status === 422 && err.code === 'VALIDATION_ERROR'
  );

  assert.throws(
    () =>
      validatePresentationMetadata({
        fileName: 'old.ppt',
        fileType: 'ppt',
        fileSizeBytes: 512,
      }),
    (err: unknown) => err instanceof ApiError && err.status === 415 && err.code === 'UNSUPPORTED_MEDIA_TYPE'
  );
});

// --- Signature Validation Tests ---

test('validatePresentationSignature validates synthetic PDF and ZIP/PPTX headers', () => {
  const validPdf = Buffer.from('%PDF-1.7\n%synthetic', 'ascii');
  assert.doesNotThrow(() => validatePresentationSignature(validPdf, 'pdf'));

  const validZip = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00]);
  assert.doesNotThrow(() => validatePresentationSignature(validZip, 'pptx'));
});

test('validatePresentationSignature rejects invalid, empty, and short/malformed byte sequences', () => {
  const fakePdf = Buffer.from('NOT-A-PDF-HEADER', 'ascii');
  assert.throws(
    () => validatePresentationSignature(fakePdf, 'pdf'),
    (err: unknown) => err instanceof ApiError && err.status === 422 && err.code === 'VALIDATION_ERROR'
  );

  const fakePptx = Buffer.from('%PDF-1.4', 'ascii');
  assert.throws(
    () => validatePresentationSignature(fakePptx, 'pptx'),
    (err: unknown) => err instanceof ApiError && err.status === 422 && err.code === 'VALIDATION_ERROR'
  );

  assert.throws(
    () => validatePresentationSignature(new Uint8Array([]), 'pdf'),
    (err: unknown) => err instanceof ApiError && err.status === 422 && err.code === 'VALIDATION_ERROR'
  );

  // Short/malformed byte sequences
  assert.throws(
    () => validatePresentationSignature(new Uint8Array([0x25, 0x50, 0x44]), 'pdf'),
    (err: unknown) => err instanceof ApiError && err.status === 422
  );
  assert.throws(
    () => validatePresentationSignature(new Uint8Array([0x50, 0x4b, 0x03]), 'pptx'),
    (err: unknown) => err instanceof ApiError && err.status === 422
  );
});
