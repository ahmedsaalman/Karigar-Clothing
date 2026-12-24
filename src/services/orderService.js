import { getRequest, postRequest } from './apiClient';

// ── Place a new order ─────────────────────────────────────────
async function placeOrder({
  cartItems,
  shippingAddress,
  paymentMethod,
  orderNotes,
  discountCode,
}) {
  // Prices and totals are worked out by the server, never sent from the browser
  const items = cartItems.map((item) => ({
    productId: item.id,
    size: item.size,
    color: item.color || '',
    quantity: item.quantity,
  }));

  const data = await postRequest('/orders', {
    items,
    shippingAddress,
    paymentMethod,
    orderNotes,
    discountCode,
  });

  return data.order; // contains orderId, status, etc.
}

// ── Get current user's order history ─────────────────────────
async function getMyOrders() {
  const data = await getRequest('/orders');

  return data.orders;
}

// ── Get single order by ID ────────────────────────────────────
async function getOrderById(orderId) {
  const data = await getRequest(`/orders/${orderId}`);

  return data.order;
}

export { placeOrder, getMyOrders, getOrderById };
