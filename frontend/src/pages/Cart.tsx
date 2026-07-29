import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useCart } from '../contexts/CartContext';
import { Plus, Minus, Trash2, ArrowLeft, ArrowRight } from 'lucide-react';

export const Cart: React.FC = () => {
  const { cart, updateQuantity, removeFromCart, cartTotal } = useCart();
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleQtyChange = (productId: number, newQty: number) => {
    setErrorMsg(null);
    const error = updateQuantity(productId, newQty);
    if (error) {
      setErrorMsg(error);
    }
  };

  if (cart.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '5rem 2rem', backgroundColor: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-md)' }}>
        <h2 style={{ marginBottom: '1rem' }}>Tu carrito está vacío</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>Explora nuestro catálogo para reservar tus productos.</p>
        <Link to="/catalogo" className="btn btn-primary">
          <ArrowLeft size={16} /> Ver Catálogo
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h2 style={{ marginBottom: '1.5rem' }}>Tu Carrito de Compras</h2>

      {errorMsg && (
        <div className="alert alert-warning" style={{ marginBottom: '1.5rem' }}>
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="cart-page">
        <div className="cart-items-container">
          {cart.map((item) => (
            <div key={item.product.id} className="cart-item">
              <img
                src={item.product.imagenUrl || 'https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=400'}
                alt={item.product.nombre}
                className="cart-item-img"
              />
              
              <div className="cart-item-details">
                <h4 className="cart-item-name">{item.product.nombre}</h4>
                
                <p className="cart-item-price">${item.product.precio.toFixed(2)}</p>
              </div>

              <div className="cart-item-quantity">
                <button
                  type="button"
                  className="quantity-btn"
                  onClick={() => handleQtyChange(item.product.id, item.quantity - 1)}
                >
                  <Minus size={14} />
                </button>
                <input
                  type="text"
                  className="quantity-input"
                  value={item.quantity}
                  readOnly
                />
                <button
                  type="button"
                  className="quantity-btn"
                  onClick={() => handleQtyChange(item.product.id, item.quantity + 1)}
                  disabled={item.quantity >= item.product.stockDisponible}
                >
                  <Plus size={14} />
                </button>
              </div>

              <div style={{ width: '80px', textAlign: 'right', fontWeight: 'bold' }}>
                ${(item.product.precio * item.quantity).toFixed(2)}
              </div>

              <button
                type="button"
                className="btn-remove"
                onClick={() => removeFromCart(item.product.id)}
                title="Eliminar producto"
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))}
        </div>

        <div className="cart-summary-card">
          <h3 className="summary-title">Resumen de Reserva</h3>
          
          <div className="summary-row">
            <span>Productos ({cart.reduce((acc, i) => acc + i.quantity, 0)})</span>
            <span>${cartTotal.toFixed(2)}</span>
          </div>

          <div className="summary-row">
            <span>Método de Entrega</span>
            <span style={{ fontWeight: '600', color: 'var(--primary-color)' }}>Retiro Presencial</span>
          </div>

          <div className="summary-total">
            <span>Total a pagar:</span>
            <span>${cartTotal.toFixed(2)}</span>
          </div>

          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', margin: '1rem 0', textAlign: 'center' }}>
            * El pago se realiza 100% presencial en el local físico al momento del retiro.
          </p>

          <button
            onClick={() => navigate('/confirmar-pedido')}
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '1rem' }}
          >
            Proceder al Checkout <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};
export default Cart;
