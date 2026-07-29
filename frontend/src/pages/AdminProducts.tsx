import React, { useEffect, useState } from 'react';
import { type Product } from '../contexts/CartContext';
import { Plus, Edit3, EyeOff, Search, Eye, Upload, Image as ImageIcon } from 'lucide-react';

export const AdminProducts: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // Estados para modales
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<'CREATE' | 'EDIT'>('CREATE');
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);

  // Campos de formulario
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [unidadMedida, setUnidadMedida] = useState('Unidad');
  const [precio, setPrecio] = useState('');
  const [stockDisponible, setStockDisponible] = useState('');
  const [stockInicial, setStockInicial] = useState('');
  const [stockMinimo, setStockMinimo] = useState('5');
  const [imagenUrl, setImagenUrl] = useState('');
  const [estado, setEstado] = useState<'ACTIVO' | 'INACTIVO'>('ACTIVO');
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
      console.error('Error al cargar productos para admin', e);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setNombre('');
    setDescripcion('');
    setUnidadMedida('Unidad');
    setPrecio('');
    setStockDisponible('');
    setStockInicial('');
    setStockMinimo('5');
    setImagenUrl('');
    setEstado('ACTIVO');
    setErrorMsg(null);
  };

  const handleOpenCreate = () => {
    resetForm();
    setModalMode('CREATE');
    setShowModal(true);
  };

  const handleOpenEdit = (product: Product) => {
    setErrorMsg(null);
    setModalMode('EDIT');
    setSelectedProductId(product.id);
    setNombre(product.nombre);
    setDescripcion(product.descripcion || '');
    setUnidadMedida(product.unidadMedida || 'Unidad');
    setPrecio(product.precio.toString());
    setStockDisponible(product.stockDisponible.toString());
    setStockInicial(product.stockInicial.toString());
    setStockMinimo(product.stockMinimo.toString());
    setImagenUrl(product.imagenUrl || '');
    setEstado(product.estado);
    setShowModal(true);
  };

  // Subir imagen al servidor y guardar la URL
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('La imagen supera los 5MB. Selecciona una más liviana.');
      return;
    }

    setErrorMsg(null);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('http://localhost:3001/api/upload', {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.message || 'Error al subir la imagen');
      }
      const data = await res.json();
      setImagenUrl(`http://localhost:3001${data.url}`);
    } catch (err: any) {
      setErrorMsg(err.message || 'Error al conectar con el servidor');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const priceNum = parseFloat(precio);
    if (isNaN(priceNum) || priceNum <= 0) {
      setErrorMsg('El precio debe ser un número positivo.');
      return;
    }

    const body = {
      nombre,
      descripcion,
      unidadMedida,
      precio: priceNum,
      stockDisponible: stockDisponible === '' ? 0 : parseInt(stockDisponible),
      stockInicial: stockInicial === '' ? undefined : parseInt(stockInicial),
      stockMinimo: parseInt(stockMinimo),
      imagenUrl,
      estado,
    };

    try {
      const url = modalMode === 'CREATE' 
        ? 'http://localhost:3001/api/products' 
        : `http://localhost:3001/api/products/${selectedProductId}`;
        
      const res = await fetch(url, {
        method: modalMode === 'CREATE' ? 'POST' : 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Error al guardar el producto');
      }

      setShowModal(false);
      fetchProducts();
    } catch (err: any) {
      setErrorMsg(err.message || 'Error inesperado al conectar con el backend.');
    }
  };

  const handleDisable = async (id: number, currentStatus: string) => {
    const isDeactivating = currentStatus === 'ACTIVO';
    const confirmMsg = isDeactivating
      ? '¿Estás seguro de que quieres deshabilitar este producto? Dejará de mostrarse en el catálogo web de clientes.'
      : '¿Quieres volver a activar este producto en el catálogo?';
      
    if (!window.confirm(confirmMsg)) return;

    try {
      if (isDeactivating) {
        const res = await fetch(`http://localhost:3001/api/products/${id}`, {
          method: 'DELETE',
        });
        if (res.ok) fetchProducts();
      } else {
        const res = await fetch(`http://localhost:3001/api/products/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ estado: 'ACTIVO' }),
        });
        if (res.ok) fetchProducts();
      }
    } catch (e) {
      console.error('Error al cambiar estado del producto', e);
    }
  };

  const filteredProducts = products.filter((p) =>
    p.nombre.toLowerCase().includes(search.toLowerCase()),
  );

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '3rem' }}><h3>Cargando productos del almacén...</h3></div>;
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2>Gestión de Catálogo Base</h2>
          <p style={{ color: 'var(--text-secondary)' }}>Añade, edita o deshabilita los productos comercializados en Comercial Otavalo.</p>
        </div>

        <button onClick={handleOpenCreate} className="btn btn-primary">
          <Plus size={16} /> Crear Producto
        </button>
      </div>

      {/* Buscador */}
      <div style={{ position: 'relative', marginBottom: '1.5rem', maxWidth: '400px' }}>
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

      <div className="table-container">
        <table className="custom-table">
          <thead>
            <tr>
              <th>Imagen</th>
              <th>Nombre del Producto</th>
              <th>Unidad de Medida</th>
              <th>Precio Venta</th>
              <th>Stock Inicial</th>
              <th>Stock Físico (Disp. + Res.)</th>
              <th>Alerta Mínimo</th>
              <th>Estado Catálogo</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filteredProducts.map((p) => {
              const stockTotal = p.stockDisponible + p.stockReservado;
              const isInactive = p.estado === 'INACTIVO';
              return (
                <tr key={p.id} style={{ opacity: isInactive ? 0.6 : 1 }}>
                  <td>
                    <img
                      src={p.imagenUrl || 'https://images.unsplash.com/photo-1531403009284-440f080d1e12?w=400'}
                      alt={p.nombre}
                      style={{ width: '45px', height: '45px', objectFit: 'cover', borderRadius: '4px', backgroundColor: '#f1f5f9' }}
                    />
                  </td>
                  <td style={{ fontWeight: 'bold' }}>{p.nombre}</td>
                  <td>
                    <span className="badge" style={{ backgroundColor: '#e0f2fe', color: '#0369a1', fontSize: '0.75rem' }}>
                      {p.unidadMedida || 'Unidad'}
                    </span>
                  </td>
                  <td style={{ fontWeight: '600' }}>${p.precio.toFixed(2)} <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>/ {p.unidadMedida || 'Unidad'}</span></td>
                  <td style={{ fontWeight: '600' }}>{p.stockInicial ?? p.stockDisponible} {p.unidadMedida || 'Unidad'}(s)</td>
                  <td>
                    <span style={{ fontWeight: '600' }}>{stockTotal} {p.unidadMedida || 'Unidad'}(s)</span>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                      ({p.stockDisponible} Disp. / {p.stockReservado} Reserv.)
                    </div>
                  </td>
                  <td>{p.stockMinimo} {p.unidadMedida || 'Unidad'}(s)</td>
                  <td>
                    <span className="badge" style={{
                      backgroundColor: isInactive ? 'var(--danger-bg)' : 'var(--success-bg)',
                      color: isInactive ? 'var(--danger)' : 'var(--success)',
                      fontSize: '0.7rem',
                    }}>
                      {p.estado}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button onClick={() => handleOpenEdit(p)} className="btn btn-secondary" style={{ padding: '0.4rem 0.6rem' }} title="Editar Datos">
                        <Edit3 size={14} />
                      </button>
                      <button
                        onClick={() => handleDisable(p.id, p.estado)}
                        className={`btn ${isInactive ? 'btn-secondary' : 'btn-danger'}`}
                        style={{ padding: '0.4rem 0.6rem' }}
                        title={isInactive ? 'Habilitar Producto' : 'Deshabilitar (Borrado Lógico)'}
                      >
                        {isInactive ? <Eye size={14} /> : <EyeOff size={14} />}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* MODAL CREAR / EDITAR */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <form onSubmit={handleSave} className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{modalMode === 'CREATE' ? 'Registrar Nuevo Producto' : 'Editar Producto'}</h3>
            </div>

            <div className="modal-body">
              {errorMsg && (
                <div className="alert alert-danger" style={{ marginBottom: '1rem' }}>
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="form-group">
                <label className="form-label" htmlFor="m_nombre">Nombre del Producto *</label>
                <input
                  id="m_nombre"
                  type="text"
                  className="form-control"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="m_desc">Descripción</label>
                <textarea
                  id="m_desc"
                  className="form-control"
                  rows={2}
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="m_unidad">Unidad de Medida *</label>
                  <select
                    id="m_unidad"
                    className="form-control"
                    value={unidadMedida}
                    onChange={(e) => setUnidadMedida(e.target.value)}
                  >
                    <option value="Unidad">Unidad</option>
                    <option value="Libra">Libra (lb)</option>
                    <option value="Arroba">Arroba (25 lb)</option>
                    <option value="Quintal">Quintal (100 lb)</option>
                    <option value="Kilogramo">Kilogramo (kg)</option>
                    <option value="Litro">Litro (L)</option>
                    <option value="Saco">Saco</option>
                    <option value="Paquete">Paquete</option>
                    <option value="Docena">Docena</option>
                    <option value="Caja">Caja</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="m_precio">Precio por {unidadMedida} ($) *</label>
                  <input
                    id="m_precio"
                    type="number"
                    step="0.01"
                    className="form-control"
                    placeholder="0.00"
                    value={precio}
                    onChange={(e) => setPrecio(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="m_min">Stock Mínimo (Alerta) *</label>
                  <input
                    id="m_min"
                    type="number"
                    className="form-control"
                    value={stockMinimo}
                    onChange={(e) => setStockMinimo(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="m_stock_ini">Stock Inicial (Referencia)</label>
                  <input
                    id="m_stock_ini"
                    type="number"
                    className="form-control"
                    placeholder="Stock inicial"
                    value={stockInicial}
                    onChange={(e) => setStockInicial(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="m_stock">Stock Disponible Actual</label>
                  <input
                    id="m_stock"
                    type="number"
                    className="form-control"
                    placeholder="0"
                    value={stockDisponible}
                    onChange={(e) => setStockDisponible(e.target.value)}
                  />
                </div>
              </div>

              {/* OPCIONES DE IMAGEN: SUBIR ARCHIVO LOCAL O URL */}
              <div className="form-group" style={{ backgroundColor: 'var(--bg-app)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                <label className="form-label" style={{ fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <ImageIcon size={16} /> Imagen del Producto
                </label>
                
                <div style={{ marginBottom: '0.75rem' }}>
                  <label htmlFor="m_file_input" className="btn btn-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer' }}>
                    <Upload size={16} /> Seleccionar foto del equipo (Computadora / Celular)
                  </label>
                  <input
                    id="m_file_input"
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    style={{ display: 'none' }}
                  />
                </div>

                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>O pega la URL de una imagen web:</div>
                <input
                  type="text"
                  className="form-control"
                  placeholder="https://ejemplo.com/imagen.jpg"
                  value={imagenUrl}
                  onChange={(e) => setImagenUrl(e.target.value)}
                />

                {/* VISTA PREVIA */}
                {imagenUrl && (
                  <div style={{ marginTop: '0.75rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <img
                      src={imagenUrl}
                      alt="Vista previa"
                      style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}
                      onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                    />
                    <span style={{ fontSize: '0.8rem', color: 'var(--success)' }}>✓ Imagen cargada correctamente</span>
                  </div>
                )}
              </div>

              {modalMode === 'EDIT' && (
                <div className="form-group">
                  <label className="form-label" htmlFor="m_estado">Estado de Catálogo</label>
                  <select
                    id="m_estado"
                    className="form-control"
                    value={estado}
                    onChange={(e) => setEstado(e.target.value as any)}
                  >
                    <option value="ACTIVO">ACTIVO (Visible para Clientes)</option>
                    <option value="INACTIVO">INACTIVO (Oculto del Catálogo)</option>
                  </select>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">Cancelar</button>
              <button type="submit" className="btn btn-primary">
                {modalMode === 'CREATE' ? 'Guardar Producto' : 'Actualizar Cambios'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
export default AdminProducts;
