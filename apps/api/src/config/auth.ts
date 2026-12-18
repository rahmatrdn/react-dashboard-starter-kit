export function getDefaultUserPassword(): string {
  const configured = process.env.DEFAULT_USER_PASSWORD?.trim();
  return configured && configured.length >= 6 ? configured : 'password123';
}
