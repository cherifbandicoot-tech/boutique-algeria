'use client';

import { createContext, useContext, useState, useEffect } from 'react';
import { trackFbEvent } from '@/lib/meta-pixel';

export interface CartItem {
  productId: string;
  slug?: string;
  titleFr: string;
  titleAr: string;
  titleEn: string;
  priceDzd: number;
  size: string;
  colorName?: string;
  image: string;
  quantity: number;
}

interface CartContextType {
  items: CartItem[];
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (item: Omit<CartItem, 'quantity'>) => void;
  updateQty: (productId: string, size: string, delta: number, colorName?: string) => void;
  removeItem: (productId: string, size: string, colorName?: string) => void;
  clearCart: () => void;
  totalItems: number;
  subtotalDzd: number;
}

const CartContext = createContext<CartContextType | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('boutique_cart');
      if (saved) setItems(JSON.parse(saved));
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('boutique_cart', JSON.stringify(items));
    } catch {}
  }, [items]);

  const matchItem = (i: CartItem, productId: string, size: string, colorName?: string) =>
    i.productId === productId && i.size === size && (i.colorName || 'Standard') === (colorName || 'Standard');

  const addItem = (newItem: Omit<CartItem, 'quantity'>) => {
    setItems((prev) => {
      const existing = prev.find((i) => matchItem(i, newItem.productId, newItem.size, newItem.colorName));
      if (existing) {
        return prev.map((i) =>
          matchItem(i, newItem.productId, newItem.size, newItem.colorName)
            ? { ...i, quantity: Math.min(10, i.quantity + 1) }
            : i
        );
      }
      return [...prev, { ...newItem, quantity: 1 }];
    });
    trackFbEvent('AddToCart', { content_ids: [newItem.productId], content_name: newItem.titleFr, content_type: 'product', value: newItem.priceDzd, currency: 'DZD' });
    setIsOpen(true);
  };

  const updateQty = (productId: string, size: string, delta: number, colorName?: string) => {
    setItems((prev) =>
      prev
        .map((i) => (matchItem(i, productId, size, colorName) ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const removeItem = (productId: string, size: string, colorName?: string) => {
    setItems((prev) => prev.filter((i) => !matchItem(i, productId, size, colorName)));
  };

  const clearCart = () => setItems([]);

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotalDzd = items.reduce((sum, i) => sum + i.priceDzd * i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        isOpen,
        openCart: () => setIsOpen(true),
        closeCart: () => setIsOpen(false),
        addItem,
        updateQty,
        removeItem,
        clearCart,
        totalItems,
        subtotalDzd,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}