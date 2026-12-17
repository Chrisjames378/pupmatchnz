import React, { useState } from 'react';
import { CheckCircle2, Minus, Plus, Trash2, X } from 'lucide-react';
import type { CartItem, DeliveryMethod, Order, PaymentMethod } from '../types';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (productId: string, variantId: string, delta: number) => void;
  onRemoveItem: (productId: string, variantId: string) => void;
  onPlaceOrder: (payload: {
    customer: {
      fullName: string;
      email: string;
      phone: string;
      address: string;
      suburb: string;
      postcode: string;
    };
    deliveryMethod: DeliveryMethod;
    paymentMethod: PaymentMethod;
    promoCode: string;
    shelterMealDonation: boolean;
  }) => Promise<Order>;
  onViewOrders: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  onPlaceOrder,
  onViewOrders,
}) => {
  const [step, setStep] = useState<'bag' | 'checkout' | 'confirmed'>('bag');
  const [promoCode, setPromoCode] = useState('');
  const [shelterMealDonation, setShelterMealDonation] = useState(false);
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('nz_courier');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [suburb, setSuburb] = useState('Pukekohe');
  const [postcode, setPostcode] = useState('2120');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, it) => sum + it.priceNzd * it.quantity, 0);
  const normalizedPromo = promoCode.trim().toUpperCase();
  const discount = normalizedPromo === 'PUPMATCH10' ? Math.round(subtotal * 0.1) : 0;
  const netSubtotal = Math.max(0, subtotal - discount);
  const shipping =
    deliveryMethod === 'pukekohe_pickup' ||
    netSubtotal >= 120 ||
    normalizedPromo === 'FRANKLIN' ||
    subtotal === 0
      ? 0
      : 9.5;
  const donation = shelterMealDonation ? 25 : 0;
  const total = Number((netSubtotal + shipping + donation).toFixed(2));

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const order = await onPlaceOrder({
        customer: { fullName, email, phone, address, suburb, postcode },
        deliveryMethod,
        paymentMethod,
        promoCode: normalizedPromo,
        shelterMealDonation,
      });
      setConfirmedOrder(order);
      setStep('confirmed');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit order.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (step === 'confirmed') {
      setStep('bag');
      setConfirmedOrder(null);
    }
    setError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-xs flex justify-end"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <aside className="w-full max-w-md bg-white h-full flex flex-col border-l border-stone-200 shadow-2xl">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-stone-950">
              {step === 'bag'
                ? 'Your Bag'
                : step === 'checkout'
                  ? 'NZ Checkout'
                  : 'Order Confirmed'}
            </h2>
            {step === 'bag' && (
              <p className="text-xs text-stone-500">
                {netSubtotal >= 120
                  ? 'Unlocked free NZ courier delivery'
                  : `Add $${Math.max(0, 120 - netSubtotal)} NZD more for free NZ courier`}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close bag"
            className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {step === 'confirmed' && confirmedOrder ? (
            <div className="space-y-5">
              <div className="p-5 rounded-xl bg-teal-50 border border-teal-200 space-y-2">
                <div className="flex items-center gap-2 text-teal-900 font-semibold text-sm">
                  <CheckCircle2 className="w-5 h-5 text-teal-700" />
                  <span>
                    Order #{confirmedOrder.orderNumber} Confirmed — Preparing Dispatch
                  </span>
                </div>
                <p className="text-xs text-teal-800">
                  Confirmation prepared for {confirmedOrder.customer.email}.{' '}
                  {confirmedOrder.deliveryMethod === 'pukekohe_pickup'
                    ? 'Ready for same-day pickup in Pukekohe.'
                    : `Shipping to ${confirmedOrder.customer.suburb} (${confirmedOrder.customer.postcode}).`}
                </p>
              </div>

              <div className="border border-stone-200 rounded-xl p-4 space-y-2 text-xs">
                <h3 className="font-semibold text-stone-900 text-sm">Receipt Summary</h3>
                {confirmedOrder.items.map((item) => (
                  <div
                    key={`${item.productId}-${item.variantId}`}
                    className="flex justify-between py-1 border-b border-stone-100"
                  >
                    <span className="text-stone-700">
                      {item.quantity}× {item.name} ({item.variantLabel})
                    </span>
                    <span className="font-mono tabular-nums font-medium">
                      ${item.lineTotalNzd}
                    </span>
                  </div>
                ))}
                {confirmedOrder.shelterMealDonation && (
                  <div className="flex justify-between py-1 border-b border-stone-100 text-teal-800">
                    <span>SPCA Rescue Meal Pack</span>
                    <span className="font-mono tabular-nums">$25</span>
                  </div>
                )}
                {confirmedOrder.discountNzd > 0 && (
                  <div className="flex justify-between py-1 text-teal-800">
                    <span>Promo ({confirmedOrder.promoCode})</span>
                    <span className="font-mono tabular-nums">-${confirmedOrder.discountNzd}</span>
                  </div>
                )}
                <div className="flex justify-between py-1 text-stone-600">
                  <span>Shipping</span>
                  <span className="font-mono tabular-nums">
                    {confirmedOrder.shippingNzd === 0 ? 'Free' : `$${confirmedOrder.shippingNzd}`}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-stone-200 text-sm font-semibold text-stone-950">
                  <span>Total Paid</span>
                  <span className="font-mono tabular-nums">${confirmedOrder.totalNzd} NZD</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  handleClose();
                  onViewOrders();
                }}
                className="w-full py-3 rounded-lg bg-teal-900 hover:bg-teal-950 text-white text-sm font-medium cursor-pointer"
              >
                Track Order in Orders Tab
              </button>
            </div>
          ) : step === 'bag' ? (
            <>
              {items.length === 0 && !shelterMealDonation ? (
                <div className="py-12 text-center space-y-2">
                  <p className="text-sm text-stone-600">Your shopping bag is currently empty.</p>
                  <p className="text-xs text-stone-500">
                    Add a First-Week Adoption Starter Bundle or cozy harness to get ready.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {items.map((item) => (
                    <div
                      key={`${item.productId}-${item.variantId}`}
                      className="flex gap-3 pb-4 border-b border-stone-100"
                    >
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="w-20 h-16 rounded-lg object-cover bg-stone-100 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-semibold text-stone-900 truncate">
                              {item.name}
                            </h3>
                            <p className="text-xs text-stone-500">{item.variantLabel}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.productId, item.variantId)}
                            aria-label={`Remove ${item.name}`}
                            className="text-stone-400 hover:text-rose-700 p-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center justify-between mt-2">
                          <div className="inline-flex items-center border border-stone-200 rounded-md">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.productId, item.variantId, -1)}
                              className="p-1.5 text-stone-600 hover:text-stone-950 cursor-pointer"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2.5 text-xs font-mono tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.productId, item.variantId, 1)}
                              className="p-1.5 text-stone-600 hover:text-stone-950 cursor-pointer"
                              aria-label="Increase quantity"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <span className="font-mono text-xs font-semibold text-stone-900 tabular-nums">
                            ${item.priceNzd * item.quantity} NZD
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Optional Rescue Donation Add-On */}
              <label className="flex items-start gap-3 p-3.5 rounded-xl bg-stone-50 border border-stone-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={shelterMealDonation}
                  onChange={(e) => setShelterMealDonation(e.target.checked)}
                  className="mt-0.5 rounded text-teal-900"
                />
                <div className="text-xs">
                  <span className="font-semibold text-stone-900 block">
                    Sponsor a Shelter Meal Pack (+$25 NZD)
                  </span>
                  <span className="text-stone-600">
                    Funds warm meals &amp; blankets at SPCA Auckland and SPCA Waikato.
                  </span>
                </div>
              </label>

              {/* Promo Code */}
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-stone-700">
                  Promo Code (try <span className="font-mono">PUPMATCH10</span>)
                </label>
                <input
                  type="text"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  placeholder="Enter code..."
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm uppercase font-mono"
                />
              </div>
            </>
          ) : (
            <form id="checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 text-xs">
                  {error}
                </div>
              )}

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-stone-800">
                  Delivery Method
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDeliveryMethod('nz_courier')}
                    className={`p-2.5 rounded-lg border text-left text-xs cursor-pointer ${
                      deliveryMethod === 'nz_courier'
                        ? 'border-teal-900 bg-teal-50 text-teal-950 font-semibold'
                        : 'border-stone-200 text-stone-700'
                    }`}
                  >
                    NZ Courier
                    <span className="block text-[11px] font-normal text-stone-500">
                      {shipping === 0 ? 'Free' : '$9.50 NZD'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryMethod('pukekohe_pickup')}
                    className={`p-2.5 rounded-lg border text-left text-xs cursor-pointer ${
                      deliveryMethod === 'pukekohe_pickup'
                        ? 'border-teal-900 bg-teal-50 text-teal-950 font-semibold'
                        : 'border-stone-200 text-stone-700'
                    }`}
                  >
                    Pukekohe Pickup
                    <span className="block text-[11px] font-normal text-stone-500">Free · Same Day</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email Address"
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm"
                  />
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="NZ Phone"
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm"
                  />
                </div>
                {deliveryMethod === 'nz_courier' && (
                  <>
                    <input
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Street Address"
                      className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        required
                        value={suburb}
                        onChange={(e) => setSuburb(e.target.value)}
                        placeholder="Suburb / Town"
                        className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm"
                      />
                      <input
                        required
                        value={postcode}
                        onChange={(e) => setPostcode(e.target.value)}
                        placeholder="Postcode"
                        className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm font-mono"
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-stone-800">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm bg-white"
                >
                  <option value="card">Card (Visa / Mastercard)</option>
                  <option value="bank_transfer">NZ Bank Transfer (Poli / Account2Account)</option>
                  <option value="pickup_cash">Pay on Pickup (Pukekohe Hub)</option>
                </select>
              </div>
            </form>
          )}
        </div>

        {/* Drawer Footer */}
        {step !== 'confirmed' && (items.length > 0 || shelterMealDonation) && (
          <div className="p-6 border-t border-stone-200 bg-stone-50 space-y-3">
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-stone-600">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">${subtotal} NZD</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-teal-800 font-medium">
                  <span>Discount (10%)</span>
                  <span className="font-mono tabular-nums">-${discount} NZD</span>
                </div>
              )}
              {donation > 0 && (
                <div className="flex justify-between text-stone-700">
                  <span>Shelter Meal Pack</span>
                  <span className="font-mono tabular-nums">${donation} NZD</span>
                </div>
              )}
              <div className="flex justify-between text-stone-600">
                <span>Delivery</span>
                <span className="font-mono tabular-nums">
                  {shipping === 0 ? 'Free' : `$${shipping} NZD`}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-stone-200 text-sm font-semibold text-stone-950">
                <span>Total</span>
                <span className="font-mono tabular-nums">${total} NZD</span>
              </div>
            </div>

            {step === 'bag' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full py-3 rounded-lg bg-teal-900 hover:bg-teal-950 text-white text-sm font-medium transition-colors cursor-pointer"
              >
                Proceed to Checkout
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('bag')}
                  className="px-4 py-3 rounded-lg border border-stone-300 text-sm font-medium text-stone-700 cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting}
                  className="flex-1 py-3 rounded-lg bg-teal-900 hover:bg-teal-950 disabled:bg-stone-400 text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  {submitting ? 'Confirming Order...' : `Confirm Order · $${total} NZD`}
                </button>
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
};
