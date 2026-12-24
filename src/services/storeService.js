import { useEffect, useState } from 'react';
import { getRequest } from './apiClient';

// Used until the store settings have loaded
const DEFAULTS = {
  shippingFee: 250, freeShippingThreshold: 5000, supportPhone: '',
  bankName: '', bankAccountTitle: '', bankAccountNumber: '', easypaisaNumber: '',
};

export function useStore() {
  const [store, setStore] = useState(DEFAULTS);
  useEffect(() => {
    getRequest('/store').then((data) => setStore(data.store)).catch(() => {});
  }, []);
  return store;
}
