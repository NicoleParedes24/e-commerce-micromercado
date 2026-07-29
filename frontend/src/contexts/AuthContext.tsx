import React, { createContext, useContext, useState, useEffect } from 'react';

export enum UserRole {
  CLIENTE = 'CLIENTE',
  ADMIN = 'ADMIN',
}

export interface User {
  id: number;
  nombre: string;
  cedulaRuc: string;
  email: string;
  telefono?: string;
  rol: UserRole;
  fechaCreacion: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (nombre: string, cedulaRuc: string, email: string, password: string, telefono?: string) => Promise<any>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSavedUser = async () => {
      const savedUser = localStorage.getItem('user');
      if (savedUser) {
        try {
          const parsed = JSON.parse(savedUser) as User;
          // Verificar perfil actualizado con el backend
          const res = await fetch(`http://localhost:3001/api/auth/profile/${parsed.id}`);
          if (res.ok) {
            const freshUser = await res.json();
            setUser(freshUser);
            localStorage.setItem('user', JSON.stringify(freshUser));
          } else {
            // Si el backend lo rechaza, limpiar sesión
            localStorage.removeItem('user');
            setUser(null);
          }
        } catch (e) {
          localStorage.removeItem('user');
          setUser(null);
        }
      }
      setLoading(false);
    };
    loadSavedUser();
  }, []);

  const login = async (email: string, password: string): Promise<User> => {
    const res = await fetch('http://localhost:3001/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || 'Error al iniciar sesión');
    }

    const userData = await res.json();
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
    return userData;
  };

  const register = async (
    nombre: string,
    cedulaRuc: string,
    email: string,
    password: string,
    telefono?: string,
  ): Promise<any> => {
    const res = await fetch('http://localhost:3001/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre, cedulaRuc, email, password, telefono }),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.message || 'Error al registrarse');
    }

    return await res.json();
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('user');
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth debe usarse dentro de un AuthProvider');
  }
  return context;
};
