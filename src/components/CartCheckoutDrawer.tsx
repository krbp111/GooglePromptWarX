import React, { useState } from 'react';
import { X, ShoppingBag, ShieldCheck, CheckCircle2, AlertCircle, Lock, Trash2 } from 'lucide-react';
import { CartItem, LanguageCode, Order, User } from '../types';
import { apiRequest } from '../api/client';
import { formatCurrency, translate } from '../i18n/translations';

interface CartCheckoutDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  onUpdateQty: (productId: number, delta: number) => void;
  onClearCart: () => void;
  user: User | null;
  language: LanguageCode;
  onOpenAuth: () => void;
  onOrderCompleted: (order: Order) => void;
}

export const CartCheckoutDrawer: React.FC<CartCheckoutDrawerProps> = ({
  isOpen,
  onClose,
  cart,
  onUpdateQty,
  onClearCart,
  user,
  language,
  onOpenAuth,
  onOrderCompleted,
}) => {
  const [promoCode, setPromoCode] = useState('');
  const [deliveryInfo, setDeliveryInfo] = useState('In-Store / Mall Pickup');
  const [paymentMethod, setPaymentMethod] = useState<'PHONEPE_DEMO' | 'UPI_DEMO'>('PHONEPE_DEMO');
  const [step, setStep] = useState<'cart' | 'gateway' | 'receipt'>('cart');
  const [pendingOrder, setPendingOrder] = useState<Order | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const activeBusiness = cart[0]?.business || null;
  const subtotal = cart.reduce((sum, item) => {
    const unit = item.product.price * (1 - (item.product.discount_percent || 0) / 100);
    return sum + unit * item.qty;
  }, 0);

  async function handleInitiateCheckout() {
    if (!user) return onOpenAuth();
    if (!activeBusiness || cart.length === 0) return;
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<{ order: Order }>('/api/orders/checkout', {
        method: 'POST',
        body: JSON.stringify({
          business_id: activeBusiness.id,
          items: cart.map((c) => ({ productId: c.product.id, qty: c.qty })),
          promo_code: promoCode.trim(),
          delivery_info: deliveryInfo,
          payment_method: paymentMethod,
        }),
      });
      setPendingOrder(res.order);
      setStep('gateway');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSimulatePhonePe(outcome: 'SUCCESS' | 'FAILED') {
    if (!pendingOrder) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ verified: boolean; order: Order }>('/api/payments/phonepe/verify-demo', {
        method: 'POST',
        body: JSON.stringify({ order_id: pendingOrder.id, outcome }),
      });
      setPendingOrder(res.order);
      if (res.verified) {
        onClearCart();
        onOrderCompleted(res.order);
        setStep('receipt');
      } else {
        setError('Simulated payment failed. Order remains unpaid — you may retry payment safely.');
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function resetAndClose() {
    setStep('cart');
    setError('');
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex justify-end">
      <div className="w-full max-w-lg bg-slate-900 border-l border-slate-800 h-full flex flex-col shadow-2xl">
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-emerald-400" />
              <h2 className="font-display font-bold text-white text-base">{translate(language, 'checkoutTitle')}</h2>
            </div>
            <p className="text-[11px] text-amber-300 mt-0.5">
              DEMO MODE — Simulated PhonePe Payment Gateway (No real transaction)
            </p>
          </div>
          <button onClick={resetAndClose} className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {error && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {step === 'cart' && (
            <>
              {cart.length === 0 ? (
                <div className="text-center py-12 text-slate-400 text-sm">
                  Your cart is empty. Browse shops in the Customer Portal to add products or services.
                </div>
              ) : (
                <>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs flex items-center justify-between">
                    <span>
                      Merchant: <strong className="text-white">{activeBusiness?.name}</strong>
                    </span>
                    <button onClick={onClearCart} className="text-rose-400 flex items-center gap-1 cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" /> Clear
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {cart.map((item) => {
                      const unit = item.product.price * (1 - (item.product.discount_percent || 0) / 100);
                      return (
                        <div key={item.product.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3">
                          <div>
                            <div className="text-xs font-bold text-white">{item.product.name}</div>
                            <div className="text-[11px] text-slate-400">
                              {formatCurrency(unit, language)} × {item.qty}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => onUpdateQty(item.product.id, -1)}
                              className="w-6 h-6 rounded bg-slate-800 text-white text-xs font-bold cursor-pointer"
                            >
                              -
                            </button>
                            <span className="text-xs font-bold text-white w-4 text-center">{item.qty}</span>
                            <button
                              onClick={() => onUpdateQty(item.product.id, 1)}
                              className="w-6 h-6 rounded bg-slate-800 text-white text-xs font-bold cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="space-y-3 pt-2 border-t border-slate-800">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Apply Merchant Promo Code (e.g. WELCOME10, STYLE15, TECH10)</label>
                      <input
                        value={promoCode}
                        onChange={(e) => setPromoCode(e.target.value)}
                        placeholder="Enter promo code"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white uppercase"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Delivery / Pickup Details</label>
                      <input
                        value={deliveryInfo}
                        onChange={(e) => setDeliveryInfo(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Payment Method</label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('PHONEPE_DEMO')}
                          className={`p-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                            paymentMethod === 'PHONEPE_DEMO'
                              ? 'bg-purple-600/25 border-purple-400 text-purple-200'
                              : 'bg-slate-950 border-slate-800 text-slate-400'
                          }`}
                        >
                          PhonePe PG (Demo)
                        </button>
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('UPI_DEMO')}
                          className={`p-2.5 rounded-xl border text-xs font-bold cursor-pointer ${
                            paymentMethod === 'UPI_DEMO'
                              ? 'bg-sky-600/25 border-sky-400 text-sky-200'
                              : 'bg-slate-950 border-slate-800 text-slate-400'
                          }`}
                        >
                          UPI Intent (Demo)
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-1.5 text-xs">
                    <div className="flex justify-between text-slate-400">
                      <span>Estimated Subtotal</span>
                      <span>{formatCurrency(subtotal, language)}</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>5% GST (Calculated & verified on server)</span>
                      <span>~{formatCurrency(subtotal * 0.05, language)}</span>
                    </div>
                    <div className="flex justify-between text-white font-bold text-sm pt-1 border-t border-slate-800">
                      <span>Estimated Total</span>
                      <span>{formatCurrency(subtotal * 1.05, language)}</span>
                    </div>
                  </div>

                  <button
                    disabled={loading}
                    onClick={handleInitiateCheckout}
                    className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm cursor-pointer disabled:opacity-50"
                  >
                    {loading ? 'Creating Verified Order...' : 'Proceed to PhonePe Demo Checkout'}
                  </button>
                </>
              )}
            </>
          )}

          {step === 'gateway' && pendingOrder && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-purple-950/40 border border-purple-500/40 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-purple-300 uppercase tracking-wider">
                    DEMO MODE • Simulated PhonePe Checkout
                  </span>
                  <Lock className="w-4 h-4 text-purple-300" />
                </div>
                <div className="text-2xl font-extrabold text-white">
                  {formatCurrency(pendingOrder.total_amount, language)}
                </div>
                <div className="text-xs text-slate-300">
                  Order: <span className="font-mono">{pendingOrder.order_number}</span>
                  {pendingOrder.promo_code && (
                    <span className="ml-2 text-emerald-400">
                      (Saved {formatCurrency(pendingOrder.discount_amount, language)} with {pendingOrder.promo_code})
                    </span>
                  )}
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-[11px] text-slate-400 space-y-1">
                <div className="font-bold text-slate-200 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Backend Security & PhonePe Architecture
                </div>
                <p>• Totals, discounts, and taxes computed exclusively on server.</p>
                <p>• SHA256 X-VERIFY checksum generated server-side; merchant secrets never sent to browser.</p>
                <p>• No UPI PINs or credentials stored anywhere.</p>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                <button
                  disabled={loading}
                  onClick={() => handleSimulatePhonePe('SUCCESS')}
                  className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm cursor-pointer"
                >
                  Simulate PhonePe Payment SUCCESS
                </button>
                <button
                  disabled={loading}
                  onClick={() => handleSimulatePhonePe('FAILED')}
                  className="w-full py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 font-semibold text-xs cursor-pointer"
                >
                  Simulate Payment FAILURE (Test Recovery)
                </button>
              </div>
            </div>
          )}

          {step === 'receipt' && pendingOrder && (
            <div className="space-y-4 text-center py-4">
              <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
              <h3 className="font-display text-xl font-bold text-white">Order Confirmed! (DEMO MODE)</h3>
              <p className="text-xs text-slate-300">
                Server verified payment status <strong>PAID</strong> with Transaction Ref{' '}
                <code className="text-sky-300">{pendingOrder.transaction_ref}</code>.
              </p>
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-left text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-400">Order Number</span>
                  <span className="font-mono font-bold text-white">{pendingOrder.order_number}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Total Paid</span>
                  <span className="font-bold text-emerald-400">{formatCurrency(pendingOrder.total_amount, language)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Delivery / Pickup</span>
                  <span className="text-slate-200">{pendingOrder.delivery_info}</span>
                </div>
              </div>
              <button
                onClick={resetAndClose}
                className="w-full py-2.5 rounded-xl bg-sky-500 text-slate-950 font-bold text-sm cursor-pointer"
              >
                Done
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
