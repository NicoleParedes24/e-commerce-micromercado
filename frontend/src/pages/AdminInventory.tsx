import React, { useEffect, useState } from 'react';
import { type Product } from '../contexts/CartContext';
import { PlusCircle, Search, AlertTriangle, ArrowUpRight } from 'lucide-react';

export const AdminInventory: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // Estados para ajuste manual
  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [adjustQuantity, setAdjustQuantity] = useState('');
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const res = await fetch('http://localhost:3001/api/products');
      if (res.ok) {
        const data = await res.json();
        setProducts(data);
      }
    } catch (e) {
      console.error('Error al cargar inventario', e);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAdjust = (product: Product) => {
    setSelectedProduct(product);
    setAdjustQuantity('');
    setErrorMsg(null);
    setSuccessMsg(null);
    setShowAdjustModal(true);
  };

  const handleSaveAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const qty = parseInt(adjustQuantity);
    if (isNaN(qty) || qty <= 0) {
      setErrorMsg('La cantidad a ingresar debe ser un número entero positivo.');
      return;
    }

    try {
      const res = await fetch(`http://localhost:3001/api/products/${selectedProduct?.id}/adjust-stock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cantidad: qty }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Error al ajustar el inventario');
      }

      setSuccessMsg(`Se agregaron ${qty} unidades con éxito al stock disponible de "${selectedProduct?.nombre}".`);
      fetchProducts();
      setTimeout(() => {
        setShowAdjustModal(false);
      }, 1500);
    } catch (err: any) {
      setErrorMsg(err.message || 'Error al procesar el ajuste de inventario.');
    }
  };

  const filteredProducts = products.filter((p) =>
    p.nombre.toLowerCase().includes(search.toLowerCase()),
  );

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '3rem' }}><h3>Cargando inventario físico...</h3></div>;
  }

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h2>Control de Existencias e Inventario</h2>
        <p style={{ color: 'var(--text-secondary)' }}>
          Supervisa unidades físicas, reservas web, alertas por escasez e ingresa abastecimientos manuales de proveedores.
        </p>
      </div>

      {/* Buscador y Resumen rápido */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ position: 'relative', width: '100%', maxWidth: '400px' }}>
          <Search size={18} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-secondary)' }} />
          <input
            type="text"
            placeholder="Buscar por nombre o categoría..."
            className="form-control"
            style={{ paddingLeft: '2.5rem' }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', gap: '1rem', fontSize: '0.85rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--danger)', fontWeight: 'bold' }}>
            <span style={{ display: 'inline-block', width: '12px', height: '12px', borderRadius: '2px', backgroundColor: 'rgba(239, 68, 68, 0.15)', border: '1px solid var(--danger)' }}></span> Agotados
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--warning)', fontWeight: 'bold' }}>
            <span style={{ display: 'inline-block', width: '12px', height: '12px', borderRadius: '2px', backgroundColor: 'rgba(245, 158, 11, 0.15)', border: '1px solid var(--warning)' }}></span> Bajo Mínimo
          </div>
        </div>
      </div>

      <div className="table-container">
        <table className="custom-table">
          <thead>
            <tr>
              <th>Nombre del Producto</th>
              <th>Stock Total (Físico)</th>
              <th>Stock Disponible</th>
              <th>Stock Reservado (Web)</th>
              <th>Stock Mínimo Alerta</th>
              <th>Estado Crítico</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filteredProducts.map((p) => {
              const isZero = p.stockDisponible === 0;
              const isLow = p.stockDisponible <= p.stockMinimo && !isZero;
              const stockTotal = p.stockDisponible + p.stockReservado;
              
              let rowClass = '';
              if (isZero) rowClass = 'highlight-danger';
              else if (isLow) rowClass = 'highlight-warning';

              return (
                <tr key={p.id} className={rowClass}>
                  <td style={{ fontWeight: 'bold' }}>
                    {p.nombre}
                    {p.estado === 'INACTIVO' && (
                      <span style={{ fontSize: '0.65rem', marginLeft: '0.5rem', backgroundColor: 'var(--danger-bg)', color: 'var(--danger)', padding: '0.1rem 0.4rem', borderRadius: '4px', fontWeight: 'bold' }}>
                        INACTIVO
                      </span>
                    )}
                  </td>
                  <td style={{ fontWeight: '800' }}>{stockTotal} unidades</td>
                  <td style={{ fontWeight: 'bold', color: isZero ? 'var(--danger)' : isLow ? 'var(--warning)' : 'inherit' }}>
                    {p.stockDisponible} unidades
                  </td>
                  <td style={{ color: p.stockReservado > 0 ? 'var(--info)' : 'inherit', fontWeight: p.stockReservado > 0 ? '600' : 'normal' }}>
                    {p.stockReservado} unidades
                  </td>
                  <td>{p.stockMinimo} unidades</td>
                  <td>
                    {isZero ? (
                      <span className="badge badge-cancelled" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                        <AlertTriangle size={12} /> AGOTADO
                      </span>
                    ) : isLow ? (
                      <span className="badge badge-pending" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                        <AlertTriangle size={12} /> STOCK BAJO
                      </span>
                    ) : (
                      <span className="badge badge-completed">Saludable</span>
                    )}
                  </td>
                  <td>
                    <button
                      onClick={() => handleOpenAdjust(p)}
                      className="btn btn-secondary"
                      style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                    >
                      <PlusCircle size={14} /> Abastecer
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* MODAL AJUSTE MANUAL (ABASTECER) */}
      {showAdjustModal && selectedProduct && (
        <div className="modal-overlay" onClick={() => setShowAdjustModal(false)}>
          <form onSubmit={handleSaveAdjust} className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Ingresar Abastecimiento (Ajuste Manual)</h3>
            </div>

            <div className="modal-body">
              {errorMsg && (
                <div className="alert alert-danger" style={{ marginBottom: '1rem' }}>
                  <span>{errorMsg}</span>
                </div>
              )}

              {successMsg && (
                <div className="alert alert-success" style={{ marginBottom: '1rem' }}>
                  <span>{successMsg}</span>
                </div>
              )}

              <div style={{ marginBottom: '1.5rem', padding: '1rem', backgroundColor: 'var(--bg-app)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                <p><strong>Producto:</strong> {selectedProduct.nombre}</p>
                <p style={{ marginTop: '0.5rem' }}><strong>Stock Disponible Actual:</strong> {selectedProduct.stockDisponible} unidades</p>
                <p><strong>Stock Reservado Actual:</strong> {selectedProduct.stockReservado} unidades</p>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="a_qty">Cantidad de unidades recibidas *</label>
                <input
                  id="a_qty"
                  type="number"
                  className="form-control"
                  placeholder="Ej. 10, 25, 100"
                  value={adjustQuantity}
                  onChange={(e) => setAdjustQuantity(e.target.value)}
                  required
                  autoFocus
                />
                <small style={{ color: 'var(--text-secondary)', display: 'block', marginTop: '0.25rem' }}>
                  Esta cantidad se sumará directamente a las unidades disponibles para la venta.
                </small>
              </div>
            </div>

            <div className="modal-footer">
              <button type="button" onClick={() => setShowAdjustModal(false)} className="btn btn-secondary">Cancelar</button>
              <button type="submit" className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                Registrar Entrada <ArrowUpRight size={16} />
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
export default AdminInventory;
