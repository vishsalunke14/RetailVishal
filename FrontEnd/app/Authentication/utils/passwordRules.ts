export type PasswordRule = { rule: string; test: (v: string) => boolean };

export const passwordRules: PasswordRule[] = [
  { rule: "At least 8 characters", test: (v: string) => v.length >= 8 },
  { rule: "At least 1 uppercase letter", test: (v: string) => /[A-Z]/.test(v) },
  { rule: "At least 1 lowercase letter", test: (v: string) => /[a-z]/.test(v) },
  { rule: "At least 1 number", test: (v: string) => /[0-9]/.test(v) },
  { rule: "At least 1 special character", test: (v: string) => /[^A-Za-z0-9]/.test(v) },
];

export const validatePassword = (password: string) => passwordRules.every((rule) => rule.test(password));

