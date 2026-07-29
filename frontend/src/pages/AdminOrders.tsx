import React, { useEffect, useState } from 'react';
import { Search, Eye, Check, X, Clock, AlertCircle, Bell, Calendar } from 'lucide-react';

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
  usuario: {
    nombre: string;
    cedulaRuc: string;
    email: string;
    telefono: string;
  };
  detalles: OrderDetail[];
}

export const AdminOrders: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('Todos');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  
  // Selector de fecha y hora nativo (datetime-local) y texto amigable
  const [mDate, setMDate] = useState('');
  const [mTime, setMTime] = useState('');
  const [dateError, setDateError] = useState<string | null>(null);

  useEffect(() => {
    fetchOrders();

    const interval = setInterval(() => {
      fetchOrders(true);
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  // Calcular mínimo de fecha (Hoy YYYY-MM-DD) y hora actual para validación
  const now = new Date();
  const todayYMD = now.toISOString().split('T')[0];
  const currentHours = String(now.getHours()).padStart(2, '0');
  const currentMinutes = String(now.getMinutes()).padStart(2, '0');
  const currentTimeHHMM = `${currentHours}:${currentMinutes}`;

  const fetchOrders = async (isBackground = false) => {
    if (!isBackground) setLoading(true);
    try {
      const res = await fetch('http://localhost:3001/api/orders');
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
      }
    } catch (e) {
      console.error('Error al cargar pedidos', e);
    } finally {
      if (!isBackground) setLoading(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (search.trim() === '') {
      fetchOrders();
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`http://localhost:3001/api/orders/search?term=${search}`);
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
      }
    } catch (e) {
      console.error('Error en búsqueda', e);
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteOrder = async (orderId: number) => {
    if (!window.confirm('¿Confirmar pago y entrega física del pedido?')) return;
    try {
      const res = await fetch(`http://localhost:3001/api/orders/${orderId}/complete`, {
        method: 'POST',
      });
      if (res.ok) {
        setSuccessMsg('Pedido completado. Inventario rebajado definitivamente.');
        setSelectedOrder(null);
        fetchOrders();
        setTimeout(() => setSuccessMsg(null), 3000);
      }
    } catch (e) {
      alert('Error al completar pedido');
    }
  };

  const handleCancelOrder = async (orderId: number) => {
    if (!window.confirm('¿Confirmar cancelación? El stock reservado será devuelto al disponible.')) return;
    try {
      const res = await fetch(`http://localhost:3001/api/orders/${orderId}/cancel`, {
        method: 'POST',
      });
      if (res.ok) {
        setSuccessMsg('Pedido cancelado. Stock liberado con éxito.');
        setSelectedOrder(null);
        fetchOrders();
        setTimeout(() => setSuccessMsg(null), 3000);
      }
    } catch (e) {
      alert('Error al cancelar pedido');
    }
  };

  const handleSavePrepDateTime = async (orderId: number, customValue?: string) => {
    setDateError(null);
    let textToSet = '';

    if (customValue) {
      textToSet = customValue;
    } else {
      if (!mDate || !mTime) {
        setDateError('Debes seleccionar una fecha y una hora válidas.');
        return;
      }

      // Crear objeto fecha seleccionado para validar que no sea del pasado
      const selectedDateTime = new Date(`${mDate}T${mTime}:00`);
      const currentDateTime = new Date();

      if (selectedDateTime < currentDateTime) {
        setDateError(`⚠️ La fecha/hora seleccionada (${selectedDateTime.toLocaleString('es-EC')}) ya pasó. Por favor elige una hora futura.`);
        return;
      }

      // Formatear texto amigable para mostrar al cliente (Ej. "Lun, 27 Jul a las 14:30")
      const dateFormatted = selectedDateTime.toLocaleDateString('es-EC', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
      const timeFormatted = selectedDateTime.toLocaleTimeString('es-EC', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });

      textToSet = `${dateFormatted} a las ${timeFormatted}`;
    }

    try {
      const res = await fetch(`http://localhost:3001/api/orders/${orderId}/prep-time`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tiempoEstimado: textToSet }),
      });

      if (res.ok) {
        setSuccessMsg(`Fecha/Hora asignada correctamente: "${textToSet}"`);
        fetchOrders();
        // Cerrar el modal tras confirmar la fecha/hora
        setSelectedOrder(null);
        setMDate('');
        setMTime('');
        setTimeout(() => setSuccessMsg(null), 3000);
      }
    } catch (e) {
      alert('Error al actualizar fecha y hora');
    }
  };

  const setQuickMinutes = (mins: number) => {
    setDateError(null);
    const target = new Date(Date.now() + mins * 60 * 1000);
    const dateFormatted = target.toLocaleDateString('es-EC', {
      weekday: 'short',
      day: 'numeric',
      month: 'short'
    });
    const timeFormatted = target.toLocaleTimeString('es-EC', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
    const text = `Hoy (${dateFormatted}) en ${mins} min (a las ${timeFormatted})`;
    if (selectedOrder) {
      handleSavePrepDateTime(selectedOrder.id, text);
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

  const pendingCount = orders.filter((o) => o.estado === 'PENDIENTE').length;

  const filteredOrders = orders.filter((o) => {
    return statusFilter === 'Todos' || o.estado === statusFilter;
  });

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '3rem' }}><h3>Cargando pedidos...</h3></div>;
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            Control de Pedidos y Entregas
            {pendingCount > 0 && (
              <span className="pulse-badge" style={{
                backgroundColor: '#ef4444',
                color: '#fff',
                fontSize: '0.8rem',
                padding: '0.25rem 0.6rem',
                borderRadius: '12px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem'
              }}>
                <Bell size={14} /> {pendingCount} PENDIENTES
              </span>
            )}
          </h2>
          <p style={{ color: 'var(--text-secondary)' }}>Atiende reservas de clientes, asigna con calendario la fecha/hora de retiro y procesa cobros en caja.</p>
        </div>
      </div>

      {pendingCount > 0 && (
        <div className="alert alert-danger" style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b' }}>
          <AlertCircle size={20} />
          <span><strong>Atención requerida:</strong> Tienes {pendingCount} pedido(s) pendiente(s) por responder o entregar.</span>
        </div>
      )}

      {successMsg && (
        <div className="alert alert-success" style={{ marginBottom: '1.5rem' }}>
          <span>{successMsg}</span>
        </div>
      )}

      {/* Panel de filtros y búsqueda */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1.5rem' }}>
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '0.5rem', width: '100%', maxWidth: '450px' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={18} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-secondary)' }} />
            <input
              type="text"
              placeholder="Buscar por código (ORD-...) o cédula/RUC..."
              className="form-control"
              style={{ paddingLeft: '2.5rem' }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-secondary">Buscar</button>
        </form>

        <div className="tab-container" style={{ margin: 0, borderBottom: 'none' }}>
          {['Todos', 'PENDIENTE', 'COMPLETADO', 'CANCELADO'].map((st) => (
            <button
              key={st}
              className={`tab-btn ${statusFilter === st ? 'active' : ''}`}
              onClick={() => setStatusFilter(st)}
              style={{ fontSize: '0.85rem' }}
            >
              {st} {st === 'PENDIENTE' && pendingCount > 0 ? `(${pendingCount})` : ''}
            </button>
          ))}
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem 2rem', backgroundColor: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-color)' }}>
          <p style={{ color: 'var(--text-secondary)' }}>No se encontraron pedidos con los filtros aplicados.</p>
        </div>
      ) : (
        <div className="table-container">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Cliente</th>
                <th>Cédula/RUC</th>
                <th>Fecha Reserva</th>
                <th>Total</th>
                <th>Pago</th>
                <th>Estado</th>
                <th>Fecha / Hora Retiro Asignada</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((o) => {
                const isUnconfirmed = o.estado === 'PENDIENTE' && o.tiempoEstimado === 'Pendiente de confirmación';
                return (
                  <tr key={o.id} style={{ backgroundColor: isUnconfirmed ? '#fffbeb' : 'transparent' }}>
                    <td style={{ fontWeight: 'bold', fontFamily: 'monospace' }}>{o.codigoPedido}</td>
                    <td>{o.usuario?.nombre || 'Cliente General'}</td>
                    <td>{o.usuario?.cedulaRuc || 'N/A'}</td>
                    <td>
                      <div>{new Date(o.fechaCreacion).toLocaleDateString('es-EC')}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 'bold' }}>{new Date(o.fechaCreacion).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', hour12: true })}</div>
                      {o.estado === 'PENDIENTE' && (() => { const mins = Math.floor((Date.now() - new Date(o.fechaCreacion).getTime()) / 60000); const hrs = Math.floor(mins / 60); const m = mins % 60; return <div style={{ fontSize: '0.7rem', color: mins > 30 ? 'var(--danger)' : 'var(--warning)', fontWeight: 'bold', marginTop: '2px' }}>⏱ Hace {hrs > 0 ? `${hrs}h ${m}m` : `${m} min`}</div>; })()}
                    </td>
                    <td style={{ fontWeight: '700' }}>${o.total.toFixed(2)}</td>
                    <td>
                      {o.metodoPago === 'EFECTIVO' ? (
                        <span className="badge" style={{ backgroundColor: '#dcfce7', color: '#15803d' }}>Efectivo</span>
                      ) : (
                        <span className="badge" style={{ backgroundColor: '#e0f2fe', color: '#0369a1' }}>Transferencia</span>
                      )}
                    </td>
                    <td>
                      <span className={`badge ${getBadgeClass(o.estado)}`}>{o.estado}</span>
                    </td>
                    <td>
                      {isUnconfirmed ? (
                        <span style={{ color: '#d97706', fontWeight: 'bold', fontSize: '0.85rem' }}>⚠️ Sin Fecha/Hora Asignada</span>
                      ) : (
                        <span>{o.tiempoEstimado}</span>
                      )}
                    </td>
                    <td>
                      <button
                        onClick={() => {
                          setSelectedOrder(o);
                          setDateError(null);
                          setMDate(todayYMD);
                          setMTime('');
                        }}
                        className={`btn ${isUnconfirmed ? 'btn-primary' : 'btn-secondary'}`}
                        style={{ padding: '0.4rem 0.6rem', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                      >
                        <Eye size={14} /> {isUnconfirmed ? 'Asignar Fecha/Hora' : 'Atender'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL DE ATENCIÓN DE PEDIDO CON SELECTOR VALIDADOR DE FECHA/HORA */}
      {selectedOrder && (
        <div className="modal-overlay" onClick={() => setSelectedOrder(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '620px' }}>
            <div className="modal-header">
              <h3>Pedido {selectedOrder.codigoPedido}</h3>
              <span className={`badge ${getBadgeClass(selectedOrder.estado)}`}>{selectedOrder.estado}</span>
            </div>

            <div className="modal-body" style={{ padding: '1.5rem' }}>
              {/* Información del Cliente */}
              <div style={{ marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 'bold', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Información del Cliente</h4>
                <p><strong>Nombre:</strong> {selectedOrder.usuario?.nombre || 'Consumidor Final'}</p>
                <p><strong>Cédula / RUC:</strong> {selectedOrder.usuario?.cedulaRuc || 'N/A'}</p>
                <p><strong>Teléfono:</strong> {selectedOrder.usuario?.telefono || 'No registrado'}</p>
                <p><strong>Correo:</strong> {selectedOrder.usuario?.email || 'N/A'}</p>
                <div style={{ marginTop: '0.5rem', padding: '0.5rem 0.75rem', backgroundColor: '#f0f9ff', borderRadius: 'var(--radius-sm)', border: '1px solid #bae6fd' }}>
                  <strong style={{ color: '#0369a1' }}>Pedido realizado:</strong>{' '}
                  <span style={{ fontWeight: '600' }}>{new Date(selectedOrder.fechaCreacion).toLocaleString('es-EC', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true })}</span>
                  {selectedOrder.estado === 'PENDIENTE' && (() => { const mins = Math.floor((Date.now() - new Date(selectedOrder.fechaCreacion).getTime()) / 60000); const hrs = Math.floor(mins / 60); const m = mins % 60; return <span style={{ marginLeft: '0.5rem', color: mins > 30 ? '#dc2626' : '#d97706', fontWeight: 'bold', fontSize: '0.85rem' }}>⏱ Hace {hrs > 0 ? `${hrs}h ${m}m` : `${m} min`}</span>; })()}
                </div>
              </div>

              {/* Lógica Validadora de Fecha y Hora Futura (Solo PENDIENTE) */}
              {selectedOrder.estado === 'PENDIENTE' && (
                <div style={{ marginBottom: '1.5rem', backgroundColor: '#f0f9ff', padding: '1.25rem', borderRadius: 'var(--radius-md)', border: '1px solid #bae6fd' }}>
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#0369a1', fontWeight: 'bold', fontSize: '0.95rem', marginBottom: '0.75rem' }}>
                    <Calendar size={18} /> Programar Fecha y Hora VÁLIDA de Retiro
                  </label>

                  {dateError && (
                    <div style={{ backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', padding: '0.6rem', borderRadius: 'var(--radius-sm)', fontSize: '0.85rem', marginBottom: '0.75rem', fontWeight: 'bold' }}>
                      {dateError}
                    </div>
                  )}

                  {/* Acceso Rápido por Minutos Futuros */}
                  <div style={{ marginBottom: '0.85rem' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.3rem', fontWeight: 'bold' }}>RESPUESTAS RÁPIDAS (DESDE AHORA MISMO):</div>
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <button type="button" className="btn btn-secondary" style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem', backgroundColor: '#e0f2fe', color: '#0369a1', border: '1px solid #7dd3fc' }} onClick={() => setQuickMinutes(15)}>
                        +15 Minutos
                      </button>
                      <button type="button" className="btn btn-secondary" style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem', backgroundColor: '#e0f2fe', color: '#0369a1', border: '1px solid #7dd3fc' }} onClick={() => setQuickMinutes(30)}>
                        +30 Minutos
                      </button>
                      <button type="button" className="btn btn-secondary" style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem', backgroundColor: '#e0f2fe', color: '#0369a1', border: '1px solid #7dd3fc' }} onClick={() => setQuickMinutes(60)}>
                        +1 Hora
                      </button>
                    </div>
                  </div>

                  {/* Selección Manual con Calendario y Selector de Hora */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
                    <div>
                      <label style={{ fontSize: '0.8rem', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Seleccionar Día:</label>
                      <input
                        type="date"
                        className="form-control"
                        min={todayYMD}
                        value={mDate}
                        onChange={(e) => {
                          setDateError(null);
                          setMDate(e.target.value);
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '0.8rem', fontWeight: 'bold', color: 'var(--text-secondary)' }}>Seleccionar Hora:</label>
                      <input
                        type="time"
                        className="form-control"
                        min={mDate === todayYMD ? currentTimeHHMM : undefined}
                        value={mTime}
                        onChange={(e) => {
                          setDateError(null);
                          setMTime(e.target.value);
                        }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ width: '100%', fontWeight: 'bold' }}
                    onClick={() => handleSavePrepDateTime(selectedOrder.id)}
                  >
                    Confirmar Fecha y Hora Programada
                  </button>
                </div>
              )}

              {/* Detalle de Pago en Caja */}
              <div style={{ marginBottom: '1.5rem', backgroundColor: 'var(--bg-app)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                <h4 style={{ fontSize: '0.9rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>Cobro en Caja</h4>
                <p><strong>Método de Pago:</strong> {selectedOrder.metodoPago === 'EFECTIVO' ? 'Efectivo en Local' : 'Transferencia Bancaria'}</p>
                
                {selectedOrder.metodoPago === 'EFECTIVO' && (
                  <div style={{ marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                    <p><strong>Paga con billete de:</strong> ${selectedOrder.pagaCon ? selectedOrder.pagaCon.toFixed(2) : 'No especificado'}</p>
                    {selectedOrder.cambio !== null && (
                      <p style={{ color: 'var(--success)', fontWeight: 'bold' }}>
                        Cambio (Vuelto) a entregar: ${selectedOrder.cambio.toFixed(2)}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Desglose de Productos */}
              <div style={{ marginBottom: '1rem' }}>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 'bold', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Productos Solicitados</h4>
                {selectedOrder.detalles.map((d) => (
                  <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', padding: '0.4rem 0', borderBottom: '1px solid var(--bg-app)' }}>
                    <span>{d.producto?.nombre || 'Producto'} <strong>(x{d.cantidad})</strong></span>
                    <span style={{ fontWeight: '600' }}>${d.subtotal.toFixed(2)}</span>
                  </div>
                ))}

                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: '800', fontSize: '1.1rem', marginTop: '1rem', borderTop: '1px solid var(--border-color)', paddingTop: '0.75rem' }}>
                  <span>Monto Total a Cobrar:</span>
                  <span style={{ color: 'var(--primary-color)' }}>${selectedOrder.total.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
              <div>
                {selectedOrder.estado === 'PENDIENTE' && (
                  <button
                    type="button"
                    onClick={() => handleCancelOrder(selectedOrder.id)}
                    className="btn btn-danger"
                    style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                  >
                    <X size={14} /> Cancelar Pedido
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button type="button" onClick={() => setSelectedOrder(null)} className="btn btn-secondary">Cerrar</button>
                
                {selectedOrder.estado === 'PENDIENTE' && (
                  <button
                    type="button"
                    onClick={() => handleCompleteOrder(selectedOrder.id)}
                    className="btn btn-primary"
                    style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}
                  >
                    <Check size={14} /> Marcar como Entregado y Cobrado
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default AdminOrders;
