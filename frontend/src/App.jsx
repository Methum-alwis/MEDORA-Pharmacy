import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { CartProvider } from './context/CartContext'
import PharmacyHome from './pages/PharmacyHome'
import MedicineDetailPage from './pages/MedicineDetailPage'
import EpicsPage from './pages/EpicsPage'
import Dashboard from './pages/Dashboard'
import Orders from './pages/Orders'
import Prescriptions from './pages/Prescriptions'
import Inventory from './pages/Inventory'
import Billing from './pages/Billing'
import Reports from './pages/Reports'
import Home from './pages/Home'

/**
 * Root application component with MotionConfig (respecting prefers-reduced-motion),
 * live CartProvider context, public storefront routes, and staff workspace routes.
 */
function App() {
  return (
    <MotionConfig reducedMotion="user">
      <CartProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<PharmacyHome />} />
            <Route path="/shop" element={<PharmacyHome />} />
            <Route path="/medicine/:id" element={<MedicineDetailPage />} />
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
