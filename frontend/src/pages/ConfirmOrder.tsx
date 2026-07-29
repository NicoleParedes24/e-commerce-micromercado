import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { Banknote, CreditCard, CheckCircle2, ArrowLeft, MapPin, ExternalLink } from 'lucide-react';

export const ConfirmOrder: React.FC = () => {
  const { cart, cartTotal, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [metodoPago, setMetodoPago] = useState<'EFECTIVO' | 'TRANSFERENCIA'>('EFECTIVO');
  const [pagaCon, setPagaCon] = useState<number | ''>('');
  const [cambio, setCambio] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [orderSuccessData, setOrderSuccessData] = useState<any | null>(null);

  const mapsUrl = 'https://maps.app.goo.gl/QSq94wQePZi21JZn6';

  useEffect(() => {
    if (cart.length === 0 && !orderSuccessData) {
      navigate('/catalogo');
    }
  }, [cart, navigate, orderSuccessData]);

  useEffect(() => {
    if (metodoPago === 'EFECTIVO' && typeof pagaCon === 'number') {
      const vuelto = pagaCon - cartTotal;
      setCambio(vuelto > 0 ? vuelto : 0);
    } else {
      setCambio(0);
    }
  }, [pagaCon, metodoPago, cartTotal]);

  const handlePagaConChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (val === '') {
      setPagaCon('');
    } else {
      const num = parseFloat(val);
      setPagaCon(isNaN(num) ? 0 : num);
    }
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setErrorMsg('Debes iniciar sesión para confirmar tu pedido');
      return;
    }

    if (metodoPago === 'EFECTIVO' && pagaCon !== '' && pagaCon < cartTotal) {
      setErrorMsg(`El monto ingresado ($${pagaCon}) debe ser mayor o igual al total a pagar ($${cartTotal.toFixed(2)}).`);
      return;
    }

    setErrorMsg(null);
    setLoading(true);

    try {
      const orderItems = cart.map((item) => ({
        productoId: item.product.id,
        cantidad: item.quantity,
      }));

      const res = await fetch('http://localhost:3001/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          usuarioId: user.id,
          metodoPago,
          pagaCon: metodoPago === 'EFECTIVO' && pagaCon !== '' ? pagaCon : undefined,
          cambio: metodoPago === 'EFECTIVO' && pagaCon !== '' ? cambio : undefined,
          items: orderItems,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Error al procesar el pedido. Revisa el stock disponible.');
      }

      const createdOrder = await res.json();
      clearCart();
      // Mostrar pantalla modal/éxito con el mapa inmediatamente
      setOrderSuccessData(createdOrder);
    } catch (err: any) {
      setErrorMsg(err.message || 'Ocurrió un error inesperado al procesar tu reserva.');
    } finally {
      setLoading(false);
    }
  };

  // PANTALLA DE ÉXITO TRAS DAR CLIC EN CONFIRMAR RESERVA (MUESTRA EL MAPA DE RETIRO)
  if (orderSuccessData) {
    return (
      <div style={{ maxWidth: '800px', margin: '0 auto', textAlign: 'center', padding: '2rem 1rem' }}>
        <div style={{
          backgroundColor: 'var(--bg-card)',
          padding: '2.5rem',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border-color)',
          boxShadow: 'var(--shadow-md)'
        }}>
          <CheckCircle2 size={64} style={{ color: 'var(--success)', margin: '0 auto 1rem auto' }} />
          <h2 style={{ fontSize: '1.8rem', color: 'var(--success)', marginBottom: '0.5rem' }}>¡Reserva Confirmada con Éxito!</h2>
          <p style={{ fontSize: '1.1rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
            Tu código de reserva es: <strong style={{ color: 'var(--primary-color)', fontFamily: 'monospace', fontSize: '1.3rem' }}>{orderSuccessData.codigoPedido}</strong>
          </p>

          {/* 🗺️ MAPA INTERACTIVO DE UBICACIÓN PARA IR A RETIRAR */}
          <div style={{
            backgroundColor: 'var(--bg-app)',
            padding: '1.5rem',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-color)',
            textAlign: 'left',
            marginBottom: '2rem'
          }}>
            <h4 style={{ fontSize: '1.1rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--primary-color)', marginBottom: '0.5rem' }}>
              <MapPin size={22} /> Ubicación para Retirar tu Pedido (Comercial Otavalo)
            </h4>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
              Preséntate en nuestro local comercial con tu código de pedido para retirar tus productos y cancelar en caja.
            </p>

            <div style={{ borderRadius: 'var(--radius-md)', overflow: 'hidden', height: '260px', marginBottom: '1rem', border: '1px solid var(--border-color)' }}>
              <iframe
                title="Ubicación Comercial Otavalo"
                src="https://maps.google.com/maps?q=0.2307775,-78.2618991&z=17&output=embed"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen={false}
                loading="lazy"
              />
            </div>

            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontWeight: 'bold', width: '100%', justifyContent: 'center' }}
            >
              Abrir Navegación GPS en Google Maps <ExternalLink size={16} />
            </a>
          </div>

          <button onClick={() => navigate('/mis-pedidos')} className="btn btn-primary" style={{ padding: '0.8rem 2rem', fontSize: '1.05rem', fontWeight: 'bold' }}>
            Ir a Mis Reservas
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
      <button onClick={() => navigate('/carrito')} className="btn btn-secondary" style={{ marginBottom: '1.5rem' }}>
        <ArrowLeft size={16} /> Volver al Carrito
      </button>

      <h2 style={{ marginBottom: '1.5rem' }}>Confirmar Reserva de Stock</h2>

      {errorMsg && (
        <div className="alert alert-danger" style={{ marginBottom: '1.5rem' }}>
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleConfirm} className="checkout-grid">
        <div className="checkout-card">
          <h3 style={{ marginBottom: '1.5rem', fontSize: '1.25rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
            Información del Cliente
          </h3>
          
          <div className="form-group">
            <label className="form-label">Nombre Completo</label>
            <input type="text" className="form-control" value={user?.nombre || ''} readOnly disabled />
          </div>

          <div className="form-group">
            <label className="form-label">Cédula o RUC</label>
            <input type="text" className="form-control" value={user?.cedulaRuc || ''} readOnly disabled />
          </div>

          <h3 style={{ marginTop: '2rem', marginBottom: '1rem', fontSize: '1.25rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
            Método de Pago en Tienda
          </h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1rem' }}>
            Selecciona cómo pagarás cuando retires tus artículos físicamente en el local.
          </p>

          <div className="payment-options">
            <div
              className={`payment-option-card ${metodoPago === 'EFECTIVO' ? 'selected' : ''}`}
              onClick={() => {
                setMetodoPago('EFECTIVO');
                setPagaCon('');
              }}
            >
              <Banknote size={24} />
              <span style={{ fontWeight: '600' }}>Efectivo</span>
            </div>

            <div
              className={`payment-option-card ${metodoPago === 'TRANSFERENCIA' ? 'selected' : ''}`}
              onClick={() => setMetodoPago('TRANSFERENCIA')}
            >
              <CreditCard size={24} />
              <span style={{ fontWeight: '600' }}>Transferencia Bancaria</span>
            </div>
          </div>

          {metodoPago === 'EFECTIVO' && (
            <div style={{ padding: '1.25rem', backgroundColor: 'var(--bg-app)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
              <div className="form-group" style={{ marginBottom: '0.75rem' }}>
                <label className="form-label" htmlFor="pagaCon">¿Con cuánto efectivo vas a pagar? (Opcional)</label>
                <input
                  id="pagaCon"
                  type="number"
                  step="0.01"
                  className="form-control"
                  placeholder="Ej. 20.00"
                  value={pagaCon}
                  onChange={handlePagaConChange}
                />
              </div>

              {typeof pagaCon === 'number' && pagaCon >= cartTotal && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', color: 'var(--success)', marginTop: '0.5rem', fontSize: '0.95rem' }}>
                  <span>Vuelto estimado a recibir en caja:</span>
                  <span>${cambio.toFixed(2)}</span>
                </div>
              )}
            </div>
          )}

          {/* UBICACIÓN PREVIA */}
          <div style={{ marginTop: '2rem', marginBottom: '1.5rem', padding: '1.25rem', backgroundColor: 'var(--bg-app)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
            <h4 style={{ fontSize: '1rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--primary-color)', marginBottom: '0.4rem' }}>
              📍 Punto de Retiro (Comercial Otavalo)
            </h4>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
              Una vez confirmada tu reserva, pasarás a retirar tus artículos en nuestro local comercial.
            </p>
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem' }}
            >
              🗺️ Ver ubicación en Google Maps
            </a>
          </div>

          {metodoPago === 'TRANSFERENCIA' && (
            <div style={{ padding: '1.25rem', backgroundColor: 'var(--bg-app)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              <p style={{ fontWeight: '600', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>Datos para Transferencia:</p>
              <p>Banco: Banco Pichincha</p>
              <p>Tipo de Cuenta: Ahorros</p>
              <p>Número de Cuenta: 2200123456</p>
              <p>A nombre de: Comercial Otavalo Cía. Ltda.</p>
            </div>
          )}
        </div>

        <div className="checkout-card">
          <h3 style={{ marginBottom: '1.5rem', fontSize: '1.25rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
            Resumen del Pedido
          </h3>

          <div className="cart-summary-list" style={{ maxHeight: '250px', overflowY: 'auto', marginBottom: '1.5rem' }}>
            {cart.map((item) => (
              <div key={item.product.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.75rem', paddingRight: '0.5rem' }}>
                <div>
                  <div style={{ fontWeight: '600' }}>{item.product.nombre}</div>
                  <div style={{ color: 'var(--text-secondary)' }}>Cantidad: {item.quantity}</div>
                </div>
                <div style={{ fontWeight: '600' }}>
                  ${(item.product.precio * item.quantity).toFixed(2)}
                </div>
              </div>
            ))}
          </div>

          <div style={{ borderTop: '2px solid var(--border-color)', paddingTop: '1rem', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '1.2rem' }}>
              <span>Total a Pagar en Caja:</span>
              <span style={{ color: 'var(--primary-color)' }}>${cartTotal.toFixed(2)}</span>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', padding: '0.85rem', fontSize: '1.05rem', fontWeight: 'bold' }}
            disabled={loading}
          >
            {loading ? 'Procesando Reserva...' : 'Confirmar Reserva de Stock'}
          </button>
        </div>
      </form>
    </div>
  );
};
export default ConfirmOrder;
