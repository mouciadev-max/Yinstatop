"use client";

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";
import { useRouter } from "next/navigation";

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface AuthContextType {
  user: User | null;
  isLoggedIn: boolean;
  isLoading: boolean;
  setUser: (user: User | null) => void;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);
let currentUserRequest: Promise<User | null> | null = null;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  const fetchCurrentUser = useCallback(async () => {
    if (!currentUserRequest) {
      currentUserRequest = fetch("/api/auth/me", { cache: "no-store", credentials: "same-origin" })
        .then(async (res) => {
          if (!res.ok) return null;
          const data = await res.json();
          return (data.user ?? null) as User | null;
        })
        .catch(() => null)
        .finally(() => { currentUserRequest = null; });
    }
    return currentUserRequest;
  }, []);

  const refreshUser = useCallback(async () => {
    const fetched = await fetchCurrentUser();
    setUserState(fetched);
    setIsLoading(false);
  }, [fetchCurrentUser]);

  useEffect(() => {
    let ignore = false;
    fetchCurrentUser().then((user) => {
      if (!ignore) {
        setUserState(user);
        setIsLoading(false);
      }
    });
    return () => {
      ignore = true;
    };
  }, [fetchCurrentUser]);

  const setUser = useCallback((newUser: User | null) => {
    setUserState(newUser);
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Ignore network errors on logout
    }
    setUserState(null);
    router.push("/login");
    router.refresh();
  }, [router]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoggedIn: !!user,
        isLoading,
        setUser,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    return {
      user: null,
      isLoggedIn: false,
      isLoading: false,
      setUser: () => {},
      logout: async () => {},
      refreshUser: async () => {},
    };
  }
  return context;
}
