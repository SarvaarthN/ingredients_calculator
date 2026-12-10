/**
 * Admins can edit and delete every public recipe, not just their own.
 * They cannot see anyone's private recipes.
 *
 * Set ADMIN_EMAILS (comma-separated) to change who is an admin; without it the
 * default below applies.
 */
const DEFAULT_ADMINS = "renukanarang@gmail.com";

function adminEmails(): Set<string> {
  const raw = process.env.ADMIN_EMAILS ?? DEFAULT_ADMINS;
  return new Set(
    raw
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  );
}

export function isAdminEmail(email: string | null | undefined): boolean {
  return Boolean(email) && adminEmails().has(email!.trim().toLowerCase());
}
