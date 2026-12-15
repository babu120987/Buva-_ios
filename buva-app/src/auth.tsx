import * as SecureStore from "expo-secure-store";
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError, setAuthToken } from "./api";
import type { Account, Customer } from "./types";

const TOKEN_KEY = "buva.session";

type Session = { customer: Customer; session: { token: string; expiresAt: string } };

type AuthState = {
  ready: boolean;
  signedIn: boolean;
  account: Account | undefined;
  accountLoading: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  register: (input: { fullName: string; email: string; phone: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
  refreshAccount: () => void;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    SecureStore.getItemAsync(TOKEN_KEY)
      .then((saved) => {
        setAuthToken(saved);
        setToken(saved);
      })
      .finally(() => setReady(true));
  }, []);

  const saveToken = useCallback(async (next: string | null) => {
    setAuthToken(next);
    setToken(next);
    if (next) await SecureStore.setItemAsync(TOKEN_KEY, next);
    else await SecureStore.deleteItemAsync(TOKEN_KEY);
  }, []);

  const accountQuery = useQuery({
    queryKey: ["account", token],
    enabled: ready && !!token,
    queryFn: async () => {
      try {
        return await api<Account>("/account");
      } catch (error) {
        // Expired or revoked session: sign out quietly
        if (error instanceof ApiError && error.status === 401) await saveToken(null);
        throw error;
      }
    }
  });

  const login = useCallback(async (identifier: string, password: string) => {
    const result = await api<Session>("/auth/login", { method: "POST", body: { identifier, password }, auth: false });
    await saveToken(result.session.token);
  }, [saveToken]);

  const register = useCallback(async (input: { fullName: string; email: string; phone: string; password: string }) => {
    const result = await api<Session>("/auth/register", { method: "POST", body: input, auth: false });
    await saveToken(result.session.token);
  }, [saveToken]);

  const logout = useCallback(async () => {
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {
      // the session is dropped on this phone either way
    }
    await saveToken(null);
    queryClient.removeQueries({ queryKey: ["account"] });
  }, [queryClient, saveToken]);

  const value = useMemo<AuthState>(() => ({
    ready,
    signedIn: !!token,
    account: token ? accountQuery.data : undefined,
    accountLoading: !!token && accountQuery.isLoading,
    login,
    register,
    logout,
    refreshAccount: () => { accountQuery.refetch(); }
  }), [ready, token, accountQuery.data, accountQuery.isLoading, login, register, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
};
