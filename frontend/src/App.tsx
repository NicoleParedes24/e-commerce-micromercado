import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth, UserRole } from './contexts/AuthContext';
import { CartProvider, useCart } from './contexts/CartContext';
import { Landing } from './pages/Landing';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Catalog } from './pages/Catalog';
import { Cart } from './pages/Cart';
import { ConfirmOrder } from './pages/ConfirmOrder';
import { MyOrders } from './pages/MyOrders';
import { AdminDashboard } from './pages/AdminDashboard';
import { AdminProducts } from './pages/AdminProducts';
import { AdminInventory } from './pages/AdminInventory';
import { AdminOrders } from './pages/AdminOrders';
import { AdminReports } from './pages/AdminReports';
import { AdminSales } from './pages/AdminSales';

import {
  Store,
  ShoppingCart,
  ShoppingBag,
  LogOut,
  LayoutDashboard,
  Package,
  Boxes,
  ClipboardList,
  BarChart2,
  User as UserIcon,
  ShoppingBag as SaleIcon,
  Bell,
} from 'lucide-react';

// Componente para proteger rutas según autenticación y rol
const ProtectedRoute: React.FC<{ children: React.ReactNode; allowedRoles?: UserRole[] }> = ({
  children,
  allowedRoles,
}) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '3rem' }}><h3>Cargando sesión...</h3></div>;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.rol)) {
    return <Navigate to={user.rol === UserRole.ADMIN ? '/admin/dashboard' : '/catalogo'} replace />;
  }

  return <>{children}</>;
};

// Barra de Navegación Dinámica
const Navigation: React.FC = () => {
  const { user, logout } = useAuth();
  const { cartCount } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [pendingCount, setPendingCount] = useState<number>(0);

  useEffect(() => {
    if (user && user.rol === UserRole.ADMIN) {
      checkPendingOrders();
      const interval = setInterval(checkPendingOrders, 30000);
      return () => clearInterval(interval);
    }
  }, [user]);

  const checkPendingOrders = async () => {
    try {
      const res = await fetch('http://localhost:3001/api/orders');
      if (res.ok) {
        const data = await res.json();
        const pending = data.filter((o: any) => o.estado === 'PENDIENTE').length;
        setPendingCount(pending);
      }
    } catch (e) {
      // Ignorar error silencioso en polling de navbar
    }
  };

  // En la Landing pública no renderizamos la barra con login/logout (Landing tiene su propio header)
  if (!user) return null;

  const isActive = (path: string) => location.pathname === path;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">
        <Store size={26} /> Comercial Otavalo
      </Link>

      <div className="navbar-menu">
        {user.rol === UserRole.CLIENTE && (
          <>
            <Link to="/catalogo" className={`nav-link ${isActive('/catalogo') ? 'active' : ''}`}>
              <Store size={18} /> Catálogo
            </Link>
            <Link to="/carrito" className={`nav-link ${isActive('/carrito') ? 'active' : ''}`}>
              <div className="cart-badge-container">
                <ShoppingCart size={18} />
                {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
              </div>
              Carrito
            </Link>
            <Link to="/mis-pedidos" className={`nav-link ${isActive('/mis-pedidos') ? 'active' : ''}`}>
              <ShoppingBag size={18} /> Mis Reservas
            </Link>
          </>
        )}

        {user.rol === UserRole.ADMIN && (
          <>
            <Link to="/admin/dashboard" className={`nav-link ${isActive('/admin/dashboard') ? 'active' : ''}`}>
              <LayoutDashboard size={18} /> Dashboard
            </Link>
            <Link to="/admin/ventas" className={`nav-link ${isActive('/admin/ventas') ? 'active' : ''}`}>
              <SaleIcon size={18} /> Ventas (POS)
            </Link>
            <Link to="/admin/productos" className={`nav-link ${isActive('/admin/productos') ? 'active' : ''}`}>
              <Package size={18} /> Catálogo Base
            </Link>
            <Link to="/admin/inventario" className={`nav-link ${isActive('/admin/inventario') ? 'active' : ''}`}>
              <Boxes size={18} /> Inventario
            </Link>
            <Link to="/admin/pedidos" className={`nav-link ${isActive('/admin/pedidos') ? 'active' : ''}`} style={{ position: 'relative' }}>
              <div className="cart-badge-container">
                <ClipboardList size={18} />
                {pendingCount > 0 && (
                  <span className="cart-badge" style={{ backgroundColor: '#ef4444' }}>
                    {pendingCount}
                  </span>
                )}
              </div>
              Pedidos
            </Link>
            <Link to="/admin/reportes" className={`nav-link ${isActive('/admin/reportes') ? 'active' : ''}`}>
              <BarChart2 size={18} /> Reportes
            </Link>
          </>
        )}

        <div className="user-info-section">
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontWeight: 'bold', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <UserIcon size={14} style={{ color: 'var(--primary-color)' }} /> {user.nombre}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              {user.rol === UserRole.ADMIN ? 'Administrador' : `C.I: ${user.cedulaRuc}`}
            </div>
          </div>
          <button onClick={handleLogout} className="btn-logout" title="Cerrar Sesión">
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </nav>
  );
};

// Componente principal de enrutamiento
const AppContent: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="app-container">
      <Navigation />
      <main className="main-content">
        <Routes>
          {/* Ruta Pública Principal: Landing con Catálogo */}
          <Route path="/" element={<Landing />} />

          <Route
            path="/login"
            element={
              user ? (
                <Navigate to={user.rol === UserRole.ADMIN ? '/admin/dashboard' : '/catalogo'} replace />
              ) : (
                <Login />
              )
            }
          />
          <Route
            path="/register"
            element={
              user ? (
                <Navigate to={user.rol === UserRole.ADMIN ? '/admin/dashboard' : '/catalogo'} replace />
              ) : (
                <Register />
              )
            }
          />

          {/* Rutas Protegidas del Cliente */}
          <Route
            path="/catalogo"
            element={
              <ProtectedRoute allowedRoles={[UserRole.CLIENTE]}>
                <Catalog />
              </ProtectedRoute>
            }
          />
          <Route
            path="/carrito"
            element={
              <ProtectedRoute allowedRoles={[UserRole.CLIENTE]}>
                <Cart />
              </ProtectedRoute>
            }
          />
          <Route
            path="/confirmar-pedido"
            element={
              <ProtectedRoute allowedRoles={[UserRole.CLIENTE]}>
                <ConfirmOrder />
              </ProtectedRoute>
            }
          />
          <Route
            path="/mis-pedidos"
            element={
              <ProtectedRoute allowedRoles={[UserRole.CLIENTE]}>
                <MyOrders />
              </ProtectedRoute>
            }
          />

          {/* Rutas Protegidas del Administrador */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={[UserRole.ADMIN]}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/ventas"
            element={
              <ProtectedRoute allowedRoles={[UserRole.ADMIN]}>
                <AdminSales />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/productos"
            element={
              <ProtectedRoute allowedRoles={[UserRole.ADMIN]}>
                <AdminProducts />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/inventario"
            element={
              <ProtectedRoute allowedRoles={[UserRole.ADMIN]}>
                <AdminInventory />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/pedidos"
            element={
              <ProtectedRoute allowedRoles={[UserRole.ADMIN]}>
                <AdminOrders />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/reportes"
            element={
              <ProtectedRoute allowedRoles={[UserRole.ADMIN]}>
                <AdminReports />
              </ProtectedRoute>
            }
          />

          {/* Redirección por Defecto */}
          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />
        </Routes>
      </main>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <AppContent />
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
};

export default App;
