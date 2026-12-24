// src/config/payment.js
// The ways to pay, used by checkout, the order pages and the admin panel.

import { BRAND } from './brand';

export const PAYMENT_METHODS = {
  cod: 'Cash on delivery',
  bank: 'Bank transfer',
  easypaisa: 'EasyPaisa',
  jazzcash: 'JazzCash',
};

// Shown until the admin adds the bank account number in Settings
export const BANK_PLACEHOLDER = 'XXXXX';

// The account the money goes to. EasyPaisa and JazzCash share one number.
export function getPayTo(method, store) {
  if (method === 'cod') return '';
  if (method === 'bank') return store.bankAccountNumber || BANK_PLACEHOLDER;
  return store.easypaisaNumber || BRAND.phone;
}
