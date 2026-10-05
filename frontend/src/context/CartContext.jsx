import React, { createContext, useContext, useState, useEffect } from 'react';
import { MEDICINES } from '../data/medicinesData';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  // Cart items: initialized with exactly 1 prescribed medication
  const [cartItems, setCartItems] = useState([
    {
      ...MEDICINES[0], // Amoxicillin Trihydrate 500mg (Requires Prescription Rx)
      quantity: 1
    }
  ]);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [filterType, setFilterType] = useState('all'); // 'all', 'rx', 'otc', 'in-stock'

  // Modal & Drawer visibility
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [quickViewMedicine, setQuickViewMedicine] = useState(null);

  // Active notifications / toast
  const [toastMessage, setToastMessage] = useState(null);

  // Uploaded prescriptions store: initialized with exactly 1 verified clinical prescription
  const [uploadedPrescriptions, setUploadedPrescriptions] = useState([
    {
      id: 'RX-2026-0881',
      patientName: 'Alice Customer',
      patientPhone: '077 234 5678',
      patientAge: '32',
      doctorName: 'Dr. Gregory House, MD',
      doctorRegNo: 'SLMC-49210',
      fileName: 'dr_house_prescription_amoxicillin.pdf',
      fileSize: '1.2 MB',
      notes: 'Amoxicillin Trihydrate 500mg — 1 capsule every 8 hours after meals for 7 days. Verified by Clinical Pharmacist.',
      timestamp: '09:45 AM',
      date: new Date().toLocaleDateString('en-GB'),
      status: 'VERIFIED_READY',
      approvedMedicineName: 'Amoxicillin Trihydrate',
      medicines: [
        {
          name: 'Amoxicillin Trihydrate 500mg',
          dosage: '500mg Oral Capsules',
          qty: 1,
          instructions: '1 capsule every 8 hours after meals'
        }
      ]
    }
  ]);

  // Completed order for receipt modal
  const [lastOrder, setLastOrder] = useState(null);

  const showToast = (message, type = 'success') => {
    setToastMessage({ message, type, id: Date.now() });
    setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  };

  const addToCart = (medicine, quantity = 1) => {
    setCartItems(prev => {
      const existing = prev.find(item => item.id === medicine.id);
      if (existing) {
        return prev.map(item =>
          item.id === medicine.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { ...medicine, quantity }];
    });
    showToast(`Added ${medicine.name} to cart`);
  };

  const removeFromCart = (medicineId) => {
    const item = cartItems.find(i => i.id === medicineId);
    setCartItems(prev => prev.filter(i => i.id !== medicineId));
    if (item) {
      showToast(`Removed ${item.name} from cart`, 'info');
    }
  };

  const updateQuantity = (medicineId, newQty) => {
    if (newQty <= 0) {
      removeFromCart(medicineId);
      return;
    }
    setCartItems(prev =>
      prev.map(item =>
        item.id === medicineId ? { ...item, quantity: newQty } : item
      )
    );
  };

  const clearCart = () => {
    setCartItems([]);
  };

  // Calculations
  const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tax = subtotal > 0 ? Math.round(subtotal * 0.025 * 100) / 100 : 0; // 2.5% healthcare tax
  const total = subtotal + tax;

  const hasPrescriptionItem = cartItems.some(item => item.requiresPrescription);

  const addPrescription = (prescriptionData) => {
    const newRx = {
      ...prescriptionData,
      id: `RX-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      date: new Date().toLocaleDateString('en-GB'),
      status: 'VERIFIED_READY'
    };
    setUploadedPrescriptions(prev => [newRx, ...prev]);
    showToast(`Prescription ${newRx.id} uploaded successfully!`);
    return newRx;
  };

  const completeCheckout = (orderData) => {
    const orderId = `ORD-${Date.now().toString().slice(-6)}`;
    const completed = {
      orderId,
      items: [...cartItems],
      subtotal,
      tax,
      total,
      hasPrescriptionItem,
      ...orderData,
      createdAt: new Date().toLocaleString()
    };
    setLastOrder(completed);
    clearCart();
    return completed;
  };

  return (
    <CartContext.Provider
      value={{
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
        searchQuery,
        setSearchQuery,
        selectedCategory,
        setSelectedCategory,
        filterType,
        setFilterType,
        isCartDrawerOpen,
        setIsCartDrawerOpen,
        isUploadModalOpen,
        setIsUploadModalOpen,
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
        completeCheckout
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
