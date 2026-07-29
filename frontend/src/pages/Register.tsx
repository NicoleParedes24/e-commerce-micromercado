import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export const Register: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [nombre, setNombre] = useState('');
  const [cedulaRuc, setCedulaRuc] = useState('');
  const [email, setEmail] = useState('');
  const [telefono, setTelefono] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    // Validación local básica de cédula o RUC
    if (cedulaRuc.length !== 10 && cedulaRuc.length !== 13) {
      setError('La cédula debe tener 10 dígitos y el RUC 13 dígitos.');
      setLoading(false);
      return;
    }

    if (!/^\d+$/.test(cedulaRuc)) {
      setError('La cédula o RUC debe contener solo números.');
      setLoading(false);
      return;
    }

    try {
      await register(nombre, cedulaRuc, email, password, telefono);
      setSuccess('¡Registro exitoso! Redirigiendo al inicio de sesión...');
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'Ocurrió un error durante el registro.');
      setLoading(false);
    }
  };

  return (
    <div className="form-card">
      <h2 className="form-title">Registrarse</h2>
      <p className="form-subtitle">Crea tu cuenta de Cliente en Comercial Otavalo</p>

      {error && (
        <div className="alert alert-danger">
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="alert alert-success">
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label" htmlFor="nombre">Nombres Completos</label>
          <input
            id="nombre"
            type="text"
            className="form-control"
            placeholder="Nicole Paredes"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="cedulaRuc">Cédula / RUC</label>
          <input
            id="cedulaRuc"
            type="text"
            className="form-control"
            placeholder="1004567890"
            maxLength={13}
            value={cedulaRuc}
            onChange={(e) => setCedulaRuc(e.target.value)}
            required
          />
          <small style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>10 dígitos para Cédula o 13 para RUC</small>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="email">Correo Electrónico</label>
          <input
            id="email"
            type="email"
            className="form-control"
            placeholder="nicole@ejemplo.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="telefono">Teléfono / Celular</label>
          <input
            id="telefono"
            type="text"
            className="form-control"
            placeholder="0991112233"
            value={telefono}
            onChange={(e) => setTelefono(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="password">Contraseña</label>
          <input
            id="password"
            type="password"
            className="form-control"
            placeholder="Mínimo 6 caracteres"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }} disabled={loading}>
          {loading ? 'Registrando...' : 'Registrarse'}
        </button>
      </form>

      <div className="form-footer">
        ¿Ya tienes una cuenta? <Link to="/login">Inicia sesión aquí</Link>
      </div>
    </div>
  );
};
export default Register;
