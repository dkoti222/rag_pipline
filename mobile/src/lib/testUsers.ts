// TEST ACCOUNTS ONLY. Login happens inside the app and never calls the
// server, so these passwords are stored in plain text on purpose.
// Before real use, replace this with a proper login backend.

export type Role = "admin" | "user";

export type User = {
  email: string;
  name: string;
  role: Role;
};

type TestUser = User & { password: string };

// "email" is what you type in the login box: an email or a plain username.
export const TEST_USERS: TestUser[] = [
  { email: "admin@test.com", password: "Test@123", name: "Admin", role: "admin" },
  { email: "dkoti", password: "Test@123", name: "dkoti", role: "user" },
];

export function checkLogin(email: string, password: string): User | null {
  const match = TEST_USERS.find(
    (u) => u.email === email.trim().toLowerCase() && u.password === password,
  );
  if (!match) return null;
  return { email: match.email, name: match.name, role: match.role };
}
