const ONE_DAY_IN_SECONDS = 60 * 60 * 24;

export function getDefaultUserPassword(): string {
  const configured = process.env.DEFAULT_USER_PASSWORD?.trim();
  return configured && configured.length >= 6 ? configured : 'password123';
}

/**
 * Parses BETTER_AUTH_SESSION_EXPIRES_IN (seconds or duration like "1d", "12h", "30m", "60s")
 * into seconds. Defaults to 1 day (86400 seconds) if unset or invalid.
 */
export function getSessionExpiresIn(): number {
  const raw = process.env.BETTER_AUTH_SESSION_EXPIRES_IN?.trim();
  if (!raw) {
    return ONE_DAY_IN_SECONDS;
  }

  if (/^\d+$/.test(raw)) {
    const seconds = Number(raw);
    return seconds > 0 ? seconds : ONE_DAY_IN_SECONDS;
  }

  const match = raw.match(/^(\d+)\s*([smhd])$/i);
  if (!match) {
    return ONE_DAY_IN_SECONDS;
  }

  const value = Number(match[1]);
  if (value <= 0) {
    return ONE_DAY_IN_SECONDS;
  }

  const unit = match[2].toLowerCase();
  const multipliers: Record<string, number> = {
    s: 1,
    m: 60,
    h: 60 * 60,
    d: ONE_DAY_IN_SECONDS,
  };

  return value * multipliers[unit];
}
