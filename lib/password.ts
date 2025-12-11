export function validatePassword(pw: string, email?: string) {
  const errors: string[] = []
  if (!pw || pw.length < 8) errors.push('Password must be at least 8 characters')
  if (pw.length > 128) errors.push('Password must be 128 characters or fewer')
  if (!/[a-z]/.test(pw)) errors.push('Password must include a lowercase letter')
  if (!/[A-Z]/.test(pw)) errors.push('Password must include an uppercase letter')
  if (!/[0-9]/.test(pw)) errors.push('Password must include a number')
  if (!/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(pw)) errors.push('Password must include a special character')
  if (email && pw.toLowerCase().includes(email.split('@')[0].toLowerCase())) errors.push('Password must not contain your email local-part')
  // simple entropy-ish check: avoid very common passwords
  const common = ['password','12345678','qwerty','letmein','admin','123456','iloveyou']
  if (common.includes(pw.toLowerCase())) errors.push('Password is too common')
  return { valid: errors.length === 0, errors }
}

export default validatePassword
