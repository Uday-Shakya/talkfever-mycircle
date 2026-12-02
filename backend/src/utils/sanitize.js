const { badRequest } = require('./errors');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CONTROL_CHARS_REGEX = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g;

function stripControlChars(value) {
  return String(value).replace(CONTROL_CHARS_REGEX, '').trim();
}

function sanitizeName(value) {
  if (typeof value !== 'string') {
    throw badRequest('Name is required.', 'VALIDATION_ERROR');
  }
  const cleaned = stripControlChars(value).replace(/\s+/g, ' ');
  if (cleaned.length < 2 || cleaned.length > 100) {
    throw badRequest('Name must be between 2 and 100 characters.', 'VALIDATION_ERROR');
  }
  return cleaned;
}

function normalizeEmail(value) {
  if (typeof value !== 'string') {
    throw badRequest('Email is required.', 'VALIDATION_ERROR');
  }
  const normalized = stripControlChars(value).toLowerCase();
  if (!normalized || normalized.length > 255 || !EMAIL_REGEX.test(normalized)) {
    throw badRequest('Please enter a valid email address.', 'VALIDATION_ERROR');
  }
  return normalized;
}

function validatePassword(value) {
  if (typeof value !== 'string' || value.length < 8 || value.length > 128) {
    throw badRequest('Password must be between 8 and 128 characters.', 'VALIDATION_ERROR');
  }
  return value;
}

function sanitizeBio(value) {
  if (value === undefined || value === null) {
    return '';
  }
  if (typeof value !== 'string') {
    throw badRequest('Bio must be a string.', 'VALIDATION_ERROR');
  }
  const cleaned = stripControlChars(value);
  if (cleaned.length > 500) {
    throw badRequest('Bio must be 500 characters or fewer.', 'VALIDATION_ERROR');
  }
  return cleaned;
}

const DATA_IMAGE_REGEX = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i;
const MAX_AVATAR_DATA_URL_LENGTH = 200000;

function validateAvatarUrl(value) {
  if (value === undefined || value === null || String(value).trim() === '') {
    return null;
  }
  if (typeof value !== 'string') {
    throw badRequest('Avatar URL must be a string.', 'VALIDATION_ERROR');
  }
  const cleaned = stripControlChars(value);

  if (cleaned.startsWith('data:')) {
    if (cleaned.length > MAX_AVATAR_DATA_URL_LENGTH) {
      throw badRequest('Uploaded avatar image is too large.', 'VALIDATION_ERROR');
    }
    if (!DATA_IMAGE_REGEX.test(cleaned)) {
      throw badRequest(
        'Uploaded avatar must be a PNG, JPEG, WebP, or GIF image.',
        'VALIDATION_ERROR'
      );
    }
    return cleaned;
  }

  if (cleaned.length > 500) {
    throw badRequest('Avatar URL must be 500 characters or fewer.', 'VALIDATION_ERROR');
  }
  let parsed;
  try {
    parsed = new URL(cleaned);
  } catch (_) {
    throw badRequest('Avatar URL must be a valid http or https URL.', 'VALIDATION_ERROR');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw badRequest('Avatar URL must use http or https.', 'VALIDATION_ERROR');
  }
  return cleaned;
}

function validatePrivacySetting(value) {
  if (value !== 'anyone' && value !== 'approval') {
    throw badRequest('Privacy setting must be either "anyone" or "approval".', 'VALIDATION_ERROR');
  }
  return value;
}

function validateUuid(value, fieldName = 'id') {
  if (typeof value !== 'string' || !UUID_REGEX.test(value.trim())) {
    throw badRequest(`Invalid ${fieldName}.`, 'VALIDATION_ERROR');
  }
  return value.trim().toLowerCase();
}

function parsePagination(query = {}) {
  const rawPage = query.page === undefined ? 1 : Number(query.page);
  const rawLimit = query.limit === undefined ? 12 : Number(query.limit);

  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;
  const limit = Number.isInteger(rawLimit) && rawLimit >= 1 ? Math.min(rawLimit, 50) : 12;
  const offset = (page - 1) * limit;

  return { page, limit, offset };
}

function sanitizeSearchQuery(value) {
  if (typeof value !== 'string') {
    return '';
  }
  return stripControlChars(value).slice(0, 100);
}

module.exports = {
  sanitizeName,
  normalizeEmail,
  validatePassword,
  sanitizeBio,
  validateAvatarUrl,
  validatePrivacySetting,
  validateUuid,
  parsePagination,
  sanitizeSearchQuery,
};
