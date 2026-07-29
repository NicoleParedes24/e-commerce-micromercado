import React, { useEffect, useState } from 'react';
import { Search, ShoppingCart, Plus, Minus, Trash2, CheckCircle2, UserCheck, DollarSign, Package } from 'lucide-react';
import { type Product } from '../contexts/CartContext';

interface CartSaleItem {
  product: Product;
  quantity: number;
}

export const AdminSales: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cart, setCart] = useState<CartSaleItem[]>([]);
  
  // Datos del Cliente (Facturación / Consumidor Final)
  const [isConsumidorFinal, setIsConsumidorFinal] = useState(true);
  const [clienteNombre, setClienteNombre] = useState('');
  const [clienteCedula, setClienteCedula] = useState('');

  // Método de pago
  const [metodoPago, setMetodoPago] = useState<'EFECTIVO' | 'TRANSFERENCIA'>('EFECTIVO');
  const [pagaCon, setPagaCon] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const res = await fetch('http://localhost:3001/api/products/active');
      if (res.ok) {
        const data = await res.json();
        setProducts(data);
      }
    } catch (e) {
      console.error('Error al cargar productos en punto de venta', e);
    } finally {
      setLoading(false);
    }
  };

  const addToCart = (product: Product) => {
    setErrorMsg(null);
    const existingIndex = cart.findIndex((item) => item.product.id === product.id);
    const currentQty = existingIndex > -1 ? cart[existingIndex].quantity : 0;
    const totalStock = product.stockDisponible + product.stockReservado;

    if (currentQty + 1 > totalStock) {
      setErrorMsg(`No hay stock suficiente para ${product.nombre}. Stock disponible: ${totalStock}`);
      return;
    }

    if (existingIndex > -1) {
      const updated = [...cart];
      updated[existingIndex].quantity += 1;
      setCart(updated);
    } else {
      setCart([...cart, { product, quantity: 1 }]);
    }
    setSearch(''); // Limpiar buscador tras seleccionar
    setSelectedProduct(null);
  };

  const updateQuantity = (productId: number, delta: number) => {
    setErrorMsg(null);
    const existingIndex = cart.findIndex((item) => item.product.id === productId);
    if (existingIndex === -1) return;

    const item = cart[existingIndex];
    const newQty = item.quantity + delta;
    const totalStock = item.product.stockDisponible + item.product.stockReservado;

    if (newQty > totalStock) {
      setErrorMsg(`Cantidad supera el stock disponible (${totalStock} unid).`);
      return;
    }

    if (newQty <= 0) {
      removeFromCart(productId);
      return;
    }

    const updated = [...cart];
    updated[existingIndex].quantity = newQty;
    setCart(updated);
  };

  const removeFromCart = (productId: number) => {
    setCart(cart.filter((item) => item.product.id !== productId));
  };

  const clearCart = () => {
    setCart([]);
    setPagaCon('');
    setErrorMsg(null);
  };

  const cartTotal = cart.reduce((acc, item) => acc + item.quantity * item.product.precio, 0);
  const pagaConNum = parseFloat(pagaCon) || 0;
  const cambio = pagaConNum >= cartTotal ? pagaConNum - cartTotal : 0;

  const handleRegisterSale = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (cart.length === 0) {
      setErrorMsg('Selecciona al menos un producto para registrar la venta.');
      return;
    }

    if (metodoPago === 'EFECTIVO' && pagaConNum < cartTotal) {
      setErrorMsg(`El monto ingresado ($${pagaConNum}) es menor al total de la venta ($${cartTotal.toFixed(2)}).`);
      return;
    }

    const body = {
      items: cart.map((item) => ({
        productoId: item.product.id,
        cantidad: item.quantity,
      })),
      metodoPago,
      pagaCon: metodoPago === 'EFECTIVO' ? pagaConNum : cartTotal,
      clienteNombre: isConsumidorFinal ? 'Consumidor Final' : clienteNombre,
      clienteCedula: isConsumidorFinal ? '' : clienteCedula,
    };

    try {
      const res = await fetch('http://localhost:3001/api/orders/venta-presencial', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Error al procesar la venta');
      }

      const saleData = await res.json();
      setSuccessMsg(`¡Venta #${saleData.codigoPedido} completada con éxito!`);
      clearCart();
      fetchProducts();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setErrorMsg(err.message || 'Error inesperado al registrar la venta.');
    }
  };

  const searchResults = search.trim() === '' ? [] : products.filter((p) =>
    p.nombre.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <h2>Punto de Venta Presencial (POS)</h2>
        <p style={{ color: 'var(--text-secondary)' }}>Buscador inteligente de productos para atención rápida y cobro en caja.</p>
      </div>

      {successMsg && (
        <div className="alert alert-success" style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <CheckCircle2 size={20} />
          <span><strong>{successMsg}</strong></span>
        </div>
      )}

      {errorMsg && (
        <div className="alert alert-danger" style={{ marginBottom: '1.5rem' }}>
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 🔍 BUSCADOR DE PRODUCTOS BARRA SUPERIOR COMPLETA */}
      <div style={{ position: 'relative', marginBottom: '1.5rem' }}>
        <div style={{ position: 'relative' }}>
          <Search size={22} style={{ position: 'absolute', left: '16px', top: '16px', color: 'var(--primary-color)' }} />
          <input
            type="text"
            placeholder=" Escribe nombre o categoría del producto para buscar y añadir..."
            className="form-control"
            style={{
              paddingLeft: '3.2rem',
              height: '54px',
              fontSize: '1.1rem',
              borderRadius: 'var(--radius-md)',
              border: '2px solid var(--primary-color)',
              boxShadow: 'var(--shadow-sm)'
            }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoFocus
          />
        </div>

        {/* DESPLEGABLE CON RESULTADOS DE BÚSQUEDA */}
        {searchResults.length > 0 && (
          <div style={{
            position: 'absolute',
            top: '60px',
            left: 0,
            right: 0,
            backgroundColor: 'var(--bg-card)',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-color)',
            boxShadow: 'var(--shadow-lg)',
            zIndex: 100,
            maxHeight: '350px',
            overflowY: 'auto'
          }}>
            {searchResults.map((p) => {
              const stockTotal = p.stockDisponible + p.stockReservado;
              const isOut = stockTotal <= 0;
              return (
                <div
                  key={p.id}
                  style={{
                    display: 'flex',
                    justify: 'space-between',
                    alignItems: 'center',
                    padding: '0.75rem 1.25rem',
                    borderBottom: '1px solid var(--border-color)',
                    cursor: isOut ? 'not-allowed' : 'pointer',
                    backgroundColor: isOut ? '#fef2f2' : 'transparent',
                  }}
                  onClick={() => !isOut && addToCart(p)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <img
                      src={p.imagenUrl || 'https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=400'}
                      alt={p.nombre}
                      style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '4px' }}
                    />
                    <div>
                      <div style={{ fontWeight: 'bold', fontSize: '1rem' }}>{p.nombre}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{p.unidadMedida || 'Unidad'}</div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                    <span style={{ fontSize: '0.85rem', color: isOut ? 'var(--danger)' : 'var(--success)', fontWeight: 'bold' }}>
                      {isOut ? 'Agotado' : `Disp: ${p.stockDisponible} unid`}
                    </span>
                    <span style={{ fontWeight: 'bold', fontSize: '1.1rem', color: 'var(--primary-color)' }}>
                      ${p.precio.toFixed(2)}
                    </span>
                    <button className="btn btn-primary" style={{ padding: '0.3rem 0.8rem', fontSize: '0.85rem' }} disabled={isOut}>
                      + Añadir
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* PANEL PRINCIPAL: TABLA DE DETALLE DE COMPRA Y FORMULARIO DE COBRO */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '1.5rem', alignItems: 'flex-start' }}>
        {/* LADO IZQUIERDO: DETALLE DE LOS PRODUCTOS EN EL TICKET */}
        <div className="card" style={{ padding: '1.5rem' }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Package size={20} /> Productos Seleccionados ({cart.reduce((acc, item) => acc + item.quantity, 0)})
          </h3>

          {cart.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem', border: '2px dashed var(--border-color)', borderRadius: 'var(--radius-md)' }}>
              <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', marginBottom: '0.5rem' }}>
                El ticket de venta está vacío.
              </p>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                Utiliza la barra de búsqueda de arriba para buscar y agregar productos.
              </p>
            </div>
          ) : (
            <div className="table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Precio</th>
                    <th>Cantidad</th>
                    <th>Subtotal</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {cart.map((item) => (
                    <tr key={item.product.id}>
                      <td style={{ fontWeight: 'bold' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <img
                            src={item.product.imagenUrl || 'https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=400'}
                            alt={item.product.nombre}
                            style={{ width: '35px', height: '35px', objectFit: 'cover', borderRadius: '4px' }}
                          />
                          <span>{item.product.nombre}</span>
                        </div>
                      </td>
                      <td>${item.product.precio.toFixed(2)}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                          <button type="button" className="btn btn-secondary" style={{ padding: '0.2rem 0.5rem' }} onClick={() => updateQuantity(item.product.id, -1)}>-</button>
                          <span style={{ fontWeight: 'bold', width: '25px', textAlign: 'center' }}>{item.quantity}</span>
                          <button type="button" className="btn btn-secondary" style={{ padding: '0.2rem 0.5rem' }} onClick={() => updateQuantity(item.product.id, 1)}>+</button>
                        </div>
                      </td>
                      <td style={{ fontWeight: 'bold', color: 'var(--primary-color)' }}>
                        ${(item.quantity * item.product.precio).toFixed(2)}
                      </td>
                      <td>
                        <button type="button" className="btn btn-danger" style={{ padding: '0.3rem 0.6rem' }} onClick={() => removeFromCart(item.product.id)}>
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* LADO DERECHO: DATOS DE FACTURACIÓN Y BOTÓN DE REGISTRAR VENTA */}
        <div className="card" style={{ padding: '1.5rem', backgroundColor: 'var(--bg-card)' }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <DollarSign size={20} /> Resumen y Pago
          </h3>

          <form onSubmit={handleRegisterSale}>
            {/* DATOS DEL CLIENTE / FACTURACIÓN */}
            <div style={{ marginBottom: '1.25rem', backgroundColor: 'var(--bg-app)', padding: '0.9rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.6rem' }}>
                <UserCheck size={16} />
                <span style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>Cliente / Facturación</span>
              </div>

              <div style={{ display: 'flex', gap: '1rem', marginBottom: '0.75rem' }}>
                <label style={{ fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <input
                    type="radio"
                    checked={isConsumidorFinal}
                    onChange={() => setIsConsumidorFinal(true)}
                  /> Consumidor Final
                </label>
                <label style={{ fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                  <input
                    type="radio"
                    checked={!isConsumidorFinal}
                    onChange={() => setIsConsumidorFinal(false)}
                  /> Factura con Datos
                </label>
              </div>

              {!isConsumidorFinal && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Nombre completo..."
                    style={{ fontSize: '0.85rem' }}
                    value={clienteNombre}
                    onChange={(e) => setClienteNombre(e.target.value)}
                    required
                  />
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Cédula / RUC..."
                    style={{ fontSize: '0.85rem' }}
                    value={clienteCedula}
                    onChange={(e) => setClienteCedula(e.target.value)}
                    required
                  />
                </div>
              )}
            </div>

            {/* MÉTODO DE PAGO */}
            <div style={{ marginBottom: '1.25rem' }}>
              <label className="form-label" style={{ fontSize: '0.85rem', fontWeight: 'bold' }}>Forma de Pago</label>
              <select
                className="form-control"
                value={metodoPago}
                onChange={(e) => setMetodoPago(e.target.value as any)}
              >
                <option value="EFECTIVO">Efectivo en Caja</option>
                <option value="TRANSFERENCIA">Transferencia Bancaria</option>
              </select>
            </div>

            {/* COBRO Y VUELTO SI ES EFECTIVO */}
            {metodoPago === 'EFECTIVO' && (
              <div style={{ marginBottom: '1.25rem', backgroundColor: '#f0fdf4', padding: '0.9rem', borderRadius: 'var(--radius-md)', border: '1px solid #bbf7d0' }}>
                <label className="form-label" htmlFor="m_paga" style={{ fontSize: '0.85rem', fontWeight: 'bold', color: '#166534' }}>
                  Paga con billete de ($):
                </label>
                <input
                  id="m_paga"
                  type="number"
                  step="0.01"
                  className="form-control"
                  placeholder="Ej. 20.00"
                  value={pagaCon}
                  onChange={(e) => setPagaCon(e.target.value)}
                />
                {pagaConNum > 0 && (
                  <div style={{ marginTop: '0.5rem', fontSize: '0.95rem', fontWeight: 'bold', color: cambio >= 0 ? '#15803d' : '#b91c1c' }}>
                    {pagaConNum >= cartTotal ? `Vuelto a entregar: $${cambio.toFixed(2)}` : 'Monto insuficiente'}
                  </div>
                )}
              </div>
            )}

            {/* TOTAL */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '1.3rem', fontWeight: 'bold', marginBottom: '1.25rem', borderTop: '2px solid var(--border-color)', paddingTop: '0.75rem' }}>
              <span>Total a Cobrar:</span>
              <span style={{ color: 'var(--primary-color)' }}>${cartTotal.toFixed(2)}</span>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', padding: '0.85rem', fontSize: '1.05rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
              disabled={cart.length === 0}
            >
              <DollarSign size={20} /> Completar Venta Presencial
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
export default AdminSales;
