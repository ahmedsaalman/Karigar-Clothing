// src/context/CartContext.jsx

import { createContext, useContext, useEffect, useReducer } from 'react';
import { useStore } from '../services/storeService';
import { track } from '../services/track';

// ── ACTION TYPES ──────────────────────────────────────
// Defined as constants to prevent typo bugs
// Convention: SCREAMING_SNAKE_CASE

const CART_ACTIONS = {
  ADD_ITEM:         'CART_ADD_ITEM',
  REMOVE_ITEM:      'CART_REMOVE_ITEM',
  UPDATE_QUANTITY:  'CART_UPDATE_QTY',
  CLEAR:            'CART_CLEAR',
  APPLY_DISCOUNT:   'CART_APPLY_DISCOUNT',
  REMOVE_DISCOUNT:  'CART_REMOVE_DISCOUNT',
};

// ── INITIAL STATE ─────────────────────────────────────
// All cart-related state lives in ONE object
// This is a major advantage over multiple useState calls

const initialState = {
  items: [],
  discountCode: null,
  discountPercent: 0,
};

// ── PERSISTENCE ───────────────────────────────────────
// The cart is kept in localStorage so a reload doesn't empty it

const STORAGE_KEY = 'aamadmii_cart';

function loadCart() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved?.items) ? { ...initialState, ...saved } : initialState;
  } catch {
    return initialState;
  }
}

// ── LIMITS ────────────────────────────────────────────
// The order API accepts at most 20 of one line

const MAX_PER_LINE = 20;

// One cart line = one product in one size and colour
const lineKey = (id, size, color) => [id, size, color || ''].join('|');

// How many units this line may hold. Stock is counted per product, so other
// sizes and colours of the same product already in the cart use it up too.
function maxForLine(items, key, product) {
  const usedByOtherLines = items
    .filter(item => item.id === product.id && item.key !== key)
    .reduce((total, item) => total + item.quantity, 0);
  const stock = product.stockCount ?? Infinity;
  return Math.max(0, Math.min(MAX_PER_LINE, stock - usedByOtherLines));
}

// ── THE REDUCER ───────────────────────────────────────
// One function handles ALL cart state changes
// Pure function: same inputs always give same output
// No side effects inside a reducer

function cartReducer(state, action) {

  switch (action.type) {

    // ── ADD ITEM ──────────────────────────────────────
    case CART_ACTIONS.ADD_ITEM: {

      const { product, size, color, quantity } = action.payload;
      const key = lineKey(product.id, size, color);
      const max = maxForLine(state.items, key, product);

      // Check if this exact product+size+colour is already in cart
      const existingIndex = state.items.findIndex(
        item => item.key === key
      );

      if (existingIndex !== -1) {
        // Item exists — create new array with updated quantity
        const updatedItems = state.items.map((item, index) =>
          index === existingIndex
            ? { ...item, quantity: Math.max(item.quantity, Math.min(max, item.quantity + quantity)) }
            : item
        );

        // Return NEW state object — spread existing state,
        // override only what changed
        return {
          ...state,
          items: updatedItems,
        };
      }

      // Item doesn't exist — add it as new entry
      if (max < 1) return state;

      const newItem = {
        ...product,
        key,
        size,
        color,
        quantity: Math.min(max, quantity),
      };

      return {
        ...state,
        items: [...state.items, newItem],
      };
    }

    // ── REMOVE ITEM ───────────────────────────────────
    case CART_ACTIONS.REMOVE_ITEM: {
      return {
        ...state,
        items: state.items.filter(item => item.key !== action.payload.key),
      };
    }

    // ── UPDATE QUANTITY ───────────────────────────────
    case CART_ACTIONS.UPDATE_QUANTITY: {
      const { key, quantity } = action.payload;

      // If quantity is 0 or less, remove the item entirely
      if (quantity < 1) {
        return {
          ...state,
          items: state.items.filter(item => item.key !== key),
        };
      }

      return {
        ...state,
        items: state.items.map(item =>
          item.key === key
            ? { ...item, quantity: Math.max(1, Math.min(quantity, maxForLine(state.items, key, item))) }
            : item
        ),
      };
    }

    // ── CLEAR CART ────────────────────────────────────
    case CART_ACTIONS.CLEAR: {
      return {
        ...initialState,   // reset to starting state completely
      };
    }

    // ── APPLY DISCOUNT ────────────────────────────────
    case CART_ACTIONS.APPLY_DISCOUNT: {
      const { code, percent } = action.payload;

      return {
        ...state,
        discountCode: code.toUpperCase(),
        discountPercent: percent,
      };
    }

    // ── REMOVE DISCOUNT ───────────────────────────────
    case CART_ACTIONS.REMOVE_DISCOUNT: {
      return {
        ...state,
        discountCode: null,
        discountPercent: 0,
      };
    }

    // ── DEFAULT ───────────────────────────────────────
    // Unknown action — return state unchanged
    // Always required to prevent crashes
    default:
      return state;
  }
}

// ── CREATE CONTEXT ────────────────────────────────────
const CartContext = createContext(null);

// ── PROVIDER ──────────────────────────────────────────
function CartProvider({ children }) {

  // useReducer replaces all our useState calls
  const [state, dispatch] = useReducer(cartReducer, undefined, loadCart);
  const { shippingFee, freeShippingThreshold } = useStore();

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.error('Could not save cart:', err);
    }
  }, [state]);

  // ── ACTION CREATORS ───────────────────────────────
  // These are helper functions that build and dispatch actions.
  // Components call these instead of calling dispatch directly.
  // This is cleaner and hides the action structure from components.

  // Returns how many were actually added, which is less than asked for
  // (possibly 0) once the cart holds all the available stock.
  function addToCart(product, size, { quantity = 1, color = product.colorNames?.[0] } = {}) {
    const key = lineKey(product.id, size, color);
    const inCart = state.items.find(item => item.key === key)?.quantity ?? 0;
    const added = Math.max(0, Math.min(quantity, maxForLine(state.items, key, product) - inCart));

    if (added > 0) {
      track('cart', product.id);
      dispatch({
        type: CART_ACTIONS.ADD_ITEM,
        payload: { product, size, color, quantity: added },
      });
    }
    return added;
  }

  function removeFromCart(key) {
    dispatch({
      type: CART_ACTIONS.REMOVE_ITEM,
      payload: { key },
    });
  }

  function updateQuantity(key, quantity) {
    dispatch({
      type: CART_ACTIONS.UPDATE_QUANTITY,
      payload: { key, quantity },
    });
  }

  function clearCart() {
    dispatch({ type: CART_ACTIONS.CLEAR });
  }

  function applyDiscount(code, percent) {
    dispatch({
      type: CART_ACTIONS.APPLY_DISCOUNT,
      payload: { code, percent },
    });
  }

  function removeDiscount() {
    dispatch({ type: CART_ACTIONS.REMOVE_DISCOUNT });
  }

  // ── DERIVED VALUES ────────────────────────────────
  // Calculated from state — not stored in state
  // Recalculated automatically whenever state changes

  const cartCount = state.items.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const subtotal = state.items.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  // Rounded the same way the order API does, so both show the same total
  const discountAmount = Math.round(subtotal * (state.discountPercent / 100));
  const cartTotal = subtotal - discountAmount;
  // Cash on delivery always pays the fee; paying in advance is free from the threshold
  const getShipping = method =>
    method !== 'cod' && cartTotal >= freeShippingThreshold ? 0 : shippingFee;

  const isInCart = (productId, size) =>
    state.items.some(
      item => item.id === productId && item.size === size
    );

  const canAddMore = item =>
    item.quantity < maxForLine(state.items, item.key, item);

  // ── BROADCAST VALUE ───────────────────────────────
  const value = {
    // State
    cartItems: state.items,
    discountCode: state.discountCode,
    discountPercent: state.discountPercent,

    // Derived
    cartCount,
    subtotal,
    discountAmount,
    cartTotal,
    getShipping,
    freeShippingThreshold,

    // Actions
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    applyDiscount,
    removeDiscount,
    isInCart,
    canAddMore,
  };

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}

// ── CUSTOM HOOK ────────────────────────────────────────
function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used inside CartProvider');
  }
  return context;
}

export { CartProvider, useCart };