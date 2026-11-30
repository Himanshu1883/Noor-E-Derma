export const EXAMPLE_ADMIN_PASSWORD = "ChangeMe_Admin_123"

const BLOCKED_ADMIN_PASSWORDS = new Set([
  EXAMPLE_ADMIN_PASSWORD,
  "replace-with-a-unique-admin-password",
])

export function isExampleAdminPassword(value?: string) {
  return BLOCKED_ADMIN_PASSWORDS.has((value ?? "").trim())
}
