import { createContext, useContext, useState, type ReactNode } from "react";
import { checkLogin, type User } from "./testUsers";

type AuthContextValue = {
  user: User | null;
  isAdmin: boolean;
  login: (email: string, password: string) => boolean;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

// Keeps the logged-in user in memory. Closing the app logs you out.
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  const value: AuthContextValue = {
    user,
    isAdmin: user?.role === "admin",
    login: (email, password) => {
      const found = checkLogin(email, password);
      setUser(found);
      return found !== null;
    },
    logout: () => setUser(null),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside <AuthProvider>");
  return value;
}
