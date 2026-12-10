"use client";

import { createContext, useContext, useMemo, useState, useCallback, type ReactNode } from "react";
import { useStickyState, clearStickyKeys } from "@/hooks/useStickyState";

export type CartItem =
  | {
      id: string;
      kind: "QUEST_BUNDLE";
      label: string;
      questIds: string[];
      estimatedPrice: number;
    }
  | {
      id: string;
      kind: "CHARACTER_BUILD";
      label: string;
      resonatorName: string;
      buildConfig: Record<string, unknown>;
      estimatedPrice: number;
    }
  | {
      id: string;
      kind: "ENDGAME_PLANNER";
      label: string;
      mode: string;
      endgameConfig: Record<string, unknown>;
      estimatedPrice: number;
    }
  | {
      id: string;
      kind: "MAINTENANCE";
      label: string;
      maintenanceConfig: Record<string, unknown>;
      estimatedPrice: number;
    };

export type CartItemInput =
  | Omit<Extract<CartItem, { kind: "QUEST_BUNDLE" }>, "id">
  | Omit<Extract<CartItem, { kind: "CHARACTER_BUILD" }>, "id">
  | Omit<Extract<CartItem, { kind: "ENDGAME_PLANNER" }>, "id">
  | Omit<Extract<CartItem, { kind: "MAINTENANCE" }>, "id">;

interface CartContextType {
  items: CartItem[];
  addItem: (item: CartItemInput) => void;
  removeItem: (id: string) => void;
  clearCart: () => void;
  itemCount: number;
  totalEstimated: number;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

const CART_STORAGE_KEY = "apiao_cart_v1";
const EMPTY_CART: CartItem[] = [];

const serializeCart = (items: CartItem[]) => JSON.stringify(items);
const deserializeCart = (raw: string): CartItem[] => {
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
};

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useStickyState<CartItem[]>(
    EMPTY_CART,
    CART_STORAGE_KEY,
    serializeCart,
    deserializeCart,
  );
  const [isOpen, setIsOpen] = useState(false);

  const addItem = useCallback(
    (item: CartItemInput) => {
      const id =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `cart-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const fullItem = { ...item, id } as CartItem;
      setItems((prev) => [...prev, fullItem]);
    },
    [setItems],
  );

  const removeItem = useCallback(
    (id: string) => {
      setItems((prev) => prev.filter((it) => it.id !== id));
    },
    [setItems],
  );

  const clearCart = useCallback(() => {
    clearStickyKeys([CART_STORAGE_KEY]);
  }, []);

  const totalEstimated = useMemo(
    () => items.reduce((sum, it) => sum + (Number.isFinite(it.estimatedPrice) ? it.estimatedPrice : 0), 0),
    [items],
  );

  const value = useMemo<CartContextType>(
    () => ({
      items,
      addItem,
      removeItem,
      clearCart,
      itemCount: items.length,
      totalEstimated,
      isOpen,
      setIsOpen,
    }),
    [items, addItem, removeItem, clearCart, totalEstimated, isOpen],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextType {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}
