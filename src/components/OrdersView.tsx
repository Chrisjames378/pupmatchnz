import React, { useState } from 'react';
import type { User } from 'firebase/auth';
import { LogIn, LogOut, Package, Plus, Search, ShieldCheck } from 'lucide-react';
import { ADMIN_EMAIL } from '../firebase';
import type { Order, OrderStatus, Product } from '../types';

interface OrdersViewProps {
  user: User | null;
  authReady: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  orders: Order[];
  products: Product[];
  onAdvanceOrderStatus: (orderNumber: string, status: OrderStatus) => Promise<void>;
  onRestockProduct: (productId: string, variantId: string, delta: number) => Promise<void>;
  onAddProduct: (payload: {
    name: string;
    category: string;
    subtitle: string;
    priceNzd: number;
    stock: number;
    variantLabel: string;
  }) => Promise<void>;
}

const STATUS_FLOW: OrderStatus[] = ['Confirmed', 'Packing', 'Dispatched', 'Delivered'];

export const OrdersView: React.FC<OrdersViewProps> = ({
  user,
  authReady,
  onSignIn,
  onSignOut,
  orders,
  products,
  onAdvanceOrderStatus,
  onRestockProduct,
  onAddProduct,
}) => {
  const [searchOrder, setSearchOrder] = useState('');
  const [activeTab, setActiveTab] = useState<'orders' | 'inventory'>('orders');

  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState('Starter Bundles');
  const [prodSubtitle, setProdSubtitle] = useState('');
  const [prodPrice, setProdPrice] = useState('65');
  const [prodStock, setProdStock] = useState('12');
  const [prodVariant, setProdVariant] = useState('Small / Medium');
  const [prodMsg, setProdMsg] = useState('');

  const isAdmin = Boolean(user?.emailVerified && user?.email === ADMIN_EMAIL);

  const visibleOrders = orders.filter((o) => {
    const q = searchOrder.trim().toUpperCase();
    if (!q) return true;
    return (
      o.orderNumber.toUpperCase().includes(q) ||
      o.customer.fullName.toUpperCase().includes(q) ||
      o.customer.suburb.toUpperCase().includes(q)
    );
  });

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setProdMsg('');
    try {
      await onAddProduct({
        name: prodName,
        category: prodCategory,
        subtitle: prodSubtitle || 'Curated New Zealand family dog essential',
        priceNzd: Number(prodPrice),
        stock: Number(prodStock),
        variantLabel: prodVariant,
      });
      setProdName('');
      setProdSubtitle('');
      setProdMsg('Product added to live storefront catalog.');
    } catch (err) {
      setProdMsg(err instanceof Error ? err.message : 'Unable to add product.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Firebase Account & Sync Panel */}
      <div className="bg-white border border-stone-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl font-semibold text-stone-950">
              Orders &amp; Account Hub
            </h1>
            {isAdmin && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-teal-900">
                <ShieldCheck className="w-3.5 h-3.5" />
                Store Admin
              </span>
            )}
          </div>
          <p className="text-xs text-stone-600">
            {!authReady
              ? 'Checking account status...'
              : user
                ? `Signed in as ${user.email}. Your orders, shortlist, and logged dogs sync to Cloud Firestore.`
                : 'Sign in with Google to save orders, shortlist, and logged dogs across devices.'}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-stone-200 hover:border-stone-300 text-xs font-medium text-stone-800 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-900 hover:bg-teal-950 text-white text-xs font-medium cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In with Google</span>
            </button>
          )}
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className={`px-4 py-2 rounded-lg text-xs font-medium cursor-pointer ${
            activeTab === 'orders'
              ? 'bg-stone-900 text-white'
              : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
          }`}
        >
          Order Tracking ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('inventory')}
          className={`px-4 py-2 rounded-lg text-xs font-medium cursor-pointer ${
            activeTab === 'inventory'
              ? 'bg-stone-900 text-white'
              : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
          }`}
        >
          Store Inventory ({products.length})
        </button>
      </div>

      {activeTab === 'orders' ? (
        <div className="space-y-4">
          <div className="relative max-w-sm">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchOrder}
              onChange={(e) => setSearchOrder(e.target.value)}
              placeholder="Lookup order #PM-1041 or suburb..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-stone-200 bg-white text-sm"
            />
          </div>

          {visibleOrders.length === 0 ? (
            <div className="bg-white border border-stone-200 rounded-xl p-10 text-center text-sm text-stone-600">
              No matching orders found yet. Complete a checkout from your Bag to track an order here.
            </div>
          ) : (
            <div className="space-y-4">
              {visibleOrders.map((order) => {
                const currentIdx = STATUS_FLOW.indexOf(order.status);
                const nextStatus =
                  currentIdx >= 0 && currentIdx < STATUS_FLOW.length - 1
                    ? STATUS_FLOW[currentIdx + 1]
                    : null;

                return (
                  <div
                    key={order.orderNumber}
                    className="bg-white border border-stone-200 rounded-xl p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-100 pb-4">
                      <div>
                        <div className="flex items-center gap-3">
                          <h2 className="font-mono text-base font-semibold text-stone-950">
                            Order #{order.orderNumber}
                          </h2>
                          <span className="text-xs font-medium text-teal-800">
                            {order.status}
                          </span>
                        </div>
                        <p className="text-xs text-stone-500 mt-1">
                          {new Date(order.createdAt).toLocaleString()} · {order.customer.fullName} ·{' '}
                          {order.customer.suburb} ({order.customer.postcode})
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="font-mono text-lg font-semibold text-stone-950 tabular-nums">
                          ${order.totalNzd} NZD
                        </p>
                        <p className="text-xs text-stone-500">
                          {order.deliveryMethod === 'pukekohe_pickup'
                            ? 'Pukekohe Hub Pickup'
                            : 'NZ Courier'}
                        </p>
                      </div>
                    </div>

                    {/* Progress Steps */}
                    <div className="grid grid-cols-4 gap-2 text-xs">
                      {STATUS_FLOW.map((stepName, idx) => {
                        const reached = idx <= currentIdx;
                        return (
                          <div
                            key={stepName}
                            className={`py-2 px-3 rounded-lg border text-center font-medium ${
                              reached
                                ? 'border-teal-800 bg-teal-50 text-teal-950'
                                : 'border-stone-200 bg-stone-50 text-stone-400'
                            }`}
                          >
                            {stepName}
                          </div>
                        );
                      })}
                    </div>

                    <div className="space-y-1.5 text-xs">
                      {order.items.map((item) => (
                        <div
                          key={`${item.productId}-${item.variantId}`}
                          className="flex justify-between text-stone-700"
                        >
                          <span>
                            {item.quantity}× {item.name} ({item.variantLabel})
                          </span>
                          <span className="font-mono tabular-nums">${item.lineTotalNzd}</span>
                        </div>
                      ))}
                      {order.shelterMealDonation && (
                        <div className="flex justify-between text-teal-800">
                          <span>SPCA Rescue Meal Pack</span>
                          <span className="font-mono tabular-nums">$25</span>
                        </div>
                      )}
                    </div>

                    {nextStatus && (
                      <div className="pt-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => onAdvanceOrderStatus(order.orderNumber, nextStatus)}
                          className="px-3.5 py-1.5 rounded-lg border border-stone-200 hover:border-teal-800 text-xs font-medium text-stone-800 cursor-pointer"
                        >
                          Advance Status → {nextStatus}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-stone-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-stone-950">
              Live Storefront Stock
            </h2>
            <div className="divide-y divide-stone-100">
              {products.map((product) => (
                <div key={product.id} className="py-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-stone-900">{product.name}</p>
                      <p className="text-xs text-stone-500">
                        {product.sku} · {product.category}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-1.5 pl-2">
                    {product.variants.map((v) => (
                      <div
                        key={v.id}
                        className="flex items-center justify-between text-xs bg-stone-50 px-3 py-2 rounded-lg"
                      >
                        <span className="text-stone-700">{v.label}</span>
                        <div className="flex items-center gap-3">
                          <span className="font-mono tabular-nums text-stone-900">
                            ${v.priceNzd} NZD
                          </span>
                          <span className="font-mono tabular-nums text-teal-800 font-semibold">
                            {v.stock} left
                          </span>
                          <button
                            type="button"
                            onClick={() => onRestockProduct(product.id, v.id, 5)}
                            className="px-2.5 py-1 rounded border border-stone-200 bg-white hover:border-teal-800 text-stone-800 font-medium cursor-pointer"
                          >
                            +5 Stock
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-stone-200 rounded-xl p-6 space-y-4 h-fit">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-teal-800" />
              <h2 className="font-display text-xl font-semibold text-stone-950">
                Add Storefront Product
              </h2>
            </div>

            {prodMsg && (
              <p className="p-3 rounded-lg bg-teal-50 border border-teal-200 text-teal-900 text-xs">
                {prodMsg}
              </p>
            )}

            <form onSubmit={handleCreateProduct} className="space-y-3">
              <input
                required
                value={prodName}
                onChange={(e) => setProdName(e.target.value)}
                placeholder="Product Name"
                className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm"
              />
              <select
                value={prodCategory}
                onChange={(e) => setProdCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm bg-white"
              >
                <option value="Starter Bundles">Starter Bundles</option>
                <option value="Harnesses & Leads">Harnesses &amp; Leads</option>
                <option value="Beds & Crates">Beds &amp; Crates</option>
                <option value="Grooming & Care">Grooming &amp; Care</option>
                <option value="Treats & Toys">Treats &amp; Toys</option>
              </select>
              <input
                value={prodSubtitle}
                onChange={(e) => setProdSubtitle(e.target.value)}
                placeholder="Short subtitle"
                className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm"
              />
              <input
                value={prodVariant}
                onChange={(e) => setProdVariant(e.target.value)}
                placeholder="Variant label (e.g. Small <10kg)"
                className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  type="number"
                  min={1}
                  value={prodPrice}
                  onChange={(e) => setProdPrice(e.target.value)}
                  placeholder="Price ($ NZD)"
                  className="px-3 py-2 rounded-lg border border-stone-200 text-sm font-mono"
                />
                <input
                  required
                  type="number"
                  min={0}
                  value={prodStock}
                  onChange={(e) => setProdStock(e.target.value)}
                  placeholder="Initial Stock"
                  className="px-3 py-2 rounded-lg border border-stone-200 text-sm font-mono"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-teal-900 hover:bg-teal-950 text-white text-xs font-medium cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Publish to Storefront</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
