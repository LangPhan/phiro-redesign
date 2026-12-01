export interface ReviewRequestInput {
  name: string;
  email: string;
  company: string;
  focusArea: string;
  message: string;
}

export interface ValidationErrors {
  name?: string;
  email?: string;
  message?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ALLOWED_UPLOAD_EXTENSIONS = new Set([
  'glb',
  'gltf',
  'fbx',
  'obj',
  'exr',
  'png',
  'webp',
  'avif',
  'zip',
]);

/**
 * Strip HTML control characters and path traversal segments from uploaded filenames.
 */
export function sanitizeFilename(raw: string): string {
  const base = raw.replace(/^.*[\\/]/, '');
  const stripped = base.replace(/[<>"'`;&|\\/\x00-\x1F]/g, '').trim();
  const collapsed = stripped.replace(/\s+/g, '_');
  return collapsed.slice(0, 120) || 'untitled_asset.glb';
}

export function validateUploadFile(filename: string, sizeBytes: number): {
  valid: boolean;
  sanitizedName: string;
  error?: string;
} {
  const sanitizedName = sanitizeFilename(filename);
  const ext = sanitizedName.includes('.')
    ? sanitizedName.split('.').pop()?.toLowerCase() ?? ''
    : '';

  if (!ALLOWED_UPLOAD_EXTENSIONS.has(ext)) {
    return {
      valid: false,
      sanitizedName,
      error: `Unsupported file type ".${ext || 'none'}". Allowed: glTF, GLB, FBX, OBJ, EXR, AVIF, WebP, PNG, ZIP.`,
    };
  }

  if (sizeBytes <= 0) {
    return {
      valid: false,
      sanitizedName,
      error: 'File appears to be empty (0 bytes).',
    };
  }

  if (sizeBytes > 2 * 1024 * 1024 * 1024) {
    return {
      valid: false,
      sanitizedName,
      error: 'File exceeds the 2 GB single-upload ceiling. Use chunked S3 presigned multipart CLI.',
    };
  }

  return { valid: true, sanitizedName };
}

export function validateReviewRequest(input: ReviewRequestInput): ValidationErrors {
  const errors: ValidationErrors = {};

  if (!input.name.trim() || input.name.trim().length < 2) {
    errors.name = 'Please enter your name (at least 2 characters).';
  }

  if (!input.email.trim()) {
    errors.email = 'Work email is required.';
  } else if (!EMAIL_RE.test(input.email.trim())) {
    errors.email = 'Please provide a valid work email address.';
  }

  if (!input.message.trim() || input.message.trim().length < 12) {
    errors.message = 'Please include a short note (at least 12 characters).';
  }

  return errors;
}
