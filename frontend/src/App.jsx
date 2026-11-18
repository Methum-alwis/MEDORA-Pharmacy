import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { CartProvider } from './context/CartContext'
import PharmacyHome from './pages/PharmacyHome'
import ShopPage from './pages/ShopPage'
import MedicineDetailPage from './pages/MedicineDetailPage'
import BlogPage from './pages/BlogPage'
import ContactPage from './pages/ContactPage'
import EpicsPage from './pages/EpicsPage'
import Dashboard from './pages/Dashboard'
import Orders from './pages/Orders'
import Prescriptions from './pages/Prescriptions'
import Inventory from './pages/Inventory'
import Billing from './pages/Billing'
import Reports from './pages/Reports'
import Home from './pages/Home'

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <CartProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<PharmacyHome />} />
            <Route path="/shop" element={<ShopPage />} />
            <Route path="/medicine/:id" element={<MedicineDetailPage />} />
            <Route path="/blog" element={<BlogPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/epics" element={<EpicsPage />} />
            <Route path="/overview" element={<Home />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/prescriptions" element={<Prescriptions />} />
            <Route path="/inventory" element={<Inventory />} />
            <Route path="/billing" element={<Billing />} />
            <Route path="/reports" element={<Reports />} />
          </Routes>
        </BrowserRouter>
      </CartProvider>
    </MotionConfig>
  )
}

export default App
