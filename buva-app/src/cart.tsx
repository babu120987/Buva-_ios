import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api, ApiError } from "./api";
import type { Cart } from "./types";

// The bag lives on the server (same as the website); the phone only keeps its token.
const CART_KEY = "buva.cart";

type CartState = {
  cart: Cart | null;
  loading: boolean;
  count: number;
  add: (productId: string, quantity?: number) => Promise<void>;
  setQuantity: (productId: string, quantity: number) => Promise<void>;
  remove: (productId: string) => Promise<void>;
  refresh: () => Promise<void>;
  /** After checkout the server marks the bag as converted: start a fresh one */
  reset: () => Promise<void>;
};

const CartContext = createContext<CartState | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);
  const tokenRef = useRef<string | null>(null);

  const createCart = useCallback(async () => {
    const { cart: fresh } = await api<{ cart: Cart }>("/carts", { method: "POST", auth: false });
    tokenRef.current = fresh.sessionToken;
    await AsyncStorage.setItem(CART_KEY, fresh.sessionToken);
    setCart(fresh);
    return fresh.sessionToken;
  }, []);

  const ensureToken = useCallback(async () => tokenRef.current || createCart(), [createCart]);

  /** Runs a cart call; if the saved bag expired, makes a new one and tries once more */
  const withCart = useCallback(async (call: (token: string) => Promise<{ cart: Cart }>) => {
    let token = await ensureToken();
    try {
      const { cart: next } = await call(token);
      setCart(next);
    } catch (error) {
      if (error instanceof ApiError && (error.status === 404 || error.status === 400) && /cart/i.test(error.message)) {
        token = await createCart();
        const { cart: next } = await call(token);
        setCart(next);
      } else {
        throw error;
      }
    }
  }, [createCart, ensureToken]);

  const refresh = useCallback(async () => {
    if (!tokenRef.current) return;
    try {
      const { cart: next } = await api<{ cart: Cart }>(`/carts/${tokenRef.current}`, { auth: false });
      setCart(next);
    } catch (error) {
      if (error instanceof ApiError && (error.status === 404 || error.status === 400)) {
        tokenRef.current = null;
        await AsyncStorage.removeItem(CART_KEY);
        setCart(null);
      }
    }
  }, []);

  useEffect(() => {
    AsyncStorage.getItem(CART_KEY)
      .then(async (saved) => {
        tokenRef.current = saved;
        await refresh();
      })
      .finally(() => setLoading(false));
  }, [refresh]);

  const add = useCallback((productId: string, quantity = 1) =>
    withCart((token) => api(`/carts/${token}/items`, { method: "POST", body: { productId, quantity }, auth: false })), [withCart]);

  const setQuantity = useCallback((productId: string, quantity: number) =>
    withCart((token) => api(`/carts/${token}/items/${productId}`, { method: "PATCH", body: { quantity }, auth: false })), [withCart]);

  const remove = useCallback((productId: string) =>
    withCart((token) => api(`/carts/${token}/items/${productId}`, { method: "DELETE", auth: false })), [withCart]);

  const reset = useCallback(async () => {
    tokenRef.current = null;
    await AsyncStorage.removeItem(CART_KEY);
    setCart(null);
  }, []);

  const value = useMemo<CartState>(() => ({
    cart,
    loading,
    count: cart?.itemCount || 0,
    add,
    setQuantity,
    remove,
    refresh,
    reset
  }), [cart, loading, add, setQuantity, remove, refresh, reset]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart must be used inside CartProvider");
  return value;
};
