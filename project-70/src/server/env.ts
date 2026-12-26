import "server-only";

/** Server settings, read when needed so a missing one is a clear answer, not a crash at start-up. */
export const env = {
  get supabaseUrl() {
    return process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  },
  get supabaseKey() {
    return process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "";
  },
  /** Is there any way to reach Claude? The SDK finds the credential itself. */
  get anthropic() {
    return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN || process.env.ANTHROPIC_PROFILE);
  },
  get model() {
    return process.env.COACH_MODEL || "claude-opus-5-6";
  },
  get effort() {
    const e = process.env.COACH_EFFORT;
    return e === "medium" || e === "high" ? e : "low";
  },
  /** Who may use the coach, by sign-in email. Empty means nobody. */
  get allowed() {
    return (process.env.COACH_ALLOWED_EMAILS || "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  },
  get hourlyLimit() {
    const n = Number(process.env.COACH_HOURLY_LIMIT);
    return Number.isFinite(n) && n > 0 ? n : 60;
  },
  get development() {
    return process.env.NODE_ENV !== "production";
  },
};
