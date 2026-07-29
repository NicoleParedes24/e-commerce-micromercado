import React, { createContext, useContext, useState, useEffect } from 'react';

export interface Product {
  id: number;
  nombre: string;
  descripcion: string;
  unidadMedida: string;
  precio: number;
  stockDisponible: number;
  stockReservado: number;
  stockMinimo: number;
  stockInicial: number;
  imagenUrl: string;
  estado: 'ACTIVO' | 'INACTIVO';
}

export interface CartItem {
  product: Product;
  quantity: number;
}

interface CartContextType {
  cart: CartItem[];
  addToCart: (product: Product, quantity: number) => string | null; // retorna error msg si hay
  updateQuantity: (productId: number, quantity: number) => string | null;
  removeFromCart: (productId: number) => void;
  clearCart: () => void;
  cartCount: number;
  cartTotal: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cart, setCart] = useState<CartItem[]>([]);

  // Cargar carrito guardado del cliente
  useEffect(() => {
    const savedCart = localStorage.getItem('cart');
    if (savedCart) {
      try {
        setCart(JSON.parse(savedCart));
      } catch (e) {
        localStorage.removeItem('cart');
      }
    }
  }, []);

  // Guardar en localStorage al cambiar el carrito
  const saveCart = (newCart: CartItem[]) => {
    setCart(newCart);
    localStorage.setItem('cart', JSON.stringify(newCart));
  };

  const addToCart = (product: Product, quantity: number): string | null => {
    const existingIndex = cart.findIndex((item) => item.product.id === product.id);
    const currentQtyInCart = existingIndex > -1 ? cart[existingIndex].quantity : 0;
    const requestedQty = currentQtyInCart + quantity;

    if (requestedQty > product.stockDisponible) {
      return `No puedes agregar más unidades. El stock disponible actual es de ${product.stockDisponible} unidades.`;
    }

    let newCart = [...cart];
    if (existingIndex > -1) {
      newCart[existingIndex].quantity = requestedQty;
    } else {
      newCart.push({ product, quantity });
    }

    saveCart(newCart);
    return null;
  };

  const updateQuantity = (productId: number, quantity: number): string | null => {
    const existingIndex = cart.findIndex((item) => item.product.id === productId);
    if (existingIndex === -1) return 'El producto no está en el carrito';

    const product = cart[existingIndex].product;

    if (quantity > product.stockDisponible) {
      // Ajustar automáticamente al límite disponible
      let newCart = [...cart];
      newCart[existingIndex].quantity = product.stockDisponible;
      saveCart(newCart);
      return `Cantidad ajustada al stock disponible máximo de ${product.stockDisponible} unidades.`;
    }

    if (quantity <= 0) {
      removeFromCart(productId);
      return null;
    }

    let newCart = [...cart];
    newCart[existingIndex].quantity = quantity;
    saveCart(newCart);
    return null;
  };

  const removeFromCart = (productId: number) => {
    const newCart = cart.filter((item) => item.product.id !== productId);
    saveCart(newCart);
  };

  const clearCart = () => {
    saveCart([]);
  };

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const cartTotal = cart.reduce((acc, item) => acc + item.quantity * item.product.precio, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        cartCount,
        cartTotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart debe usarse dentro de un CartProvider');
  }
  return context;
};
