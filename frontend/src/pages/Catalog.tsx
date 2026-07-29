import React, { useEffect, useState } from 'react';
import { useCart, type Product } from '../contexts/CartContext';
import { Search, ShoppingCart, Check } from 'lucide-react';

export const Catalog: React.FC = () => {
  const { addToCart } = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successProductId, setSuccessProductId] = useState<number | null>(null);
  const [quantities, setQuantities] = useState<{ [key: number]: number }>({});

  useEffect(() => {
    fetchProducts();
  }, []);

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
      console.error('Error al cargar catálogo', e);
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

  const handleAddToCart = (product: Product) => {
    setErrorMsg(null);
    const qty = quantities[product.id] || 1;
    const error = addToCart(product, qty);
    if (error) {
      setErrorMsg(error);
    } else {
      setSuccessProductId(product.id);
      setTimeout(() => {
        setSuccessProductId(null);
      }, 1500);
    }
  };

  const filteredProducts = products.filter((p) => {
    const matchesSearch = p.nombre.toLowerCase().includes(search.toLowerCase()) || 
                          (p.descripcion && p.descripcion.toLowerCase().includes(search.toLowerCase()));
    return matchesSearch;
  });

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '3rem' }}><h3>Cargando productos disponibles...</h3></div>;
  }

  return (
    <div>
      <div className="catalog-header">
        <div>
          <h2>Nuestro Catálogo</h2>
          <p style={{ color: 'var(--text-secondary)' }}>Reserva tus productos en línea y paga al retirar en el local</p>
        </div>
        
        <div className="search-filters">
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={18} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-secondary)' }} />
            <input
              type="text"
              placeholder="Buscar productos..."
              className="form-control"
              style={{ paddingLeft: '2.5rem' }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="alert alert-danger" style={{ position: 'sticky', top: '75px', zIndex: 90 }}>
          <span>{errorMsg}</span>
        </div>
      )}

      {filteredProducts.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', backgroundColor: 'var(--bg-card)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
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
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', marginTop: '0.8rem' }}>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '0.2rem 0.6rem', fontWeight: 'bold' }}
                        onClick={() => handleQtyChange(product.id, -1, product.stockDisponible)}
                      >
                        -
                      </button>
                      <span style={{ fontWeight: 'bold', width: '30px', textAlign: 'center' }}>{qty}</span>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '0.2rem 0.6rem', fontWeight: 'bold' }}
                        onClick={() => handleQtyChange(product.id, 1, product.stockDisponible)}
                      >
                        +
                      </button>
                    </div>
                  )}

                  <button
                    onClick={() => handleAddToCart(product)}
                    className="btn btn-primary"
                    style={{ width: '100%', marginTop: '0.8rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}
                    disabled={isOutOfStock}
                  >
                    {successProductId === product.id ? (
                      <>
                        <Check size={16} /> Agregado ({qty})
                      </>
                    ) : isOutOfStock ? (
                      'Agotado'
                    ) : (
                      <>
                        <ShoppingCart size={16} /> Agregar ({qty})
                      </>
                    )}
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
export default Catalog;
