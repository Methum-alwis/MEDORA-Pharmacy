import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import api from '../api/axiosConfig';
import { MEDICINES as FALLBACK_MEDICINES } from '../data/medicinesData';
import { normalizeMedicine } from '../utils/catalogHelpers';

const CartContext = createContext(null);
const CART_STORAGE_KEY = 'northstar_cart_v2';
const WISHLIST_STORAGE_KEY = 'northstar_wishlist_v2';
const RX_STORAGE_KEY = 'northstar_rx_uploads_v2';

export function CartProvider({ children }) {
  const [medicines, setMedicines] = useState([]);
  const [categories, setCategories] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState('');

  // Persisted Cart
  const [cartItems, setCartItems] = useState(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  // Persisted Wishlist (array of medicine IDs)
  const [wishlistIds, setWishlistIds] = useState(() => {
    try {
      const saved = localStorage.getItem(WISHLIST_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [filterType, setFilterType] = useState('all'); // 'all', 'rx', 'otc', 'in-stock'
  const [priceRange, setPriceRange] = useState('all'); // 'all', 'under-300', '300-600', 'above-600'
  const [sortBy, setSortBy] = useState('name_asc');

  // Modals & Drawers
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);
  const [isWishlistDrawerOpen, setIsWishlistDrawerOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [selectedRxMedicine, setSelectedRxMedicine] = useState(null);
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [quickViewMedicine, setQuickViewMedicine] = useState(null);

  const openPrescriptionVerification = useCallback((medicine = null, quantity = 1) => {
    if (medicine) {
      setSelectedRxMedicine({ medicine: normalizeMedicine(medicine), quantity });
    } else {
      setSelectedRxMedicine(null);
    }
    setIsUploadModalOpen(true);
  }, []);

  // Toast
  const [toastMessage, setToastMessage] = useState(null);

  // Uploaded prescriptions
  const [uploadedPrescriptions, setUploadedPrescriptions] = useState(() => {
    try {
      const saved = localStorage.getItem(RX_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  const [lastOrder, setLastOrder] = useState(null);

  const loadCatalog = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError('');
    try {
      const [medRes, catRes] = await Promise.all([
        api.get('/inventory'),
        api.get('/inventory/categories'),
      ]);
      const normalizedMeds = (Array.isArray(medRes.data) ? medRes.data : [])
        .filter((m) => m.active !== false)
        .map(normalizeMedicine);

      const rawCats = Array.isArray(catRes.data) ? catRes.data : [];
      const catCounts = normalizedMeds.reduce((acc, med) => {
        acc[med.categoryId] = (acc[med.categoryId] || 0) + 1;
        return acc;
      }, {});

      const normalizedCats = [
        {
          id: 'all',
          name: 'All Medicines',
          description: 'Complete licensed pharmacy dispensary catalog',
          count: normalizedMeds.length,
        },
        ...rawCats
          .filter((c) => c.active !== false)
          .map((c) => ({
            id: String(c.id),
            name: c.name,
            description: c.description || '',
            count: catCounts[String(c.id)] || 0,
          }))
          .filter((c) => c.count > 0),
      ];

      setMedicines(normalizedMeds);
      setCategories(normalizedCats);
    } catch {
      const fallbackNormalized = FALLBACK_MEDICINES.map((m) =>
        normalizeMedicine({
          ...m,
          categoryName: m.category,
          categoryId: m.category,
        })
      );
      setMedicines(fallbackNormalized);
      setCategories([
        { id: 'all', name: 'All Medicines', count: fallbackNormalized.length },
      ]);
      setCatalogError('Live inventory connection unavailable — showing cached catalog.');
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // ignore
    }
  }, [cartItems]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore
    }
  }, [wishlistIds]);

  useEffect(() => {
    try {
      localStorage.setItem(RX_STORAGE_KEY, JSON.stringify(uploadedPrescriptions));
    } catch {
      // ignore
    }
  }, [uploadedPrescriptions]);

  const showToast = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToastMessage({ message, type, id });
    setTimeout(() => {
      setToastMessage((prev) => (prev && prev.id === id ? null : prev));
    }, 3200);
  }, []);

  const addToCart = useCallback(
    (medicine, quantity = 1) => {
      const normalized = normalizeMedicine(medicine);
      if (normalized.stock <= 0) {
        showToast(`${normalized.name} is currently out of stock.`, 'error');
        return;
      }
      setCartItems((prev) => {
        const existing = prev.find((item) => item.id === normalized.id);
        if (existing) {
          const nextQty = Math.min(normalized.stock, existing.quantity + quantity);
          return prev.map((item) =>
            item.id === normalized.id ? { ...item, ...normalized, quantity: nextQty } : item
          );
        }
        return [...prev, { ...normalized, quantity: Math.min(normalized.stock, quantity) }];
      });
      showToast(`Added ${normalized.name} to cart`);
    },
    [showToast]
  );

  const removeFromCart = useCallback(
    (medicineId) => {
      setCartItems((prev) => {
        const item = prev.find((i) => i.id === medicineId);
        if (item) showToast(`Removed ${item.name} from cart`, 'info');
        return prev.filter((i) => i.id !== medicineId);
      });
    },
    [showToast]
  );

  const updateQuantity = useCallback(
    (medicineId, newQty) => {
      if (newQty <= 0) {
        removeFromCart(medicineId);
        return;
      }
      setCartItems((prev) =>
        prev.map((item) => {
          if (item.id !== medicineId) return item;
          const maxStock = item.stock > 0 ? item.stock : 99;
          return { ...item, quantity: Math.min(maxStock, newQty) };
        })
      );
    },
    [removeFromCart]
  );

  const clearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  const toggleWishlist = useCallback(
    (medicine) => {
      const id = medicine?.id ?? medicine;
      setWishlistIds((prev) => {
        const exists = prev.includes(id);
        if (exists) {
          showToast(`Removed ${medicine?.name || 'item'} from wishlist`, 'info');
          return prev.filter((item) => item !== id);
        }
        showToast(`Saved ${medicine?.name || 'item'} to wishlist`);
        return [id, ...prev];
      });
    },
    [showToast]
  );

  const isWishlisted = useCallback(
    (medicineId) => wishlistIds.includes(medicineId),
    [wishlistIds]
  );

  const wishlistItems = useMemo(
    () => medicines.filter((m) => wishlistIds.includes(m.id)),
    [medicines, wishlistIds]
  );

  const resetAllFilters = useCallback(() => {
    setSelectedCategory('all');
    setFilterType('all');
    setPriceRange('all');
    setSearchQuery('');
    setSortBy('name_asc');
  }, []);

  const totalItems = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );
  const subtotal = useMemo(
    () => cartItems.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0),
    [cartItems]
  );
  const tax = useMemo(
    () => (subtotal > 0 ? Math.round(subtotal * 0.025 * 100) / 100 : 0),
    [subtotal]
  );
  const total = subtotal + tax;
  const hasPrescriptionItem = useMemo(
    () => cartItems.some((item) => item.requiresPrescription),
    [cartItems]
  );

  const addPrescription = useCallback(
    (prescriptionData) => {
      const newRx = {
        ...prescriptionData,
        id: prescriptionData.id || `RX-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        date: new Date().toLocaleDateString('en-GB'),
        status: prescriptionData.status || 'PENDING_REVIEW',
      };
      setUploadedPrescriptions((prev) => [newRx, ...prev]);
      showToast(`Prescription ${newRx.id} uploaded for pharmacist review.`);
      return newRx;
    },
    [showToast]
  );

  const completeCheckout = useCallback(
    (orderData) => {
      const orderId = orderData.orderId || `ORD-${Date.now().toString().slice(-6)}`;
      const completed = {
        orderId,
        items: [...cartItems],
        subtotal,
        tax,
        total,
        hasPrescriptionItem,
        ...orderData,
        createdAt: new Date().toLocaleString(),
      };
      setLastOrder(completed);
      clearCart();
      return completed;
    },
    [cartItems, subtotal, tax, total, hasPrescriptionItem, clearCart]
  );

  return (
    <CartContext.Provider
      value={{
        medicines,
        categories,
        catalogLoading,
        catalogError,
        reloadCatalog: loadCatalog,
        cartItems,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        totalItems,
        subtotal,
        tax,
        total,
        hasPrescriptionItem,
        wishlistIds,
        wishlistItems,
        toggleWishlist,
        isWishlisted,
        isWishlistDrawerOpen,
        setIsWishlistDrawerOpen,
        searchQuery,
        setSearchQuery,
        selectedCategory,
        setSelectedCategory,
        filterType,
        setFilterType,
        priceRange,
        setPriceRange,
        sortBy,
        setSortBy,
        resetAllFilters,
        isCartDrawerOpen,
        setIsCartDrawerOpen,
        isUploadModalOpen,
        setIsUploadModalOpen,
        selectedRxMedicine,
        setSelectedRxMedicine,
        openPrescriptionVerification,
        isCheckoutModalOpen,
        setIsCheckoutModalOpen,
        quickViewMedicine,
        setQuickViewMedicine,
        toastMessage,
        showToast,
        uploadedPrescriptions,
        addPrescription,
        lastOrder,
        setLastOrder,
        completeCheckout,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
