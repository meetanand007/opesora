export function getPasswordPolicyError(password) {
  const value = String(password ?? "");
  if (value.length < 8) return "Use at least 8 characters for your password.";
  if (!/[a-z]/.test(value)) return "Add at least one lowercase letter.";
  if (!/[A-Z]/.test(value)) return "Add at least one uppercase letter.";
  if (!/[0-9]/.test(value)) return "Add at least one number.";
  if (!/[^A-Za-z0-9]/.test(value)) return "Add at least one symbol.";
  return null;
}
