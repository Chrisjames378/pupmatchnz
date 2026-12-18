import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { AdoptMatchView } from './components/AdoptMatchView';
import { CartDrawer } from './components/CartDrawer';
import { DaughtersCornerView } from './components/DaughtersCornerView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OrdersView } from './components/OrdersView';
import { PlannerToolsView } from './components/PlannerToolsView';
import { StorefrontView } from './components/StorefrontView';
import { TopBar, type MainSection } from './components/TopBar';
import { CartProvider, useCart } from './context/CartContext';
import { DRIVE_TIMES } from './data/nzReference';
import {
  ADMIN_EMAIL,
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
  testFirestoreConnection,
} from './firebase';
import type {
  AdoptionApplication,
  DeliveryMethod,
  Dog,
  DogStatus,
  Order,
  OrderStatus,
  OriginSuburb,
  PaymentMethod,
  Product,
  QuizState,
  WorkspaceState,
} from './types';

const DEFAULT_WORKSPACE: WorkspaceState = {
  origin: 'Pukekohe',
  favorites: ['d1', 'd3'],
  statuses: { d1: 'Watching', d3: 'Watching' },
  notes: {},
  onboarding: {},
  quiz: null,
  botLogs: [],
  kidVotes: {},
  kidNames: ['Mochi', 'Poppy', 'Biscuit', 'Luna'],
  kidChores: {},
};

function AppContent() {
  const [products, setProducts] = useState<Product[]>([]);
  const [toast, setToast] = useState('');

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  return (
    <CartProvider products={products} onToast={showToast}>
      <AppShell
        products={products}
        setProducts={setProducts}
        toast={toast}
        showToast={showToast}
      />
    </CartProvider>
  );
}

interface AppShellProps {
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  toast: string;
  showToast: (msg: string) => void;
}

function AppShell({ products, setProducts, toast, showToast }: AppShellProps) {
  const { items: cart, bagCount, openBag, clearBag } = useCart();
  const [section, setSection] = useState<MainSection>('shop');
  const [dogs, setDogs] = useState<Dog[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [applications, setApplications] = useState<AdoptionApplication[]>([]);
  const [workspace, setWorkspace] = useState<WorkspaceState>(DEFAULT_WORKSPACE);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  // Startup connection check & initial API hydration
  useEffect(() => {
    testFirestoreConnection();

    Promise.all([
      fetch('/api/products').then((r) => r.json()),
      fetch('/api/dogs').then((r) => r.json()),
      fetch('/api/orders').then((r) => r.json()),
      fetch('/api/workspace').then((r) => r.json()),
      fetch('/api/applications').then((r) => r.json()),
    ])
      .then(([prodRes, dogRes, orderRes, wsRes, appRes]) => {
        if (Array.isArray(prodRes.products)) setProducts(prodRes.products);
        if (Array.isArray(dogRes.dogs)) setDogs(dogRes.dogs);
        if (Array.isArray(orderRes.orders)) setOrders(orderRes.orders);
        if (wsRes.workspace) setWorkspace(wsRes.workspace);
        if (Array.isArray(appRes.applications)) setApplications(appRes.applications);
      })
      .catch(() => {
        showToast('Could not connect to server catalog.');
      });
  }, [setProducts, showToast]);

  // Auth listener & Firestore sync when signed in
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);

      if (!currentUser || !currentUser.emailVerified) return;

      // Sync Workspace from Firestore
      const wsPath = `workspaces/${currentUser.uid}`;
      try {
        const wsSnap = await getDoc(doc(db, 'workspaces', currentUser.uid));
        if (wsSnap.exists()) {
          const data = wsSnap.data() as Partial<WorkspaceState>;
          setWorkspace((prev) => ({
            ...prev,
            origin: data.origin ?? prev.origin,
            favorites: Array.isArray(data.favorites) ? data.favorites : prev.favorites,
            statuses: data.statuses ?? prev.statuses,
            notes: data.notes ?? prev.notes,
            onboarding: data.onboarding ?? prev.onboarding,
            quiz: data.quiz ?? prev.quiz,
            botLogs: Array.isArray(data.botLogs) ? data.botLogs : prev.botLogs,
            kidVotes: data.kidVotes ?? prev.kidVotes,
            kidNames: Array.isArray(data.kidNames) ? data.kidNames : prev.kidNames,
            kidChores: data.kidChores ?? prev.kidChores,
          }));
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, wsPath);
      }

      // Load user's Firestore orders (or all orders if admin)
      const ordersPath = 'orders';
      try {
        const isAdmin = currentUser.email === ADMIN_EMAIL;
        const ordersQuery = isAdmin
          ? query(collection(db, ordersPath), orderBy('createdAt', 'desc'), limit(50))
          : query(
              collection(db, ordersPath),
              where('userId', '==', currentUser.uid),
              limit(50)
            );
        const snap = await getDocs(ordersQuery);
        if (!snap.empty) {
          const cloudOrders = snap.docs.map((d) => {
            const raw = d.data();
            return {
              ...raw,
              createdAt:
                typeof raw.createdAt?.toDate === 'function'
                  ? raw.createdAt.toDate().toISOString()
                  : String(raw.createdAt ?? new Date().toISOString()),
            } as Order;
          });
          setOrders((prev) => {
            const map = new Map<string, Order>();
            [...cloudOrders, ...prev].forEach((o) => map.set(o.orderNumber, o));
            return Array.from(map.values()).sort(
              (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            );
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, ordersPath);
      }

      // Load user's customDogs from Firestore
      const customDogsPath = 'customDogs';
      try {
        const dogsQuery = query(
          collection(db, customDogsPath),
          where('ownerId', '==', currentUser.uid),
          limit(50)
        );
        const snap = await getDocs(dogsQuery);
        if (!snap.empty) {
          const cloudDogs = snap.docs.map((d) => ({
            ...(d.data() as Omit<Dog, 'id'>),
            id: d.id,
          }));
          setDogs((prev) => {
            const map = new Map<string, Dog>();
            [...cloudDogs, ...prev].forEach((dog) => map.set(dog.id, dog));
            return Array.from(map.values());
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, customDogsPath);
      }

      // Load user's adoptionApplications from Firestore
      const appsPath = 'adoptionApplications';
      try {
        const appsQuery = query(
          collection(db, appsPath),
          where('ownerId', '==', currentUser.uid),
          limit(50)
        );
        const snap = await getDocs(appsQuery);
        if (!snap.empty) {
          const cloudApps = snap.docs.map((d) => {
            const raw = d.data();
            return {
              ...raw,
              id: d.id,
              createdAt:
                typeof raw.createdAt?.toDate === 'function'
                  ? raw.createdAt.toDate().toISOString()
                  : String(raw.createdAt ?? new Date().toISOString()),
            } as AdoptionApplication;
          });
          setApplications((prev) => {
            const map = new Map<string, AdoptionApplication>();
            [...cloudApps, ...prev].forEach((a) => map.set(a.id, a));
            return Array.from(map.values()).sort(
              (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            );
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, appsPath);
      }
    });

    return () => unsub();
  }, []);

  const persistWorkspace = useCallback(
    async (next: WorkspaceState) => {
      setWorkspace(next);

      fetch('/api/workspace', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next),
      }).catch(() => {});

      const uid = auth.currentUser?.uid;
      if (uid && auth.currentUser?.emailVerified) {
        const wsPath = `workspaces/${uid}`;
        try {
          await setDoc(doc(db, 'workspaces', uid), {
            userId: uid,
            origin: next.origin,
            favorites: next.favorites.slice(0, 50),
            statuses: next.statuses,
            notes: next.notes,
            onboarding: next.onboarding,
            quiz: next.quiz,
            botLogs: next.botLogs.slice(0, 40),
            kidVotes: next.kidVotes,
            kidNames: next.kidNames.slice(0, 30),
            kidChores: next.kidChores,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, wsPath);
        }
      }
    },
    []
  );

  // Storefront Order Handler
  const handlePlaceOrder = async (payload: {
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
  }): Promise<Order> => {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...payload,
        items: cart.map((i) => ({
          productId: i.productId,
          variantId: i.variantId,
          quantity: i.quantity,
        })),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Unable to confirm order.');
    }

    const order: Order = data.order;
    if (Array.isArray(data.products)) setProducts(data.products);
    setOrders((prev) => [order, ...prev]);
    clearBag();

    // Sync to Firestore if signed in
    const uid = auth.currentUser?.uid;
    if (uid && auth.currentUser?.emailVerified) {
      const orderPath = `orders/${order.orderNumber}`;
      try {
        await setDoc(doc(db, 'orders', order.orderNumber), {
          orderNumber: order.orderNumber,
          userId: uid,
          status: 'Confirmed',
          customer: order.customer,
          deliveryMethod: order.deliveryMethod,
          paymentMethod: order.paymentMethod,
          ...(order.promoCode ? { promoCode: order.promoCode } : {}),
          shelterMealDonation: order.shelterMealDonation,
          items: order.items,
          subtotalNzd: order.subtotalNzd,
          discountNzd: order.discountNzd,
          shippingNzd: order.shippingNzd,
          donationNzd: order.donationNzd,
          totalNzd: order.totalNzd,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, orderPath);
      }
    }

    showToast(`Order #${order.orderNumber} confirmed.`);
    return order;
  };

  const handleAdvanceOrderStatus = async (orderNumber: string, status: OrderStatus) => {
    const res = await fetch(`/api/orders/${encodeURIComponent(orderNumber)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (res.ok && data.order) {
      setOrders((prev) => prev.map((o) => (o.orderNumber === orderNumber ? data.order : o)));
      if (auth.currentUser?.emailVerified && auth.currentUser.email === ADMIN_EMAIL) {
        try {
          await updateDoc(doc(db, 'orders', orderNumber), {
            status,
            updatedAt: serverTimestamp(),
          });
        } catch {
          // Order may only exist in local preview store if placed while signed out
        }
      }
      showToast(`Order #${orderNumber} updated to ${status}.`);
    }
  };

  const handleRestockProduct = async (productId: string, variantId: string, delta: number) => {
    const res = await fetch(`/api/products/${encodeURIComponent(productId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ variantId, stockDelta: delta }),
    });
    const data = await res.json();
    if (res.ok && Array.isArray(data.products)) {
      setProducts(data.products);
      showToast('Inventory updated.');
    }
  };

  const handleAddProduct = async (payload: {
    name: string;
    category: string;
    subtitle: string;
    priceNzd: number;
    stock: number;
    variantLabel: string;
  }) => {
    const res = await fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Could not add product.');
    if (Array.isArray(data.products)) setProducts(data.products);
    showToast('New storefront product published.');
  };

  // Dog & Workspace Handlers
  const handleLogDog = async (dogInput: Omit<Dog, 'id'>) => {
    const res = await fetch('/api/dogs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dogInput),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Could not save dog.');

    const savedDog: Dog = data.dog;
    if (Array.isArray(data.dogs)) setDogs(data.dogs);
    const nextWs: WorkspaceState = {
      ...workspace,
      favorites: workspace.favorites.includes(savedDog.id)
        ? workspace.favorites
        : [savedDog.id, ...workspace.favorites],
      statuses: { ...workspace.statuses, [savedDog.id]: 'Watching' },
    };
    await persistWorkspace(nextWs);

    const uid = auth.currentUser?.uid;
    if (uid && auth.currentUser?.emailVerified) {
      const dogPath = `customDogs/${savedDog.id}`;
      try {
        await setDoc(doc(db, 'customDogs', savedDog.id), {
          ownerId: uid,
          name: savedDog.name,
          breed: savedDog.breed,
          region: savedDog.region,
          size: savedDog.size,
          age: savedDog.age,
          feeNum: savedDog.feeNum,
          shelterName: savedDog.shelterName,
          shelterAddress: savedDog.shelterAddress,
          phone: savedDog.phone,
          ...(savedDog.photoUrl ? { photoUrl: savedDog.photoUrl } : {}),
          ...(savedDog.url ? { url: savedDog.url } : {}),
          kids: savedDog.kids,
          lowShed: savedDog.lowShed,
          soloOk: savedDog.soloOk,
          energy: savedDog.energy,
          bio: savedDog.bio,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, dogPath);
      }
    }

    showToast(`${savedDog.name} added & shortlisted.`);
  };

  const handleSubmitApplication = async (
    payload: Omit<AdoptionApplication, 'id' | 'createdAt'>
  ): Promise<AdoptionApplication> => {
    const res = await fetch('/api/applications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Could not save adoption application.');

    const saved: AdoptionApplication = data.application;
    if (Array.isArray(data.applications)) setApplications(data.applications);

    const nextWs: WorkspaceState = {
      ...workspace,
      favorites: workspace.favorites.includes(saved.dogId)
        ? workspace.favorites
        : [saved.dogId, ...workspace.favorites],
      statuses: { ...workspace.statuses, [saved.dogId]: 'Inquiry Sent' },
    };
    await persistWorkspace(nextWs);

    const uid = auth.currentUser?.uid;
    if (uid && auth.currentUser?.emailVerified) {
      const appPath = `adoptionApplications/${saved.id}`;
      try {
        await setDoc(doc(db, 'adoptionApplications', saved.id), {
          ownerId: uid,
          dogId: saved.dogId,
          dogName: saved.dogName,
          dogBreed: saved.dogBreed,
          shelterName: saved.shelterName,
          shelterPhone: saved.shelterPhone,
          shelterAddress: saved.shelterAddress,
          region: saved.region,
          mode: saved.mode,
          applicantName: saved.applicantName,
          email: saved.email,
          phone: saved.phone,
          homeAddress: saved.homeAddress,
          originSuburb: saved.originSuburb,
          kidsAges: saved.kidsAges,
          fencingType: saved.fencingType,
          soloHours: saved.soloHours,
          handoverMethod: saved.handoverMethod,
          notes: saved.notes,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, appPath);
      }
    }

    showToast(`Application #${saved.id} saved for ${saved.dogName}.`);
    return saved;
  };

  const handleToggleFavorite = (dogId: string) => {
    const exists = workspace.favorites.includes(dogId);
    const favorites = exists
      ? workspace.favorites.filter((id) => id !== dogId)
      : [...workspace.favorites, dogId];
    persistWorkspace({ ...workspace, favorites });
    showToast(exists ? 'Removed from shortlist.' : 'Saved to shortlist.');
  };

  const handleSetStatus = (dogId: string, status: DogStatus) => {
    persistWorkspace({
      ...workspace,
      statuses: { ...workspace.statuses, [dogId]: status },
    });
    showToast(`Status updated to ${status}.`);
  };

  const handleImportWorkspaceJson = (raw: string) => {
    try {
      const data = JSON.parse(raw) as { origin?: OriginSuburb; shortlist?: Dog[] };
      let nextOrigin = workspace.origin;
      if (data.origin && DRIVE_TIMES[data.origin]) {
        nextOrigin = data.origin;
      }
      const nextFavs = [...workspace.favorites];
      const addedDogs: Dog[] = [];
      if (Array.isArray(data.shortlist)) {
        data.shortlist.forEach((d) => {
          if (!d || !d.id) return;
          if (!dogs.some((existing) => existing.id === d.id)) {
            addedDogs.push(d);
          }
          if (!nextFavs.includes(d.id)) {
            nextFavs.push(d.id);
          }
        });
      }
      if (addedDogs.length) setDogs((prev) => [...addedDogs, ...prev]);
      persistWorkspace({ ...workspace, origin: nextOrigin, favorites: nextFavs });
      showToast('Shortlist restored.');
    } catch {
      showToast('Invalid JSON format.');
    }
  };

  const handleResetDemoData = async () => {
    const res = await fetch('/api/workspace/reset', { method: 'POST' });
    const data = await res.json();
    if (Array.isArray(data.dogs)) setDogs(data.dogs);
    if (data.workspace) await persistWorkspace(data.workspace);
    showToast('Demo data reset.');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-stone-900">
      <TopBar
        activeSection={section}
        onSelectSection={setSection}
        bagCount={bagCount}
        onOpenBag={openBag}
      />

      <main className="flex-1">
        {section === 'shop' && (
          <StorefrontView
            products={products}
            onGoToAdopt={() => setSection('adopt')}
          />
        )}

        {section === 'adopt' && (
          <AdoptMatchView
            dogs={dogs}
            origin={workspace.origin}
            favorites={workspace.favorites}
            statuses={workspace.statuses}
            notes={workspace.notes}
            kidVotes={workspace.kidVotes}
            quiz={workspace.quiz}
            applications={applications}
            onChangeOrigin={(origin) => {
              persistWorkspace({ ...workspace, origin });
              showToast(`Origin set to ${origin}.`);
            }}
            onToggleFavorite={handleToggleFavorite}
            onSetStatus={handleSetStatus}
            onApplyQuiz={(quiz: QuizState | null) => {
              persistWorkspace({ ...workspace, quiz });
              showToast(quiz ? 'Matchmaker filters applied.' : 'Matchmaker cleared.');
            }}
            onLogDog={handleLogDog}
            onSubmitApplication={handleSubmitApplication}
            onToast={showToast}
            onGoToShop={() => setSection('shop')}
          />
        )}

        {section === 'planner' && (
          <PlannerToolsView
            dogs={dogs}
            workspace={workspace}
            orders={orders}
            cart={cart}
            applications={applications}
            onToggleFavorite={handleToggleFavorite}
            onUpdateNote={(dogId, note) =>
              persistWorkspace({
                ...workspace,
                notes: { ...workspace.notes, [dogId]: note },
              })
            }
            onToggleOnboarding={(taskId, done) =>
              persistWorkspace({
                ...workspace,
                onboarding: { ...workspace.onboarding, [taskId]: done },
              })
            }
            onAddBotLog={(botName, message) => {
              const time = new Date().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              });
              const line = `[${time}] ${botName}: ${message}`;
              persistWorkspace({
                ...workspace,
                botLogs: [line, ...workspace.botLogs].slice(0, 40),
              });
            }}
            onClearBotLogs={() => persistWorkspace({ ...workspace, botLogs: [] })}
            onImportWorkspaceJson={handleImportWorkspaceJson}
            onResetDemoData={handleResetDemoData}
            onSubmitApplication={handleSubmitApplication}
            onToast={showToast}
          />
        )}

        {section === 'orders' && (
          <OrdersView
            user={user}
            authReady={authReady}
            onSignIn={async () => {
              await signInWithGoogle();
              showToast('Signed in with Google.');
            }}
            onSignOut={async () => {
              await signOutUser();
              showToast('Signed out.');
            }}
            orders={orders}
            products={products}
            onAdvanceOrderStatus={handleAdvanceOrderStatus}
            onRestockProduct={handleRestockProduct}
            onAddProduct={handleAddProduct}
          />
        )}

        {section === 'kids' && (
          <DaughtersCornerView
            dogs={dogs}
            favorites={workspace.favorites}
            kidVotes={workspace.kidVotes}
            kidNames={workspace.kidNames}
            kidChores={workspace.kidChores}
            onSetKidVote={(dogId, field, val) => {
              const current = workspace.kidVotes[dogId] ?? {
                fluff: 3,
                cuddle: 3,
                energy: 3,
                note: '',
              };
              persistWorkspace({
                ...workspace,
                kidVotes: {
                  ...workspace.kidVotes,
                  [dogId]: { ...current, [field]: val },
                },
              });
            }}
            onSetKidNote={(dogId, note) => {
              const current = workspace.kidVotes[dogId] ?? {
                fluff: 3,
                cuddle: 3,
                energy: 3,
                note: '',
              };
              persistWorkspace({
                ...workspace,
                kidVotes: {
                  ...workspace.kidVotes,
                  [dogId]: { ...current, note },
                },
              });
            }}
            onAddKidName={(name) => {
              persistWorkspace({
                ...workspace,
                kidNames: [...workspace.kidNames, name],
              });
              showToast(`Saved "${name}".`);
            }}
            onRemoveKidName={(idx) => {
              persistWorkspace({
                ...workspace,
                kidNames: workspace.kidNames.filter((_, i) => i !== idx),
              });
            }}
            onToggleChore={(choreId, done) =>
              persistWorkspace({
                ...workspace,
                kidChores: { ...workspace.kidChores, [choreId]: done },
              })
            }
            onResetChores={() => {
              persistWorkspace({ ...workspace, kidChores: {} });
              showToast('Daily helper chart reset.');
            }}
          />
        )}
      </main>

      <footer className="border-t border-stone-200 bg-white mt-12 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-stone-500">
          <span>PupMatch NZ · Pukekohe, Auckland &amp; Hamilton Family Dog Store &amp; Hub</span>
          <span>Free NZ courier over $120 NZD · Same-day Pukekohe pickup</span>
        </div>
      </footer>

      <CartDrawer
        onPlaceOrder={handlePlaceOrder}
        onViewOrders={() => setSection('orders')}
        onContinueShopping={() => setSection('shop')}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-stone-950 text-white text-xs font-medium shadow-lg no-print"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
