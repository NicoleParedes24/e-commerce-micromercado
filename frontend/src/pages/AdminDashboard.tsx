import React, { useEffect, useState } from 'react';
import { DollarSign, Inbox, AlertTriangle, Briefcase, Award, TrendingUp, BarChart2, Check, Clock } from 'lucide-react';

interface OrderDetail {
  id: number;
  productoId: number;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

interface PendingOrder {
  id: number;
  codigoPedido: string;
  fechaCreacion: string;
  total: number;
  estado: string;
  metodoPago: string;
  pagaCon: number | null;
  cambio: number | null;
  tiempoEstimado: string;
  usuario: {
    nombre: string;
    cedulaRuc: string;
  };
}

interface CriticalProduct {
  id: number;
  nombre: string;

  stockDisponible: number;
  stockMinimo: number;
  precio: number;
}

interface TopProduct {
  nombre: string;
  cant: number;
  img: string;
}

interface DashboardData {
  pedidosPendientes: number;
  ingresosDia: number;
  ingresosMes: number;
  valoracionInventario: number;
  productosAlertaBajoStock: number;
  productoEstrella: TopProduct | null;
  grafico7Dias: { fecha: string; total: number }[];
  topProductos: TopProduct[];
  pedidosPendientesRecientes: PendingOrder[];
  productosCriticos: CriticalProduct[];
}

export const AdminDashboard: React.FC = () => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [prepTimeInput, setPrepTimeInput] = useState<{ [key: number]: string }>({});

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const res = await fetch('http://localhost:3001/api/orders/dashboard');
      if (res.ok) {
        const result = await res.json();
        setData(result);
      }
    } catch (e) {
      console.error('Error al cargar métricas de dashboard', e);
    } finally {
      setLoading(false);
    }
  };

  // Confirmar cobro y entrega (Completar Pedido)
  const handleCompleteOrder = async (orderId: number) => {
    if (!window.confirm('¿Confirmar que el cliente pagó y retiró los productos físicamente?')) return;
    try {
      const res = await PostToApi(`orders/${orderId}/complete`);
      if (res) {
        setSuccessMsg('¡Pedido completado con éxito! Inventario actualizado.');
        fetchDashboardData();
        setTimeout(() => setSuccessMsg(null), 3000);
      }
    } catch (e) {
      alert('Error al completar pedido');
    }
  };

  // Cancelar Pedido (Liberar stock)
  const handleCancelOrder = async (orderId: number) => {
    if (!window.confirm('¿Confirmar la cancelación del pedido? Los productos volverán al stock disponible.')) return;
    try {
      const res = await PostToApi(`orders/${orderId}/cancel`);
      if (res) {
        setSuccessMsg('Pedido cancelado y stock liberado.');
        fetchDashboardData();
        setTimeout(() => setSuccessMsg(null), 3000);
      }
    } catch (e) {
      alert('Error al cancelar pedido');
    }
  };

  // Asignar tiempo de preparación estimado
  const handleUpdatePrepTime = async (orderId: number) => {
    const time = prepTimeInput[orderId];
    if (!time || time.trim() === '') {
      alert('Por favor escribe un tiempo estimado');
      return;
    }

    try {
      const res = await fetch(`http://localhost:3001/api/orders/${orderId}/prep-time`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tiempoEstimado: time }),
      });

      if (res.ok) {
        setSuccessMsg('Tiempo estimado de entrega actualizado.');
        fetchDashboardData();
        // Limpiar input
        setPrepTimeInput(prev => ({ ...prev, [orderId]: '' }));
        setTimeout(() => setSuccessMsg(null), 3000);
      }
    } catch (e) {
      alert('Error al actualizar tiempo');
    }
  };

  const PostToApi = async (path: string) => {
    const res = await fetch(`http://localhost:3001/api/${path}`, {
      method: 'POST',
    });
    if (res.ok) return await res.json();
    throw new Error('Error de API');
  };

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '3rem' }}><h3>Cargando panel de administración...</h3></div>;
  }

  if (!data) return null;

  // Encontrar el valor máximo del gráfico de 7 días para escalar barras
  const maxSalesVal = Math.max(...data.grafico7Dias.map((d) => d.total), 1);
  const maxTopQty = Math.max(...data.topProductos.map((p) => p.cant), 1);

  return (
    <div className="admin-dashboard">
      <div>
        <h2>Panel de Control</h2>
        <p style={{ color: 'var(--text-secondary)' }}>Resumen del estado comercial, inventario físico y entregas rápidas.</p>
      </div>

      {successMsg && (
        <div className="alert alert-success">
          <span>{successMsg}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon" style={{ backgroundColor: 'var(--success-bg)', color: 'var(--success)' }}>
            <DollarSign size={24} />
          </div>
          <div className="kpi-details">
            <h3>Ingresos del Mes</h3>
            <p>${data.ingresosMes.toFixed(2)}</p>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon" style={{ backgroundColor: 'var(--info-bg)', color: 'var(--info)' }}>
            <DollarSign size={24} />
          </div>
          <div className="kpi-details">
            <h3>Ingresos del Día</h3>
            <p>${data.ingresosDia.toFixed(2)}</p>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon" style={{ backgroundColor: 'var(--warning-bg)', color: 'var(--warning)' }}>
            <Inbox size={24} />
          </div>
          <div className="kpi-details">
            <h3>Pedidos Pendientes</h3>
            <p>{data.pedidosPendientes}</p>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon" style={{ backgroundColor: '#e0e7ff', color: 'var(--secondary-color)' }}>
            <Briefcase size={24} />
          </div>
          <div className="kpi-details">
            <h3>Valor de Inventario</h3>
            <p>${data.valoracionInventario.toFixed(2)}</p>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon" style={{ backgroundColor: 'var(--danger-bg)', color: 'var(--danger)' }}>
            <AlertTriangle size={24} />
          </div>
          <div className="kpi-details">
            <h3>Bajo Stock / Alertas</h3>
            <p>{data.productosAlertaBajoStock}</p>
          </div>
        </div>
      </div>

      {/* Producto Estrella Highlight */}
      {data.productoEstrella && (
        <div className="star-product-card">
          <img
            src={data.productoEstrella.img || 'https://images.unsplash.com/photo-1548907040-4d42b52125ca?w=400'}
            alt="Best seller"
            className="star-product-img"
            onError={(e) => {
              (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1548907040-4d42b52125ca?w=400';
            }}
          />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--primary-color)', fontWeight: 'bold', fontSize: '0.9rem', marginBottom: '0.25rem' }}>
              <Award size={18} /> PRODUCTO ESTRELLA DEL MES
            </div>
            <h3 style={{ fontSize: '1.4rem', fontWeight: '800', marginBottom: '0.5rem' }}>{data.productoEstrella.nombre}</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
              Este producto lidera las ventas físicas concretadas en el mes actual con un total de{' '}
              <strong style={{ color: 'var(--text-primary)', fontSize: '1.1rem' }}>{data.productoEstrella.cant} unidades</strong> vendidas.
            </p>
          </div>
        </div>
      )}

      {/* Gráficos */}
      <div className="analytics-grid">
        <div className="analytics-card">
          <h3 className="analytics-title">
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><TrendingUp size={20} /> Ventas (Últimos 7 Días)</span>
          </h3>
          <div className="bar-chart-container">
            {data.grafico7Dias.map((day, idx) => {
              const heightPct = (day.total / maxSalesVal) * 85; // Limitar al 85%
              return (
                <div key={idx} className="bar-column">
                  <div className="bar-fill" style={{ height: `${heightPct}%` }}>
                    <span className="bar-tooltip">${day.total.toFixed(0)}</span>
                  </div>
                  <span className="bar-label">{day.fecha}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="analytics-card">
          <h3 className="analytics-title">
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><BarChart2 size={20} /> Top Productos del Mes</span>
          </h3>
          <div className="ranking-list">
            {data.topProductos.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', textAlign: 'center', padding: '2rem' }}>No hay ventas registradas este mes.</p>
            ) : (
              data.topProductos.map((p, idx) => {
                const widthPct = (p.cant / maxTopQty) * 100;
                return (
                  <div key={idx} className="ranking-item">
                    <span className="ranking-label" title={p.nombre}>{p.nombre}</span>
                    <div className="ranking-bar-bg">
                      <div className="ranking-bar-fill" style={{ width: `${widthPct}%` }}></div>
                    </div>
                    <span className="ranking-value">{p.cant} ud.</span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Tablas en Vivo */}
      <div className="analytics-grid">
        {/* Pedidos Pendientes Recientes */}
        <div className="analytics-card" style={{ overflowX: 'auto' }}>
          <h3 className="analytics-title">
            <span>Últimos Pedidos Pendientes</span>
            <a href="/admin/pedidos" style={{ fontSize: '0.85rem', color: 'var(--primary-color)', fontWeight: '600' }}>Ver todos →</a>
          </h3>
          {data.pedidosPendientesRecientes.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', textAlign: 'center', padding: '2rem' }}>No hay pedidos pendientes por retirar.</p>
          ) : (
            <table className="custom-table" style={{ fontSize: '0.85rem' }}>
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Cliente</th>
                  <th>Hora Pedido</th>
                  <th>Total</th>
                  <th>Detalle de Pago</th>
                  <th>Asignar Tiempo</th>
                  <th>Acción</th>
                </tr>
              </thead>
              <tbody>
                {data.pedidosPendientesRecientes.map((order) => (
                  <tr key={order.id}>
                    <td style={{ fontWeight: 'bold', fontFamily: 'monospace' }}>{order.codigoPedido}</td>
                    <td>
                      <div>{order.usuario.nombre}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>C.I: {order.usuario.cedulaRuc}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: '600', fontSize: '0.8rem' }}>{new Date(order.fechaCreacion).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit', hour12: true })}</div>
                      {(() => { const mins = Math.floor((Date.now() - new Date(order.fechaCreacion).getTime()) / 60000); const hrs = Math.floor(mins / 60); const m = mins % 60; return <div style={{ fontSize: '0.7rem', color: mins > 30 ? 'var(--danger)' : 'var(--warning)', fontWeight: 'bold' }}>⏱ {hrs > 0 ? `${hrs}h ${m}m` : `${m} min`}</div>; })()}
                    </td>
                    <td style={{ fontWeight: 'bold' }}>${order.total.toFixed(2)}</td>
                    <td>
                      {order.metodoPago === 'EFECTIVO' ? (
                        <div>
                          <span className="badge" style={{ backgroundColor: '#dcfce7', color: '#15803d', fontSize: '0.65rem' }}>Efectivo</span>
                          {order.pagaCon && (
                            <div style={{ fontSize: '0.75rem', marginTop: '0.2rem' }}>
                              Paga con: ${order.pagaCon.toFixed(2)} | Vuelto: ${order.cambio?.toFixed(2)}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="badge" style={{ backgroundColor: '#e0f2fe', color: '#0369a1', fontSize: '0.65rem' }}>Transferencia</span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.25rem', alignItems: 'center' }}>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="Ej: 15 min"
                          style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', width: '80px' }}
                          value={prepTimeInput[order.id] || ''}
                          onChange={(e) => setPrepTimeInput(prev => ({ ...prev, [order.id]: e.target.value }))}
                        />
                        <button onClick={() => handleUpdatePrepTime(order.id)} className="btn btn-secondary" style={{ padding: '0.25rem 0.4rem' }}>
                          <Check size={12} />
                        </button>
                      </div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--primary-color)', marginTop: '0.2rem' }}>
                        Actual: {order.tiempoEstimado}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button
                          onClick={() => handleCompleteOrder(order.id)}
                          className="btn btn-primary"
                          style={{ padding: '0.35rem 0.6rem', fontSize: '0.75rem' }}
                          title="Confirmar Cobro y Entrega"
                        >
                          Entregar
                        </button>
                        <button
                          onClick={() => handleCancelOrder(order.id)}
                          className="btn btn-danger"
                          style={{ padding: '0.35rem 0.6rem', fontSize: '0.75rem' }}
                          title="Cancelar Pedido"
                        >
                          X
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Alertas de Stock Crítico */}
        <div className="analytics-card" style={{ overflowX: 'auto' }}>
          <h3 className="analytics-title">
            <span>Alertas de Stock Bajo</span>
            <a href="/admin/inventario" style={{ fontSize: '0.85rem', color: 'var(--primary-color)', fontWeight: '600' }}>Administrar →</a>
          </h3>
          {data.productosCriticos.length === 0 ? (
            <p style={{ color: 'var(--success)', fontSize: '0.9rem', textAlign: 'center', padding: '2rem', fontWeight: 'bold' }}>✓ ¡Todos los productos con stock saludable!</p>
          ) : (
            <table className="custom-table" style={{ fontSize: '0.85rem' }}>
              <thead>
                <tr>
                  <th>Producto</th>
                  <th>Stock Disponible</th>
                  <th>Stock Mínimo</th>
                </tr>
              </thead>
              <tbody>
                {data.productosCriticos.map((prod) => {
                  const isZero = prod.stockDisponible === 0;
                  return (
                    <tr key={prod.id} className={isZero ? 'highlight-danger' : 'highlight-warning'}>
                      <td style={{ fontWeight: '500' }}>
                        {prod.nombre}
                        
                      </td>
                      <td style={{ fontWeight: 'bold', color: isZero ? 'var(--danger)' : 'var(--warning)' }}>
                        {isZero ? 'Agotado (0)' : `${prod.stockDisponible} unidades`}
                      </td>
                      <td>{prod.stockMinimo}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
export default AdminDashboard;
