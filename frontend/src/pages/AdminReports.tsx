import React, { useEffect, useState } from 'react';
import { Calendar, DollarSign, TrendingUp, TrendingDown, AlertOctagon, Layers } from 'lucide-react';

interface SoldItem {
  nombre: string;
  unidades: number;
  subtotal: number;
}

interface SalesReportData {
  totalIngresos: number;
  totalPedidos: number;
  itemsVendidos: SoldItem[];
}

interface TrendDay {
  fecha: string;
  total: number;
}

interface Product {
  id: number;
  nombre: string;

  precio: number;
  stockDisponible: number;
  stockReservado: number;
  stockMinimo: number;
  estado: string;
}

export const AdminReports: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'VENTAS' | 'INVENTARIO'>('VENTAS');
  
  // Estados para reporte de ventas
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().split('T')[0]; // Primero del mes
  });
  const [endDate, setEndDate] = useState(() => {
    return new Date().toISOString().split('T')[0]; // Hoy
  });
  const [salesReport, setSalesReport] = useState<SalesReportData | null>(null);
  const [salesLoading, setSalesLoading] = useState(false);
  const [salesTrend, setSalesTrend] = useState<TrendDay[]>([]);
  const [trendLoading, setTrendLoading] = useState(false);

  // Estados para reporte de inventario
  const [products, setProducts] = useState<Product[]>([]);
  const [inventoryLoading, setInventoryLoading] = useState(false);

  useEffect(() => {
    if (activeTab === 'VENTAS') {
      fetchSalesReport();
      fetchSalesTrend();
    } else {
      fetchInventoryReport();
    }
  }, [activeTab]);

  const fetchSalesReport = async () => {
    setSalesLoading(true);
    try {
      const res = await fetch(`http://localhost:3001/api/orders/report?start=${startDate}&end=${endDate}`);
      if (res.ok) {
        const data = await res.json();
        setSalesReport(data);
      }
    } catch (e) {
      console.error('Error al cargar reporte de ventas', e);
    } finally {
      setSalesLoading(false);
    }
  };

  const fetchSalesTrend = async () => {
    setTrendLoading(true);
    try {
      const res = await fetch('http://localhost:3001/api/orders/sales-trend');
      if (res.ok) {
        const data = await res.json();
        setSalesTrend(data);
      }
    } catch (e) {
      console.error('Error al cargar tendencia de ventas', e);
    } finally {
      setTrendLoading(false);
    }
  };

  const fetchInventoryReport = async () => {
    setInventoryLoading(true);
    try {
      const res = await fetch('http://localhost:3001/api/products');
      if (res.ok) {
        const data = await res.json();
        setProducts(data);
      }
    } catch (e) {
      console.error('Error al cargar reporte de inventario', e);
    } finally {
      setInventoryLoading(false);
    }
  };

  // Cálculos de Inventario
  const valoracionTotal = products
    .filter((p) => p.estado === 'ACTIVO')
    .reduce((acc, p) => acc + (p.stockDisponible + p.stockReservado) * p.precio, 0);

  const productosCriticos = products
    .filter((p) => p.estado === 'ACTIVO' && p.stockDisponible <= p.stockMinimo);

  return (
    <div>
      <div style={{ marginBottom: '2rem' }}>
        <h2>Reportería y Visualización Financiera</h2>
        <p style={{ color: 'var(--text-secondary)' }}>Analiza los ingresos económicos y evalúa la salud e inversión total del inventario físico.</p>
      </div>

      {/* Tabs */}
      <div className="tab-container" style={{ marginBottom: '2.5rem' }}>
        <button
          className={`tab-btn ${activeTab === 'VENTAS' ? 'active' : ''}`}
          onClick={() => setActiveTab('VENTAS')}
          style={{ fontSize: '1rem', padding: '0.75rem 1.5rem' }}
        >
          Reporte de Ventas Realizadas
        </button>
        <button
          className={`tab-btn ${activeTab === 'INVENTARIO' ? 'active' : ''}`}
          onClick={() => setActiveTab('INVENTARIO')}
          style={{ fontSize: '1rem', padding: '0.75rem 1.5rem' }}
        >
          Valoración y Reporte de Inventario
        </button>
      </div>

      {/* REPORTE DE VENTAS */}
      {activeTab === 'VENTAS' && (
        <div>
          {/* Controles de fecha */}
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end', backgroundColor: 'var(--bg-card)', padding: '1.5rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', marginBottom: '2rem', flexWrap: 'wrap' }}>
            <div className="form-group" style={{ marginBottom: 0, flex: 1, minWidth: '200px' }}>
              <label className="form-label" htmlFor="start_date" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><Calendar size={14} /> Fecha de Inicio</label>
              <input
                id="start_date"
                type="date"
                className="form-control"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            
            <div className="form-group" style={{ marginBottom: 0, flex: 1, minWidth: '200px' }}>
              <label className="form-label" htmlFor="end_date" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><Calendar size={14} /> Fecha de Fin</label>
              <input
                id="end_date"
                type="date"
                className="form-control"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>

            <button onClick={() => { fetchSalesReport(); fetchSalesTrend(); }} className="btn btn-primary" style={{ height: '42px' }}>
              Consultar Periodo
            </button>
          </div>

          {salesLoading ? (
            <div style={{ textAlign: 'center', padding: '3rem' }}><h3>Calculando ventas...</h3></div>
          ) : salesReport && salesReport.totalPedidos === 0 ? (
            <div className="alert alert-danger" style={{ padding: '2rem', textAlign: 'center', justifyContent: 'center' }}>
              <strong>No hay datos disponibles para el rango de fechas seleccionado.</strong>
            </div>
          ) : salesReport ? (
            <div>
              {/* KPIs de ventas */}
              <div className="kpi-grid" style={{ marginBottom: '2rem' }}>
                <div className="kpi-card" style={{ borderLeft: '4px solid var(--success)' }}>
                  <div className="kpi-icon" style={{ backgroundColor: 'var(--success-bg)', color: 'var(--success)' }}>
                    <DollarSign size={24} />
                  </div>
                  <div className="kpi-details">
                    <h3>Ingresos Totales del Periodo</h3>
                    <p style={{ color: 'var(--success)' }}>${salesReport.totalIngresos.toFixed(2)}</p>
                  </div>
                </div>

                <div className="kpi-card" style={{ borderLeft: '4px solid var(--info)' }}>
                  <div className="kpi-icon" style={{ backgroundColor: 'var(--info-bg)', color: 'var(--info)' }}>
                    <TrendingUp size={24} />
                  </div>
                  <div className="kpi-details">
                    <h3>Pedidos Retirados y Pagados</h3>
                    <p>{salesReport.totalPedidos} órdenes</p>
                  </div>
                </div>
              </div>

              {/* Detalle por producto */}
              <div className="analytics-card" style={{ overflowX: 'auto' }}>
                <h3 className="analytics-title" style={{ marginBottom: '1.25rem' }}>Rotación y Ventas por Artículos</h3>
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Producto comercializado</th>
                      <th style={{ textAlign: 'right' }}>Unidades Entregadas</th>
                      <th style={{ textAlign: 'right' }}>Ingresos Acumulados ($)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {salesReport.itemsVendidos.map((item, idx) => (
                      <tr key={idx}>
                        <td style={{ fontWeight: 'bold' }}>{item.nombre}</td>
                        <td style={{ textAlign: 'right', fontWeight: '600' }}>{item.unidades} unidades</td>
                        <td style={{ textAlign: 'right', fontWeight: 'bold', color: 'var(--primary-color)' }}>
                          ${item.subtotal.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Gráfico de tendencia últimos 7 días */}
              <div className="analytics-card" style={{ marginBottom: '2rem' }}>
                <h3 className="analytics-title" style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <TrendingUp size={20} /> Tendencia de Ventas (Últimos 7 Días)
                </h3>
                {trendLoading ? (
                  <div style={{ textAlign: 'center', padding: '1rem' }}><small>Cargando tendencia...</small></div>
                ) : salesTrend.length > 0 ? (
                  <div style={{ display: 'flex', alignItems: 'flex-end', gap: '0.5rem', height: '160px', padding: '0.5rem 0' }}>
                    {salesTrend.map((day, i) => {
                      const maxTotal = Math.max(...salesTrend.map(d => d.total), 1);
                      const barHeight = (day.total / maxTotal) * 130;
                      const prevTotal = i > 0 ? salesTrend[i - 1].total : null;
                      const isUp = prevTotal !== null && day.total > prevTotal;
                      const isDown = prevTotal !== null && day.total < prevTotal;
                      const barColor = prevTotal === null ? 'var(--primary-color)' : isUp ? 'var(--success)' : isDown ? 'var(--danger)' : 'var(--primary-color)';
                      return (
                        <div key={day.fecha} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.15rem', marginBottom: '0.25rem' }}>
                            {isUp && <TrendingUp size={12} color="var(--success)" />}
                            {isDown && <TrendingDown size={12} color="var(--danger)" />}
                            <small style={{ fontWeight: 'bold', color: barColor }}>${day.total.toFixed(2)}</small>
                          </div>
                          <div
                            style={{
                              width: '100%',
                              maxWidth: '50px',
                              height: `${Math.max(barHeight, 4)}px`,
                              backgroundColor: barColor,
                              borderRadius: '4px 4px 0 0',
                              transition: 'height 0.3s ease',
                            }}
                          />
                          <small style={{ marginTop: '0.35rem', color: 'var(--text-secondary)', fontSize: '0.7rem', whiteSpace: 'nowrap' }}>{day.fecha}</small>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="alert alert-danger" style={{ padding: '1rem', textAlign: 'center', justifyContent: 'center' }}>
                    <small>No hay datos de ventas en los últimos 7 días.</small>
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* REPORTE DE INVENTARIO */}
      {activeTab === 'INVENTARIO' && (
        <div>
          {inventoryLoading ? (
            <div style={{ textAlign: 'center', padding: '3rem' }}><h3>Calculando estado del stock...</h3></div>
          ) : (
            <div>
              {/* KPIs de Inventario */}
              <div className="kpi-grid" style={{ marginBottom: '2rem' }}>
                <div className="kpi-card" style={{ borderLeft: '4px solid var(--secondary-color)' }}>
                  <div className="kpi-icon" style={{ backgroundColor: '#e0e7ff', color: 'var(--secondary-color)' }}>
                    <Layers size={24} />
                  </div>
                  <div className="kpi-details">
                    <h3>Valor Monetario del Inventario</h3>
                    <p style={{ color: 'var(--secondary-color)' }}>${valoracionTotal.toFixed(2)}</p>
                    <small style={{ color: 'var(--text-secondary)' }}>Calculado en base a stock total físico x precio</small>
                  </div>
                </div>

                <div className="kpi-card" style={{ borderLeft: '4px solid var(--warning)' }}>
                  <div className="kpi-icon" style={{ backgroundColor: 'var(--warning-bg)', color: 'var(--warning)' }}>
                    <AlertOctagon size={24} />
                  </div>
                  <div className="kpi-details">
                    <h3>Artículos con Alerta</h3>
                    <p style={{ color: 'var(--warning)' }}>{productosCriticos.length} productos</p>
                    <small style={{ color: 'var(--text-secondary)' }}>Unidades disponibles &le; stock mínimo</small>
                  </div>
                </div>
              </div>

              {/* Lista destacada de productos en nivel crítico */}
              {productosCriticos.length > 0 && (
                <div className="analytics-card" style={{ border: '1px solid rgba(239, 68, 68, 0.3)', backgroundColor: 'rgba(239, 68, 68, 0.02)', marginBottom: '2rem' }}>
                  <h3 className="analytics-title" style={{ color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <AlertOctagon size={20} /> Productos en Nivel Crítico o Agotados
                  </h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1rem' }}>
                    Los siguientes productos requieren reabastecimiento urgente de proveedores para evitar interrupción de reservas web.
                  </p>

                  <div className="table-container" style={{ boxShadow: 'none', border: '1px solid var(--border-color)', margin: 0 }}>
                    <table className="custom-table" style={{ fontSize: '0.85rem' }}>
                      <thead>
                        <tr>
                          <th>Producto</th>
                          <th>Stock Disponible</th>
                          <th>Stock Mínimo</th>
                          <th>Estado</th>
                        </tr>
                      </thead>
                      <tbody>
                        {productosCriticos.map((p) => {
                          const isZero = p.stockDisponible === 0;
                          return (
                            <tr key={p.id} className={isZero ? 'highlight-danger' : 'highlight-warning'}>
                              <td style={{ fontWeight: 'bold' }}>{p.nombre}</td>
                              <td style={{ fontWeight: 'bold', color: isZero ? 'var(--danger)' : 'var(--warning)' }}>
                                {isZero ? 'Agotado (0)' : `${p.stockDisponible} unidades`}
                              </td>
                              <td>{p.stockMinimo} unidades</td>
                              <td>
                                <span className="badge" style={{ backgroundColor: isZero ? 'var(--danger-bg)' : 'var(--warning-bg)', color: isZero ? 'var(--danger)' : 'var(--warning)' }}>
                                  {isZero ? 'Agotado' : 'Bajo Mínimo'}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Inventario Consolidado */}
              <div className="analytics-card" style={{ overflowX: 'auto' }}>
                <h3 className="analytics-title" style={{ marginBottom: '1.25rem' }}>Inventario Físico Consolidado</h3>
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Nombre del Producto</th>
                      <th style={{ textAlign: 'right' }}>Stock Disponible</th>
                      <th style={{ textAlign: 'right' }}>Stock Reservado</th>
                      <th style={{ textAlign: 'right' }}>Stock Total (Bodega)</th>
                      <th style={{ textAlign: 'right' }}>Precio Unitario</th>
                      <th style={{ textAlign: 'right' }}>Valor Total Activo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products
                      .filter((p) => p.estado === 'ACTIVO')
                      .sort((a, b) => (a.stockDisponible + a.stockReservado) - (b.stockDisponible + b.stockReservado))
                      .map((p) => {
                        const stockTotal = p.stockDisponible + p.stockReservado;
                        const valorInventario = stockTotal * p.precio;
                        const isZero = p.stockDisponible === 0;
                        const isLow = p.stockDisponible <= p.stockMinimo && !isZero;

                        return (
                          <tr key={p.id} className={isZero ? 'highlight-danger' : isLow ? 'highlight-warning' : ''}>
                            <td style={{ fontWeight: 'bold' }}>{p.nombre}</td>
                            <td style={{ textAlign: 'right', fontWeight: '600', color: isZero ? 'var(--danger)' : isLow ? 'var(--warning)' : 'inherit' }}>
                              {p.stockDisponible} ud.
                            </td>
                            <td style={{ textAlign: 'right', color: p.stockReservado > 0 ? 'var(--info)' : 'inherit' }}>{p.stockReservado} ud.</td>
                            <td style={{ textAlign: 'right', fontWeight: 'bold' }}>{stockTotal} ud.</td>
                            <td style={{ textAlign: 'right' }}>${p.precio.toFixed(2)}</td>
                            <td style={{ textAlign: 'right', fontWeight: 'bold', color: 'var(--primary-color)' }}>
                              ${valorInventario.toFixed(2)}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
export default AdminReports;
