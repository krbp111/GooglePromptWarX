import React, { useEffect, useState } from 'react';
import { Business, CartItem, LanguageCode, PortalId, Product, User } from './types';
import { apiRequest, getStoredToken, setStoredToken } from './api/client';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { AuthModal } from './components/AuthModal';
import { LandingPage } from './components/LandingPage';
import { CustomerPortal } from './components/CustomerPortal';
import { BusinessOwnerPortal } from './components/BusinessOwnerPortal';
import { MallManagementPortal } from './components/MallManagementPortal';
import { RouteXPortal } from './components/RouteXPortal';
import { AIMarketingStudio } from './components/AIMarketingStudio';
import { StaffPortal } from './components/StaffPortal';
import { AdminPortal } from './components/AdminPortal';
import { AnalyticsPortal } from './components/AnalyticsPortal';
import { DocsAndPitchPortal } from './components/DocsAndPitchPortal';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';

export function App() {
  const [activePortal, setActivePortal] = useState<PortalId>('landing');
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [user, setUser] = useState<User | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [routexTarget, setRoutexTarget] = useState<{ mallId: number | null; shopId?: number | null }>({
    mallId: null,
    shopId: null,
  });
  const [toast, setToast] = useState('');

  useEffect(() => {
    const token = getStoredToken();
    if (token) {
      apiRequest<{ user: User }>('/api/auth/me')
        .then((res) => {
          setUser(res.user);
          if (res.user.language) setLanguage(res.user.language);
        })
        .catch(() => {
          setStoredToken(null);
        });
    }
  }, []);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  }

  async function handleLanguageChange(lang: LanguageCode) {
    setLanguage(lang);
    if (user) {
      try {
        const res = await apiRequest<{ user: User }>('/api/auth/preferences', {
          method: 'PATCH',
          body: JSON.stringify({ language: lang }),
        });
        setUser(res.user);
      } catch {
        // Keep local language active
      }
    }
  }

  function handleAuthSuccess(loggedInUser: User) {
    setUser(loggedInUser);
    if (loggedInUser.language) setLanguage(loggedInUser.language);
    showToast(`Signed in as ${loggedInUser.name} (${loggedInUser.role.replace('_', ' ')})`);
    // Auto-route to matching portal if currently on landing
    if (activePortal === 'landing') {
      if (loggedInUser.role === 'business_owner') setActivePortal('owner');
      else if (loggedInUser.role === 'mall_admin') setActivePortal('mall');
      else if (loggedInUser.role === 'staff') setActivePortal('staff');
      else if (loggedInUser.role === 'platform_admin') setActivePortal('admin');
      else setActivePortal('customer');
    }
  }

  function handleLogout() {
    setStoredToken(null);
    setUser(null);
    showToast('Signed out.');
  }

  function handleAddToCart(product: Product, business: Business) {
    setCart((prev) => {
      // Single-merchant cart checkout for clean PhonePe verification per merchant
      if (prev.length > 0 && prev[0].business.id !== business.id) {
        showToast(`Switched cart to ${business.name} (single-merchant checkout)`);
        return [{ product, business, qty: 1 }];
      }
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) => (i.product.id === product.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { product, business, qty: 1 }];
    });
    showToast(`Added "${product.name}" to cart.`);
  }

  function handleUpdateCartQty(productId: number, delta: number) {
    setCart((prev) =>
      prev
        .map((i) => (i.product.id === productId ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  }

  function handleNavigateRoutex(mallId: number, shopId?: number) {
    setRoutexTarget({ mallId, shopId: shopId || null });
    setActivePortal('routex');
  }

  const cartCount = cart.reduce((sum, i) => sum + i.qty, 0);

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <Navbar
        activePortal={activePortal}
        onSelectPortal={setActivePortal}
        language={language}
        onChangeLanguage={handleLanguageChange}
        user={user}
        onOpenAuth={() => setAuthOpen(true)}
        onLogout={handleLogout}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-sky-500 text-slate-950 font-bold text-xs shadow-2xl">
          {toast}
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6 md:py-8">
        {activePortal === 'landing' && (
          <LandingPage
            language={language}
            onSelectPortal={setActivePortal}
            onOpenAuth={() => setAuthOpen(true)}
          />
        )}
        {activePortal === 'customer' && (
          <CustomerPortal
            user={user}
            language={language}
            onOpenAuth={() => setAuthOpen(true)}
            onAddToCart={handleAddToCart}
            onNavigateRoutex={handleNavigateRoutex}
          />
        )}
        {activePortal === 'owner' && (
          <BusinessOwnerPortal
            user={user}
            language={language}
            onOpenAuth={() => setAuthOpen(true)}
            onOpenMarketing={() => setActivePortal('marketing')}
            onOpenAnalytics={() => setActivePortal('analytics')}
          />
        )}
        {activePortal === 'mall' && (
          <MallManagementPortal
            user={user}
            onOpenAuth={() => setAuthOpen(true)}
            onNavigateRoutex={handleNavigateRoutex}
          />
        )}
        {activePortal === 'routex' && (
          <RouteXPortal initialMallId={routexTarget.mallId} initialShopId={routexTarget.shopId} />
        )}
        {activePortal === 'marketing' && (
          <AIMarketingStudio user={user} language={language} onOpenAuth={() => setAuthOpen(true)} />
        )}
        {activePortal === 'staff' && (
          <StaffPortal user={user} onOpenAuth={() => setAuthOpen(true)} />
        )}
        {activePortal === 'admin' && (
          <AdminPortal user={user} language={language} onOpenAuth={() => setAuthOpen(true)} />
        )}
        {activePortal === 'analytics' && (
          <AnalyticsPortal user={user} language={language} onOpenAuth={() => setAuthOpen(true)} />
        )}
        {activePortal === 'docs' && <DocsAndPitchPortal />}
      </main>

      <Footer language={language} />

      <AuthModal
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={handleAuthSuccess}
        defaultLanguage={language}
      />

      <CartCheckoutDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        onUpdateQty={handleUpdateCartQty}
        onClearCart={() => setCart([])}
        user={user}
        language={language}
        onOpenAuth={() => setAuthOpen(true)}
        onOrderCompleted={(ord) => showToast(`Order ${ord.order_number} confirmed!`)}
      />
    </div>
  );
}

export default App;
