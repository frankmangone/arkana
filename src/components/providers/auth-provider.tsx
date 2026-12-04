"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { User } from "@/lib/api/types/user";
import { useCurrentUser, useLogout } from "@/lib/api";
import { useSyncGuestReads } from "@/lib/reads/use-sync-guest-reads";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: false,
  logout: () => {},
});

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { data: user, isLoading } = useCurrentUser();
  const logoutMutation = useLogout();
  useSyncGuestReads(user ?? null);
  // The session lives in localStorage, which the server cannot read. Report
  // "loading" until mounted so server and first client render agree.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const logout = useCallback(() => {
    logoutMutation.mutate();
  }, [logoutMutation]);

  return (
    <AuthContext.Provider value={{ user: user ?? null, loading: !mounted || isLoading, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
