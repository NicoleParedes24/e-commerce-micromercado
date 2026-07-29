import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ShoppingCart, LogIn, UserPlus, Store, ShieldCheck, Truck, Clock, Sparkles, MapPin, ExternalLink, Phone } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export interface Product {
  id: number;
  nombre: string;
  descripcion: string;
  precio: number;
  stockDisponible: number;
  stockReservado: number;
  stockMinimo: number;
  imagenUrl: string;
  estado: 'ACTIVO' | 'INACTIVO';
}

export const Landing: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [quantities, setQuantities] = useState<{ [key: number]: number }>({});

  const mapsUrl = 'https://maps.app.goo.gl/QSq94wQePZi21JZn6';

  useEffect(() => {
    if (user) {
      if (user.rol === 'ADMIN') {
        navigate('/admin/dashboard');
      } else {
        navigate('/catalogo');
      }
    } else {
      fetchProducts();
    }
  }, [user, navigate]);

  const fetchProducts = async () => {
    try {
      const res = await fetch('http://localhost:3001/api/products/active');
      if (res.ok) {
        const data = await res.json();
        setProducts(data);
        const initialQty: { [key: number]: number } = {};
        data.forEach((p: Product) => {
          initialQty[p.id] = 1;
        });
        setQuantities(initialQty);
      }
    } catch (e) {
      console.error('Error al cargar catálogo en landing', e);
    } finally {
      setLoading(false);
    }
  };

  const handleQtyChange = (productId: number, delta: number, maxStock: number) => {
    setQuantities((prev) => {
      const current = prev[productId] || 1;
      const next = current + delta;
      if (next < 1) return prev;
      if (next > maxStock) return prev;
      return { ...prev, [productId]: next };
    });
  };

  const handleActionRequireAuth = () => {
    navigate('/login');
  };

  const filteredProducts = products.filter((p) => {
    const matchesSearch = p.nombre.toLowerCase().includes(search.toLowerCase()) ||
                          (p.descripcion && p.descripcion.toLowerCase().includes(search.toLowerCase()));
    return matchesSearch;
  });

  return (
    <div>
      {/* Header Superior Moderno */}
      <header style={{
        display: 'flex',
        justify: 'space-between',
        alignItems: 'center',
        padding: '1.25rem 2.5rem',
        backgroundColor: 'var(--bg-card)',
        borderBottom: '1px solid var(--border-color)',
        marginBottom: '2rem',
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-md)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontWeight: 'bold', fontSize: '1.4rem', color: 'var(--primary-color)' }}>
          <Store size={32} />
          <span>Comercial Otavalo</span>
        </div>

        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <button onClick={() => navigate('/login')} className="btn btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1.25rem', fontWeight: '600' }}>
            <LogIn size={18} /> Iniciar Sesión
          </button>
          <button onClick={() => navigate('/register')} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 1.25rem', fontWeight: '600' }}>
            <UserPlus size={18} /> Registrarse
          </button>
        </div>
      </header>

      {/* Hero Banner Destacado e Impactante */}
      <div style={{
        backgroundColor: 'var(--bg-card)',
        padding: '3.5rem 2.5rem',
        borderRadius: 'var(--radius-lg)',
        marginBottom: '2.5rem',
        textAlign: 'center',
        border: '1px solid var(--border-color)',
        boxShadow: 'var(--shadow-md)',
        background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.08) 0%, rgba(168, 85, 247, 0.08) 100%)'
      }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', backgroundColor: '#e0e7ff', color: '#3730a3', padding: '0.4rem 1rem', borderRadius: '20px', fontWeight: '700', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
          <Sparkles size={16} /> Tu Almacén de Confianza en Otavalo
        </div>

        <h1 style={{ fontSize: '2.8rem', fontWeight: '800', marginBottom: '1rem', letterSpacing: '-0.5px' }}>
          Bienvenido a <span style={{ color: 'var(--primary-color)' }}>Comercial Otavalo</span>
        </h1>

        <p style={{ color: 'var(--text-secondary)', fontSize: '1.2rem', maxWidth: '700px', margin: '0 auto 2rem auto', lineHeight: '1.6' }}>
          Explora nuestro catálogo en línea, reserva tus productos con anticipación y retíralos sin filas directamente en nuestro local comercial.
        </p>

        {/* Badges de Beneficios */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '2rem', flexWrap: 'wrap', marginTop: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.95rem', fontWeight: '600', color: 'var(--text-primary)' }}>
            <Clock size={20} style={{ color: 'var(--primary-color)' }} /> Reserva fácil en línea
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.95rem', fontWeight: '600', color: 'var(--text-primary)' }}>
            <Truck size={20} style={{ color: 'var(--primary-color)' }} /> Retiro programado en local
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.95rem', fontWeight: '600', color: 'var(--text-primary)' }}>
            <ShieldCheck size={20} style={{ color: 'var(--primary-color)' }} /> Pagas en efectivo al retirar
          </div>
        </div>
      </div>

      {/* 🗺️ SECCIÓN DE UBICACIÓN Y MAPA DE GOOGLE */}
      <div style={{
        backgroundColor: 'var(--bg-card)',
        padding: '2rem',
        borderRadius: 'var(--radius-lg)',
        marginBottom: '2.5rem',
        border: '1px solid var(--border-color)',
        boxShadow: 'var(--shadow-sm)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
          <div>
            <h3 style={{ fontSize: '1.3rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--primary-color)' }}>
              <MapPin size={24} /> Ubicación de Comercial Otavalo
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginTop: '0.2rem' }}>
              Visítanos directamente en nuestro local físico para realizar tus compras presenciales o retirar tus pedidos.
            </p>
          </div>
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1.25rem', fontWeight: 'bold' }}
          >
            Abrir en Google Maps <ExternalLink size={18} />
          </a>
        </div>

        {/* Mapa Interactivo Google Maps Integrado */}
        <div style={{ borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--border-color)', height: '280px' }}>
          <iframe
            title="Ubicación Comercial Otavalo"
            src="https://maps.google.com/maps?q=0.2307775,-78.2618991&z=17&output=embed"
            width="100%"
            height="100%"
            style={{ border: 0 }}
            allowFullScreen={false}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </div>

      {/* Catálogo de Productos */}
      <div className="catalog-header" style={{ marginBottom: '1.5rem' }}>
        <div>
          <h2>Nuestro Catálogo Comercial</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.05rem' }}>Selecciona las cantidades e inicia sesión o regístrate para completar tu reserva</p>
        </div>
        
        <div className="search-filters">
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={18} style={{ position: 'absolute', left: '14px', top: '14px', color: 'var(--text-secondary)' }} />
            <input
              type="text"
              placeholder="Buscar productos..."
              className="form-control"
              style={{ paddingLeft: '2.8rem', height: '46px' }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '4rem' }}><h3>Cargando productos...</h3></div>
      ) : filteredProducts.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem', backgroundColor: 'var(--bg-card)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem' }}>No se encontraron productos.</p>
        </div>
      ) : (
        <div className="catalog-grid">
          {filteredProducts.map((product) => {
            const isOutOfStock = product.stockDisponible <= 0;
            const isLowStock = product.stockDisponible <= product.stockMinimo && product.stockDisponible > 0;
            const qty = quantities[product.id] || 1;
            
            return (
              <div key={product.id} className="product-card">
                <div className="product-image-container">
                  <img
                    src={product.imagenUrl || 'https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=400'}
                    alt={product.nombre}
                    className="product-image"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=400';
                    }}
                  />
                </div>

                <div className="product-info">
                  <h3 className="product-title" title={product.nombre}>{product.nombre}</h3>
                  <p className="product-desc">{product.descripcion}</p>

                  <div className="product-footer">
                    <span className="product-price">${product.precio.toFixed(2)}</span>
                    <span className={`product-stock ${isOutOfStock ? 'stock-out' : isLowStock ? 'stock-low' : 'stock-in'}`}>
                      {isOutOfStock ? 'Agotado' : isLowStock ? `¡Solo ${product.stockDisponible} izq.!` : `${product.stockDisponible} Disp.`}
                    </span>
                  </div>

                  {/* Selector de Cantidad +/- */}
                  {!isOutOfStock && (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.6rem', marginTop: '1rem' }}>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '0.25rem 0.75rem', fontWeight: 'bold', fontSize: '1.1rem' }}
                        onClick={() => handleQtyChange(product.id, -1, product.stockDisponible)}
                      >
                        -
                      </button>
                      <span style={{ fontWeight: 'bold', width: '35px', textAlign: 'center', fontSize: '1.05rem' }}>{qty}</span>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '0.25rem 0.75rem', fontWeight: 'bold', fontSize: '1.1rem' }}
                        onClick={() => handleQtyChange(product.id, 1, product.stockDisponible)}
                      >
                        +
                      </button>
                    </div>
                  )}

                  <button
                    onClick={handleActionRequireAuth}
                    className="btn btn-primary"
                    style={{ width: '100%', marginTop: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '0.75rem', fontSize: '0.95rem', fontWeight: 'bold' }}
                    disabled={isOutOfStock}
                  >
                    <ShoppingCart size={18} /> {isOutOfStock ? 'Agotado' : 'Agregar al Carrito'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
export default Landing;
