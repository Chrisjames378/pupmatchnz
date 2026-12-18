import React, { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  CreditCard,
  Lock,
  Minus,
  Plus,
  Printer,
  ShoppingBag,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import {
  FREE_COURIER_THRESHOLD_NZD,
  SHELTER_MEAL_PACK_NZD,
  useCart,
} from '../context/CartContext';
import type { DeliveryMethod, Order, PaymentMethod } from '../types';

interface CartDrawerProps {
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
  onContinueShopping?: () => void;
}

interface CardPaymentSummary {
  brand: string;
  last4: string;
}

function detectCardBrand(digits: string): string {
  if (digits.startsWith('4')) return 'Visa';
  if (/^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d{2}|27[01]\d|2720)/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'Amex';
  return 'Card';
}

function formatCardNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatExpiry(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function passesLuhn(digits: string): boolean {
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = Number(digits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

function validateCardDetails(params: {
  cardHolder: string;
  cardNumber: string;
  cardExpiry: string;
  cardCvc: string;
}): string | null {
  if (params.cardHolder.trim().length < 2) {
    return 'Enter the cardholder name shown on the card.';
  }
  const digits = params.cardNumber.replace(/\D/g, '');
  if (digits.length < 15 || digits.length > 16 || !passesLuhn(digits)) {
    return 'Enter a valid 15 or 16-digit card number (or click Use Test Card).';
  }
  const expiryMatch = params.cardExpiry.match(/^(\d{2})\/(\d{2})$/);
  if (!expiryMatch) {
    return 'Enter card expiry in MM/YY format.';
  }
  const month = Number(expiryMatch[1]);
  const year = 2000 + Number(expiryMatch[2]);
  if (month < 1 || month > 12) {
    return 'Card expiry month must be between 01 and 12.';
  }
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();
  if (year < currentYear || (year === currentYear && month < currentMonth)) {
    return 'This card expiry date is in the past.';
  }
  const cvcDigits = params.cardCvc.replace(/\D/g, '');
  if (cvcDigits.length < 3 || cvcDigits.length > 4) {
    return 'Enter a valid 3 or 4-digit security code (CVC).';
  }
  return null;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  onPlaceOrder,
  onViewOrders,
  onContinueShopping,
}) => {
  const {
    items,
    bagOpen,
    closeBag,
    promoCode,
    appliedPromo,
    shelterMealDonation,
    deliveryMethod,
    setPromoCode,
    setShelterMealDonation,
    setDeliveryMethod,
    updateQty,
    removeItem,
    clearBag,
    getVariantStock,
    subtotalNzd,
    discountNzd,
    shippingNzd,
    donationNzd,
    totalNzd,
    freeShippingRemainingNzd,
    freeShippingProgressPct,
  } = useCart();

  const [step, setStep] = useState<'bag' | 'checkout' | 'confirmed'>('bag');
  const [promoDraft, setPromoDraft] = useState(promoCode);
  const [promoMessage, setPromoMessage] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [suburb, setSuburb] = useState('Pukekohe');
  const [postcode, setPostcode] = useState('2120');

  // Simulated Stripe card inputs (never persisted or sent to backend/Firestore)
  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitStage, setSubmitStage] = useState<'idle' | 'authorising' | 'confirming'>('idle');
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [confirmedCardSummary, setConfirmedCardSummary] = useState<CardPaymentSummary | null>(null);

  useEffect(() => {
    setPromoDraft(promoCode);
  }, [promoCode]);

  const handleClose = () => {
    if (step === 'confirmed') {
      setStep('bag');
      setConfirmedOrder(null);
      setConfirmedCardSummary(null);
    }
    setError('');
    setSubmitStage('idle');
    closeBag();
  };

  useEffect(() => {
    if (!bagOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!bagOpen) return null;

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const code = promoDraft.trim().toUpperCase();
    setPromoCode(code);
    if (!code) {
      setPromoMessage('');
      return;
    }
    if (code === 'PUPMATCH10') {
      setPromoMessage('10% family starter discount applied.');
    } else if (code === 'FRANKLIN') {
      setPromoMessage('Free NZ courier shipping unlocked.');
    } else {
      setPromoMessage('Code saved. Valid codes: PUPMATCH10 or FRANKLIN.');
    }
  };

  const handleUseTestCard = () => {
    setCardHolder(fullName.trim() || 'Aroha Patel');
    setCardNumber('4242 4242 4242 4242');
    setCardExpiry('12/28');
    setCardCvc('424');
    setError('');
  };

  const cardDigits = cardNumber.replace(/\D/g, '');
  const cardBrand = cardDigits.length > 0 ? detectCardBrand(cardDigits) : 'Visa / Mastercard';

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    let cardSummary: CardPaymentSummary | null = null;
    if (paymentMethod === 'card') {
      const cardErr = validateCardDetails({
        cardHolder,
        cardNumber,
        cardExpiry,
        cardCvc,
      });
      if (cardErr) {
        setError(cardErr);
        return;
      }
      cardSummary = {
        brand: detectCardBrand(cardDigits),
        last4: cardDigits.slice(-4),
      };
    }

    setSubmitting(true);
    try {
      if (paymentMethod === 'card') {
        setSubmitStage('authorising');
        await new Promise((resolve) => setTimeout(resolve, 650));
      }
      setSubmitStage('confirming');

      const order = await onPlaceOrder({
        customer: { fullName, email, phone, address, suburb, postcode },
        deliveryMethod,
        paymentMethod,
        promoCode: appliedPromo,
        shelterMealDonation,
      });

      setConfirmedCardSummary(cardSummary);
      setConfirmedOrder(order);
      setCardNumber('');
      setCardExpiry('');
      setCardCvc('');
      setStep('confirmed');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit order.');
    } finally {
      setSubmitting(false);
      setSubmitStage('idle');
    }
  };

  const clearCardInputsAndReset = () => {
    clearBag();
    setPromoDraft('');
    setPromoMessage('');
  };

  const paymentLabel =
    confirmedOrder?.paymentMethod === 'card'
      ? confirmedCardSummary
        ? `${confirmedCardSummary.brand} ending in ${confirmedCardSummary.last4} (Simulated Stripe)`
        : 'Card (Simulated Stripe)'
      : confirmedOrder?.paymentMethod === 'bank_transfer'
        ? 'NZ Bank Transfer (Ref: PupMatch NZ)'
        : 'Pay on Pickup (Pukekohe Hub)';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag and checkout"
      className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-xs flex justify-end print-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) handleClose();
      }}
    >
      <aside className="w-full max-w-md bg-white h-full flex flex-col border-l border-stone-200 shadow-2xl print-only-area">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-stone-200 space-y-2.5 no-print">
          <div className="flex items-center justify-between gap-3">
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
                  {freeShippingRemainingNzd === 0 && subtotalNzd > 0
                    ? 'Unlocked free NZ courier delivery'
                    : `Add $${freeShippingRemainingNzd} NZD more for free NZ courier`}
                </p>
              )}
              {step === 'checkout' && (
                <p className="text-xs text-stone-500">
                  Step 2 of 2 · Delivery details &amp; payment
                </p>
              )}
            </div>

            <div className="flex items-center gap-2">
              {step === 'bag' && items.length > 0 && (
                <button
                  type="button"
                  onClick={clearCardInputsAndReset}
                  className="text-xs font-medium text-stone-500 hover:text-rose-700 px-2 py-1 rounded transition-colors cursor-pointer"
                >
                  Clear bag
                </button>
              )}
              <button
                type="button"
                onClick={handleClose}
                disabled={submitting}
                aria-label="Close bag"
                className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 disabled:opacity-50 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {step === 'bag' && items.length > 0 && (
            <div className="w-full h-1.5 bg-stone-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-teal-900 transition-transform duration-200 origin-left"
                style={{
                  transform: `scaleX(${Math.max(0.03, freeShippingProgressPct / 100)})`,
                }}
              />
            </div>
          )}
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {step === 'confirmed' && confirmedOrder ? (
            <div className="space-y-5">
              <div className="p-5 rounded-xl bg-teal-50 border border-teal-200 space-y-2">
                <div className="flex items-center gap-2 text-teal-900 font-semibold text-sm">
                  <CheckCircle2 className="w-5 h-5 text-teal-700 shrink-0" />
                  <span>
                    Order #{confirmedOrder.orderNumber} Confirmed — Preparing Dispatch
                  </span>
                </div>
                <p className="text-xs text-teal-800 leading-relaxed">
                  Receipt prepared for {confirmedOrder.customer.email}.{' '}
                  {confirmedOrder.deliveryMethod === 'pukekohe_pickup'
                    ? 'Ready for same-day pickup at 18 King St, Pukekohe.'
                    : `Shipping to ${confirmedOrder.customer.address}, ${confirmedOrder.customer.suburb} (${confirmedOrder.customer.postcode}).`}
                </p>
                <p className="text-xs text-teal-900 font-medium pt-1">
                  Payment: {paymentLabel}
                </p>
              </div>

              <div className="border border-stone-200 rounded-xl p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between pb-1">
                  <h3 className="font-semibold text-stone-900 text-sm">Receipt Summary</h3>
                  <span className="font-mono text-[11px] text-stone-500">
                    #{confirmedOrder.orderNumber}
                  </span>
                </div>
                {confirmedOrder.items.map((item) => (
                  <div
                    key={`${item.productId}-${item.variantId}`}
                    className="flex justify-between py-1 border-b border-stone-100 gap-3"
                  >
                    <span className="text-stone-700">
                      {item.quantity}× {item.name} ({item.variantLabel})
                    </span>
                    <span className="font-mono tabular-nums font-medium shrink-0">
                      ${item.lineTotalNzd}
                    </span>
                  </div>
                ))}
                {confirmedOrder.shelterMealDonation && (
                  <div className="flex justify-between py-1 border-b border-stone-100 text-teal-800">
                    <span>SPCA Rescue Meal Pack</span>
                    <span className="font-mono tabular-nums">${SHELTER_MEAL_PACK_NZD}</span>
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
                  <span>Total</span>
                  <span className="font-mono tabular-nums">${confirmedOrder.totalNzd} NZD</span>
                </div>
              </div>

              <div className="space-y-2.5 no-print">
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    onViewOrders();
                  }}
                  className="w-full py-3 rounded-lg bg-teal-900 hover:bg-teal-950 text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  Track Order in Orders Tab
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg border border-stone-200 hover:border-stone-300 text-stone-800 text-xs font-medium cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Receipt</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleClose();
                      onContinueShopping?.();
                    }}
                    className="py-2.5 rounded-lg border border-stone-200 hover:border-stone-300 text-stone-800 text-xs font-medium cursor-pointer"
                  >
                    Continue Shopping
                  </button>
                </div>
              </div>
            </div>
          ) : step === 'bag' ? (
            <>
              {items.length === 0 && !shelterMealDonation ? (
                <div className="py-12 text-center space-y-4">
                  <div className="w-11 h-11 rounded-full bg-stone-100 text-stone-500 flex items-center justify-center mx-auto">
                    <ShoppingBag className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-stone-800">
                      Your shopping bag is empty
                    </p>
                    <p className="text-xs text-stone-500 max-w-xs mx-auto leading-relaxed">
                      Add a First-Week Adoption Starter Bundle or cozy Pounamu harness to prepare
                      for pickup day.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      handleClose();
                      onContinueShopping?.();
                    }}
                    className="px-4 py-2.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-medium transition-colors cursor-pointer"
                  >
                    Continue Shopping
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {items.map((item) => {
                    const liveStock = getVariantStock(item.productId, item.variantId);
                    const atMaxStock = liveStock !== null && item.quantity >= liveStock;

                    return (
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
                            <div className="min-w-0">
                              <h3 className="text-sm font-semibold text-stone-900 truncate">
                                {item.name}
                              </h3>
                              <p className="text-xs text-stone-500">
                                {item.variantLabel} · ${item.priceNzd} each
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeItem(item.productId, item.variantId)}
                              aria-label={`Remove ${item.name}`}
                              className="text-stone-400 hover:text-rose-700 p-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="flex items-center justify-between mt-2.5">
                            <div className="flex items-center gap-2">
                              <div className="inline-flex items-center border border-stone-200 rounded-md">
                                <button
                                  type="button"
                                  onClick={() => updateQty(item.productId, item.variantId, -1)}
                                  className="p-1.5 text-stone-600 hover:text-stone-950 cursor-pointer"
                                  aria-label={`Decrease quantity for ${item.name}`}
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="px-2.5 text-xs font-mono tabular-nums">
                                  {item.quantity}
                                </span>
                                <button
                                  type="button"
                                  disabled={atMaxStock}
                                  onClick={() => updateQty(item.productId, item.variantId, 1)}
                                  className="p-1.5 text-stone-600 hover:text-stone-950 disabled:opacity-40 cursor-pointer"
                                  aria-label={`Increase quantity for ${item.name}`}
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                              {atMaxStock && (
                                <span className="text-[11px] text-stone-500">Max stock</span>
                              )}
                            </div>

                            <span className="font-mono text-xs font-semibold text-stone-900 tabular-nums">
                              ${item.priceNzd * item.quantity} NZD
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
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
                    Sponsor a Shelter Meal Pack (+${SHELTER_MEAL_PACK_NZD} NZD)
                  </span>
                  <span className="text-stone-600">
                    Funds warm meals &amp; blankets at SPCA Auckland and SPCA Waikato.
                  </span>
                </div>
              </label>

              {/* Promo Code */}
              <form onSubmit={handleApplyPromo} className="space-y-1.5">
                <label className="block text-xs font-medium text-stone-700">
                  Promo Code (try <span className="font-mono">PUPMATCH10</span> or{' '}
                  <span className="font-mono">FRANKLIN</span>)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoDraft}
                    onChange={(e) => setPromoDraft(e.target.value)}
                    placeholder="Enter code..."
                    className="flex-1 px-3 py-2 rounded-lg border border-stone-200 text-sm uppercase font-mono focus:outline-none focus:border-teal-800"
                  />
                  {appliedPromo && promoDraft.trim().toUpperCase() === appliedPromo ? (
                    <button
                      type="button"
                      onClick={() => {
                        setPromoDraft('');
                        setPromoCode('');
                        setPromoMessage('');
                      }}
                      className="px-3.5 py-2 rounded-lg border border-stone-200 text-xs font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
                    >
                      Remove
                    </button>
                  ) : (
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-medium cursor-pointer"
                    >
                      Apply
                    </button>
                  )}
                </div>
                {promoMessage && (
                  <p
                    className={`text-xs ${
                      appliedPromo === 'PUPMATCH10' || appliedPromo === 'FRANKLIN'
                        ? 'text-teal-800 font-medium'
                        : 'text-stone-500'
                    }`}
                  >
                    {promoMessage}
                  </p>
                )}
              </form>
            </>
          ) : (
            <form id="checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-5">
              {error && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 text-xs leading-relaxed">
                  {error}
                </div>
              )}

              {/* Delivery Method */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-stone-800">
                  Delivery Method
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDeliveryMethod('nz_courier')}
                    className={`p-2.5 rounded-lg border text-left text-xs transition-colors cursor-pointer ${
                      deliveryMethod === 'nz_courier'
                        ? 'border-teal-900 bg-teal-50 text-teal-950 font-semibold'
                        : 'border-stone-200 text-stone-700 hover:border-stone-300'
                    }`}
                  >
                    NZ Courier
                    <span className="block text-[11px] font-normal text-stone-500">
                      {subtotalNzd - discountNzd >= FREE_COURIER_THRESHOLD_NZD ||
                      appliedPromo === 'FRANKLIN'
                        ? 'Free (1–2 days)'
                        : '$9.50 NZD'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryMethod('pukekohe_pickup')}
                    className={`p-2.5 rounded-lg border text-left text-xs transition-colors cursor-pointer ${
                      deliveryMethod === 'pukekohe_pickup'
                        ? 'border-teal-900 bg-teal-50 text-teal-950 font-semibold'
                        : 'border-stone-200 text-stone-700 hover:border-stone-300'
                    }`}
                  >
                    Pukekohe Pickup
                    <span className="block text-[11px] font-normal text-stone-500">
                      Free · Same Day
                    </span>
                  </button>
                </div>
              </div>

              {/* Contact & Address */}
              <div className="space-y-2.5">
                <label className="block text-xs font-semibold text-stone-800">
                  Contact &amp; Delivery Details
                </label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Full Name"
                  autoComplete="name"
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm focus:outline-none focus:border-teal-800"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email Address"
                    autoComplete="email"
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm focus:outline-none focus:border-teal-800"
                  />
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="NZ Phone (e.g. 021...)"
                    autoComplete="tel"
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm focus:outline-none focus:border-teal-800"
                  />
                </div>
                {deliveryMethod === 'nz_courier' && (
                  <>
                    <input
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Street Address"
                      autoComplete="street-address"
                      className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm focus:outline-none focus:border-teal-800"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        required
                        value={suburb}
                        onChange={(e) => setSuburb(e.target.value)}
                        placeholder="Suburb / Town"
                        className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm focus:outline-none focus:border-teal-800"
                      />
                      <input
                        required
                        value={postcode}
                        onChange={(e) => setPostcode(e.target.value)}
                        placeholder="Postcode"
                        className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm font-mono focus:outline-none focus:border-teal-800"
                      />
                    </div>
                  </>
                )}
              </div>

              {/* Payment Method Selector + Mock Stripe Card Form */}
              <div className="space-y-3">
                <label className="block text-xs font-semibold text-stone-800">
                  Payment Method
                </label>

                <div className="grid grid-cols-3 gap-1.5 p-1 bg-stone-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMethod('card');
                      setError('');
                    }}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      paymentMethod === 'card'
                        ? 'bg-white text-stone-950 shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>Card</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMethod('bank_transfer');
                      setError('');
                    }}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      paymentMethod === 'bank_transfer'
                        ? 'bg-white text-stone-950 shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Bank</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMethod('pickup_cash');
                      setError('');
                    }}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      paymentMethod === 'pickup_cash'
                        ? 'bg-white text-stone-950 shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    <Store className="w-3.5 h-3.5" />
                    <span>Pickup</span>
                  </button>
                </div>

                {paymentMethod === 'card' && (
                  <div className="p-4 rounded-xl border border-stone-200 bg-stone-50/70 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-medium text-stone-800">
                        <Lock className="w-3.5 h-3.5 text-teal-800" />
                        <span>Stripe Test Card Checkout</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleUseTestCard}
                        className="text-xs font-medium text-teal-900 hover:text-teal-950 underline cursor-pointer whitespace-nowrap"
                      >
                        Use Test Card
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      <div>
                        <label className="block text-[11px] font-medium text-stone-600 mb-1">
                          Name on Card
                        </label>
                        <input
                          required
                          value={cardHolder}
                          onChange={(e) => setCardHolder(e.target.value)}
                          placeholder="e.g. Aroha Patel"
                          autoComplete="off"
                          className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-sm focus:outline-none focus:border-teal-800"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-[11px] font-medium text-stone-600">
                            Card Number
                          </label>
                          <span className="font-mono text-[11px] text-stone-500">
                            {cardBrand}
                          </span>
                        </div>
                        <input
                          required
                          inputMode="numeric"
                          value={cardNumber}
                          onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                          placeholder="4242 4242 4242 4242"
                          maxLength={19}
                          autoComplete="off"
                          className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-sm font-mono tabular-nums tracking-wide focus:outline-none focus:border-teal-800"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-medium text-stone-600 mb-1">
                            Expiry (MM/YY)
                          </label>
                          <input
                            required
                            inputMode="numeric"
                            value={cardExpiry}
                            onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                            placeholder="12/28"
                            maxLength={5}
                            autoComplete="off"
                            className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-sm font-mono tabular-nums focus:outline-none focus:border-teal-800"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-stone-600 mb-1">
                            CVC
                          </label>
                          <input
                            required
                            inputMode="numeric"
                            type="password"
                            value={cardCvc}
                            onChange={(e) =>
                              setCardCvc(e.target.value.replace(/\D/g, '').slice(0, 4))
                            }
                            placeholder="424"
                            maxLength={4}
                            autoComplete="off"
                            className="w-full px-3 py-2 rounded-lg border border-stone-200 bg-white text-sm font-mono tabular-nums focus:outline-none focus:border-teal-800"
                          />
                        </div>
                      </div>
                    </div>

                    <p className="text-[11px] text-stone-500 leading-relaxed">
                      Simulated payment preview — test card inputs stay in your browser and no
                      real card charge occurs.
                    </p>
                  </div>
                )}

                {paymentMethod === 'bank_transfer' && (
                  <div className="p-4 rounded-xl border border-stone-200 bg-stone-50/70 space-y-2 text-xs text-stone-700">
                    <p className="font-semibold text-stone-900">
                      NZ Bank Transfer (Poli / Account2Account)
                    </p>
                    <p>
                      Account: <span className="font-mono text-stone-900">06-0501-0842100-00</span>{' '}
                      (PupMatch NZ Ltd)
                    </p>
                    <p>
                      Reference:{' '}
                      <span className="font-mono text-stone-900">
                        PUPMATCH-{(fullName.trim().split(' ').pop() || 'NZ').toUpperCase()}
                      </span>
                    </p>
                    <p className="text-stone-500">
                      Your stock is reserved immediately upon confirming the order.
                    </p>
                  </div>
                )}

                {paymentMethod === 'pickup_cash' && (
                  <div className="p-4 rounded-xl border border-stone-200 bg-stone-50/70 space-y-1.5 text-xs text-stone-700">
                    <p className="font-semibold text-stone-900">
                      Pay on Pickup at Pukekohe Hub
                    </p>
                    <p>18 King Street, Pukekohe 2120 · Mon–Sat 9:00am–5:00pm</p>
                    <p className="text-stone-500">
                      Pay via EFTPOS, PayWave, or cash when collecting your starter bundle.
                    </p>
                  </div>
                )}
              </div>
            </form>
          )}
        </div>

        {/* Drawer Footer */}
        {step !== 'confirmed' && (items.length > 0 || shelterMealDonation) && (
          <div className="p-6 border-t border-stone-200 bg-stone-50 space-y-3 no-print">
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-stone-600">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">${subtotalNzd} NZD</span>
              </div>
              {discountNzd > 0 && (
                <div className="flex justify-between text-teal-800 font-medium">
                  <span>Discount ({appliedPromo})</span>
                  <span className="font-mono tabular-nums">-${discountNzd} NZD</span>
                </div>
              )}
              {donationNzd > 0 && (
                <div className="flex justify-between text-stone-700">
                  <span>Shelter Meal Pack</span>
                  <span className="font-mono tabular-nums">${donationNzd} NZD</span>
                </div>
              )}
              <div className="flex justify-between text-stone-600">
                <span>Delivery</span>
                <span className="font-mono tabular-nums">
                  {shippingNzd === 0 ? 'Free' : `$${shippingNzd} NZD`}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-stone-200 text-sm font-semibold text-stone-950">
                <span>Total</span>
                <span className="font-mono tabular-nums">${totalNzd} NZD</span>
              </div>
            </div>

            {step === 'bag' ? (
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setStep('checkout');
                }}
                className="w-full py-3 rounded-lg bg-teal-900 hover:bg-teal-950 text-white text-sm font-medium transition-colors cursor-pointer"
              >
                Proceed to Checkout · ${totalNzd} NZD
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setError('');
                    setStep('bag');
                  }}
                  className="px-4 py-3 rounded-lg border border-stone-300 text-sm font-medium text-stone-700 disabled:opacity-50 cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting}
                  className="flex-1 py-3 rounded-lg bg-teal-900 hover:bg-teal-950 disabled:bg-stone-400 text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  {submitStage === 'authorising'
                    ? 'Authorising test card...'
                    : submitStage === 'confirming'
                      ? 'Confirming order...'
                      : paymentMethod === 'card'
                        ? `Pay $${totalNzd} NZD`
                        : `Confirm Order · $${totalNzd} NZD`}
                </button>
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
};
