import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Calendar, CreditCard, Clock, MapPin, Eye, X, CheckCircle2, AlertCircle, XCircle, ExternalLink } from 'lucide-react';

interface OrderDetail {
  id: number;
  productoId: number;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  producto: {
    nombre: string;

    imagenUrl: string;
  };
}

interface Order {
  id: number;
  codigoPedido: string;
  fechaCreacion: string;
  total: number;
  estado: 'PENDIENTE' | 'COMPLETADO' | 'CANCELADO';
  metodoPago: 'EFECTIVO' | 'TRANSFERENCIA';
  pagaCon: number | null;
  cambio: number | null;
  tiempoEstimado: string;
  detalles: OrderDetail[];
}

export const MyOrders: React.FC = () => {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const mapsUrl = 'https://maps.app.goo.gl/QSq94wQePZi21JZn6';

  useEffect(() => {
    if (user) {
      fetchOrders();
    }
  }, [user]);

  const fetchOrders = async () => {
    try {
      const res = await fetch(`http://localhost:3001/api/orders/user/${user?.id}`);
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
      }
    } catch (e) {
      console.error('Error al obtener pedidos', e);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelOrder = async (orderId: number) => {
    if (!window.confirm('¿Estás seguro de cancelar esta reserva? El stock reservado se liberará.')) return;
    try {
      const res = await fetch(`http://localhost:3001/api/orders/${orderId}/cancel`, {
        method: 'POST',
      });
      if (res.ok) {
        setMsg('Tu reserva ha sido cancelada exitosamente.');
        setSelectedOrder(null);
        fetchOrders();
        setTimeout(() => setMsg(null), 4000);
      } else {
        const err = await res.json();
        alert(err.message || 'No se pudo cancelar el pedido.');
      }
    } catch (e) {
      alert('Error de conexión al cancelar reserva.');
    }
  };

  const getBadgeClass = (estado: string) => {
    switch (estado) {
      case 'PENDIENTE': return 'badge-pending';
      case 'COMPLETADO': return 'badge-completed';
      case 'CANCELADO': return 'badge-cancelled';
      default: return '';
    }
  };

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '3rem' }}><h3>Cargando historial de pedidos...</h3></div>;
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
        <div>
          <h2>Mis Pedidos y Reservas</h2>
          <p style={{ color: 'var(--text-secondary)' }}>Consulta el estado de tus compras, la fecha/hora exacta de retiro o revisa la ubicación del local.</p>
        </div>

        <button
          onClick={() => setShowLocationModal(true)}
          className="btn btn-secondary"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontWeight: 'bold' }}
        >
          <MapPin size={18} style={{ color: 'var(--primary-color)' }} /> Ver Ubicación del Local
        </button>
      </div>

      {msg && (
        <div className="alert alert-success" style={{ marginBottom: '1.5rem' }}>
          <span>{msg}</span>
        </div>
      )}

      {orders.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem 2rem', backgroundColor: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '1.1rem' }}>Aún no tienes pedidos registrados.</p>
          <a href="/catalogo" className="btn btn-primary">Ir al Catálogo</a>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {orders.map((o) => {
            const isConfirmedTime = o.tiempoEstimado && o.tiempoEstimado !== 'Pendiente de confirmación';
            const isPending = o.estado === 'PENDIENTE';

            return (
              <div key={o.id} className="card" style={{ padding: '1.5rem', position: 'relative' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.4rem' }}>
                      <h3 style={{ fontSize: '1.2rem', margin: 0, fontFamily: 'monospace' }}>{o.codigoPedido}</h3>
                      <span className={`badge ${getBadgeClass(o.estado)}`}>{o.estado}</span>
                    </div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                        <Calendar size={14} /> Reservado: {new Date(o.fechaCreacion).toLocaleString('es-EC')}
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                        <CreditCard size={14} /> Pago: {o.metodoPago}
                      </span>
                    </div>
                  </div>

                  <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.5rem' }}>
                    <div style={{ fontSize: '1.3rem', fontWeight: 'bold', color: 'var(--primary-color)' }}>
                      ${o.total.toFixed(2)}
                    </div>
                    
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <button
                        onClick={() => setSelectedOrder(o)}
                        className="btn btn-secondary"
                        style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                      >
                        <Eye size={14} /> Ver Productos ({o.detalles.length})
                      </button>

                      <button
                        onClick={() => setShowLocationModal(true)}
                        className="btn btn-secondary"
                        style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                      >
                        <MapPin size={14} /> Ver Ubicación
                      </button>

                      {isPending && (
                        <button
                          onClick={() => handleCancelOrder(o.id)}
                          className="btn btn-danger"
                          style={{ padding: '0.3rem 0.6rem', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                        >
                          <XCircle size={14} /> Cancelar Reserva
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* ALERTA DESTACADA DE TIEMPO Y FECHA DE RETIRO */}
                {isPending && (
                  <div style={{
                    marginTop: '1rem',
                    padding: '1rem',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: isConfirmedTime ? '#f0fdf4' : '#fffbeb',
                    border: `1px solid ${isConfirmedTime ? '#bbf7d0' : '#fef3c7'}`,
                    color: isConfirmedTime ? '#166534' : '#92400e',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.75rem'
                  }}>
                    {isConfirmedTime ? (
                      <CheckCircle2 size={24} style={{ color: '#16a34a', flexShrink: 0, marginTop: '2px' }} />
                    ) : (
                      <Clock size={24} style={{ color: '#d97706', flexShrink: 0, marginTop: '2px' }} />
                    )}
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 'bold', fontSize: '1rem', marginBottom: '0.2rem' }}>
                        {isConfirmedTime
                          ? '¡Tu pedido está confirmado para retiro!'
                          : 'Tu reserva está siendo procesada'}
                      </div>
                      <div style={{ fontSize: '0.95rem' }}>
                        {isConfirmedTime ? (
                          <>
                            Puedes pasar a retirar tu pedido el: <strong style={{ backgroundColor: '#dcfce7', padding: '0.2rem 0.5rem', borderRadius: '4px', border: '1px solid #86efac', color: '#14532d' }}>{o.tiempoEstimado}</strong>
                          </>
                        ) : (
                          'El equipo de Comercial Otavalo está verificando el pedido. Muy pronto verás la fecha y hora de entrega asignada.'
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => setShowLocationModal(true)}
                      className="btn btn-secondary"
                      style={{ fontSize: '0.8rem', padding: '0.3rem 0.6rem', display: 'inline-flex', alignItems: 'center', gap: '0.3rem', whiteSpace: 'nowrap' }}
                    >
                      <MapPin size={14} /> ¿Dónde retirar?
                    </button>
                  </div>
                )}

                {o.estado === 'COMPLETADO' && (
                  <div style={{ marginTop: '0.75rem', fontSize: '0.85rem', color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <CheckCircle2 size={16} /> Entregado y cancelado en local comercial.
                  </div>
                )}

                {o.estado === 'CANCELADO' && (
                  <div style={{ marginTop: '0.75rem', fontSize: '0.85rem', color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <XCircle size={16} /> Pedido cancelado.
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Detalle de Pedido */}
      {selectedOrder && (
        <div className="modal-overlay" onClick={() => setSelectedOrder(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '550px' }}>
            <div className="modal-header">
              <h3>Detalle Reserva {selectedOrder.codigoPedido}</h3>
              <button type="button" onClick={() => setSelectedOrder(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>
            <div className="modal-body">
              <div style={{ marginBottom: '1rem', fontSize: '0.9rem' }}>
                <p><strong>Estado:</strong> <span className={`badge ${getBadgeClass(selectedOrder.estado)}`}>{selectedOrder.estado}</span></p>
                <p style={{ marginTop: '0.3rem' }}><strong>Fecha y Hora Programada:</strong> {selectedOrder.tiempoEstimado}</p>
                <p style={{ marginTop: '0.3rem' }}><strong>Método de Pago:</strong> {selectedOrder.metodoPago}</p>
              </div>

              <h4 style={{ fontSize: '0.95rem', fontWeight: 'bold', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>Productos Solicitados:</h4>
              {selectedOrder.detalles.map((d) => (
                <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.4rem 0', borderBottom: '1px solid var(--bg-app)', fontSize: '0.9rem' }}>
                  <span>{d.producto?.nombre || 'Producto'} (x{d.cantidad})</span>
                  <span style={{ fontWeight: 'bold' }}>${d.subtotal.toFixed(2)}</span>
                </div>
              ))}

              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '1.1rem', marginTop: '1rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border-color)' }}>
                <span>Total:</span>
                <span style={{ color: 'var(--primary-color)' }}>${selectedOrder.total.toFixed(2)}</span>
              </div>
            </div>

            <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
              {selectedOrder.estado === 'PENDIENTE' ? (
                <button
                  type="button"
                  onClick={() => handleCancelOrder(selectedOrder.id)}
                  className="btn btn-danger"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                >
                  <XCircle size={14} /> Cancelar esta Reserva
                </button>
              ) : <div />}
              <button type="button" onClick={() => setSelectedOrder(null)} className="btn btn-secondary">Cerrar</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CON EL MAPA Y UBICACIÓN EXACTA DE COMERCIAL OTAVALO */}
      {showLocationModal && (
        <div className="modal-overlay" onClick={() => setShowLocationModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '650px' }}>
            <div className="modal-header">
              <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--primary-color)' }}>
                <MapPin size={22} /> Ubicación del Local Comercial Otavalo
              </h3>
              <button type="button" onClick={() => setShowLocationModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <div className="modal-body" style={{ padding: '1.5rem' }}>
              <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                Visítanos en nuestro local comercial para retirar tus compras o realizar pagos presenciales en caja.
              </p>

              <div style={{ borderRadius: 'var(--radius-md)', overflow: 'hidden', height: '300px', marginBottom: '1.25rem', border: '1px solid var(--border-color)' }}>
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
                className="btn btn-primary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontWeight: 'bold', width: '100%', justifyContent: 'center', padding: '0.75rem' }}
              >
                Abrir Navegación GPS en Google Maps <ExternalLink size={18} />
              </a>
            </div>

            <div className="modal-footer">
              <button type="button" onClick={() => setShowLocationModal(false)} className="btn btn-secondary">
                Cerrar Mapa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default MyOrders;
