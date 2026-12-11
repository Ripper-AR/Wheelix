import React, { createContext, useContext, useMemo, useState } from "react";

export type CartServiceItem = {
  id: string;
  title: string;
  description: string;
  price: number;
  durationMinutes: number;
};

export type CartSelection = {
  shopId: string;
  shopName: string;
  branchId: string;
  branchName: string;
  branchAddress: string;
  items: CartServiceItem[];
};

type CartContextType = {
  cart: CartSelection | null;
  totalPrice: number;
  totalMinutes: number;
  setCartSelection: (selection: CartSelection) => void;
  removeCartItem: (serviceId: string) => void;
  clearCart: () => void;
};

const CartContext = createContext<CartContextType | null>(null);

export const CartProvider = ({ children }: { children: React.ReactNode }) => {
  const [cart, setCart] = useState<CartSelection | null>(null);

  const setCartSelection = (selection: CartSelection) => {
    setCart(selection.items.length > 0 ? selection : null);
  };

  const removeCartItem = (serviceId: string) => {
    setCart((prev) => {
      if (!prev) return null;
      const nextItems = prev.items.filter((i) => i.id !== serviceId);
      return nextItems.length > 0 ? { ...prev, items: nextItems } : null;
    });
  };

  const clearCart = () => setCart(null);

  const totalPrice = useMemo(
    () => (cart ? cart.items.reduce((sum, i) => sum + i.price, 0) : 0),
    [cart]
  );

  const totalMinutes = useMemo(
    () => (cart ? cart.items.reduce((sum, i) => sum + i.durationMinutes, 0) : 0),
    [cart]
  );

  return (
    <CartContext.Provider
      value={{ cart, totalPrice, totalMinutes, setCartSelection, removeCartItem, clearCart }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
};
