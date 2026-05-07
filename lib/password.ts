export type PasswordCheck = {
  ok: boolean;
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  problems: string[];
};

const MIN_LENGTH = 8;

export function checkPassword(password: string): PasswordCheck {
  const problems: string[] = [];
  const hasMinLength = password.length >= MIN_LENGTH;
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);

  if (!hasMinLength) problems.push(`Minim ${MIN_LENGTH} caractere`);
  if (!hasLower) problems.push("Cel puțin o literă mică");
  if (!hasUpper) problems.push("Cel puțin o literă mare");
  if (!hasDigit) problems.push("Cel puțin o cifră");

  const passedRequired = hasMinLength && hasLower && hasUpper && hasDigit;
  let score: 0 | 1 | 2 | 3 | 4 = 0;
  if (password.length === 0) score = 0;
  else if (!hasMinLength) score = 1;
  else if (!passedRequired) score = 2;
  else if (passedRequired && !hasSymbol && password.length < 12) score = 3;
  else score = 4;

  const labels = ["—", "Foarte slabă", "Slabă", "Bună", "Puternică"];

  return {
    ok: passedRequired,
    score,
    label: labels[score],
    problems,
  };
}
