import React, { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import RootLayout from './layouts/RootLayout';
import Toast from './components/Toast';
import Preloader from './components/Preloader';
import { useAuth } from './context/AuthContext';
import { setTracking, track } from './services/track';

function lazyWithRetry(componentImport) {
  return lazy(async () => {
    const pageHasRefreshed = window.sessionStorage.getItem('page-has-refreshed') === 'true';
    try {
      const component = await componentImport();
      window.sessionStorage.removeItem('page-has-refreshed'); // Reset on success
      return component;
    } catch (error) {
      if (!pageHasRefreshed) {
        window.sessionStorage.setItem('page-has-refreshed', 'true');
        window.location.reload();
        return new Promise(() => {}); // Return pending promise while reloading
      }
      throw error;
    }
  });
}

const HomePage = lazyWithRetry(() => import('./pages/HomePage'));
const ProductsPage = lazyWithRetry(() => import('./pages/ProductsPage'));
const ProductDetailPage = lazyWithRetry(() => import('./pages/ProductDetailPage'));
const CartPage = lazyWithRetry(() => import('./pages/CartPage'));
const WishlistPage = lazyWithRetry(() => import('./pages/WishlistPage'));
const AboutPage = lazyWithRetry(() => import('./pages/AboutPage'));
const NotFoundPage = lazyWithRetry(() => import('./pages/NotFoundPage'));
const FaqPage = lazyWithRetry(() => import('./pages/FaqPage'));
const CheckoutPage = lazyWithRetry(() => import('./pages/CheckoutPage'));
const LoginPage = lazyWithRetry(() => import('./pages/LoginPage'));
const SignUpPage = lazyWithRetry(() => import('./pages/SignUpPage'));
const MyOrdersPage = lazyWithRetry(() => import('./pages/MyOrdersPage'));

// The admin panel is only downloaded when someone opens it
const AdminLogin = lazyWithRetry(() => import('./admin/AdminLogin'));
const AdminLayout = lazyWithRetry(() => import('./admin/AdminLayout'));
const Overview = lazyWithRetry(() => import('./admin/Overview'));
const Orders = lazyWithRetry(() => import('./admin/Orders'));
const OrderDetail = lazyWithRetry(() => import('./admin/OrderDetail'));
const Products = lazyWithRetry(() => import('./admin/Products'));
const ProductForm = lazyWithRetry(() => import('./admin/ProductForm'));
const Categories = lazyWithRetry(() => import('./admin/Categories'));
const Customers = lazyWithRetry(() => import('./admin/Customers'));
const CustomerDetail = lazyWithRetry(() => import('./admin/CustomerDetail'));
const Analytics = lazyWithRetry(() => import('./admin/Analytics'));
const Discounts = lazyWithRetry(() => import('./admin/Discounts'));
const Settings = lazyWithRetry(() => import('./admin/Settings'));

function App() {
  const { pathname } = useLocation();
  const { user, isLoading } = useAuth();
  const isAdminArea = /^\/admin(\/|$)/.test(pathname);
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    if (!isLoading) setTracking(!isAdmin);
  }, [isLoading, isAdmin]);
  useEffect(() => {
    if (!isAdminArea) track('page');
  }, [pathname, isAdminArea]);

  return (
    <>
      {!isAdminArea && <Preloader />}
      <Suspense fallback={null}>
      <Routes>
        <Route element={<RootLayout />}>
          <Route index element={<HomePage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route
            path="/products/:productId"
            element={<ProductDetailPage />}
          />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignUpPage />} />
          <Route path="/orders" element={<MyOrdersPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Overview />} />
          <Route path="orders" element={<Orders />} />
          <Route path="orders/:id" element={<OrderDetail />} />
          <Route path="products" element={<Products />} />
          <Route path="products/new" element={<ProductForm />} />
          <Route path="products/:id" element={<ProductForm />} />
          <Route path="categories" element={<Categories />} />
          <Route path="customers" element={<Customers />} />
          <Route path="customers/:id" element={<CustomerDetail />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="discounts" element={<Discounts />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<p>This admin page doesn’t exist.</p>} />
        </Route>
      </Routes>
      </Suspense>
      <Toast />
    </>
  );
}

export default App;