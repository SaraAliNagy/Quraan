/**
 * Shared password policy.
 * Rule: min 6 chars, at least one letter (a-z / A-Z), at least one digit (0-9).
 */
export const PASSWORD_REGEX = /^(?=.*[a-zA-Z])(?=.*\d).{6,}$/;
export const PASSWORD_POLICY_MESSAGE =
  'Password must be at least 6 characters and contain at least one letter and one number.';
