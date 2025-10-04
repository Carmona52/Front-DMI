import React, { createContext, useContext, useMemo, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authServices } from '../services/authServices';
import type { User } from './types';

export type AuthContextType = {
  user: User;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const emailOk = (s: string) => /\S+@\S+\.\S+/.test(s);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const SESSION_KEY = 'medapp_session_v1';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(SESSION_KEY);
        if (raw) setUser(JSON.parse(raw));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const login = async (email: string, password: string) => {
    setLoading(true);
    await sleep(300);
    try {
      const res = await fetch(authServices.auth.login, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      //Verificamos si la respuesta es json
      const contentType = res.headers.get("content-type");
      const isJson = contentType?.includes("application/json");

      if (!res.ok) {
        //Verificamos si el contenido es json, si no, esperamos y la parseamos
        const err = isJson ? await res.json() : null;

        //Mostramos el mensaje de error que venga del backend o uno por defecto
        const message = err?.message || `Error ${res.status}: ${res.statusText}` || "Error desconocido al iniciar sesión";
        throw new Error(message);
      }

      //Validamos que la respuesta sea json, si no es así, esperamos que el servidor mande un json, si no loo hace lanzamos un error
      const data = isJson ? await res.json() : null;
      if (!data?.user || data?.accessToken) throw new Error("Error por parte del servidor, intente más tarde");

      const dataUser = { id: data.user.id, email: data.user.email, name: data.user.name };
      setUser(dataUser);

      await AsyncStorage.setItem(SESSION_KEY, JSON.stringify({
        ...dataUser,
        accessToken: data.accessToken
      }));

      //Añadimos un catch para errores inesperados
    } catch (error: any) {
      throw new Error(error.message || "Error desconocido al iniciar sesión");

    } finally {
      setLoading(false);
    }
  };

  const register = async (name: string, email: string, password: string) => {
    setLoading(true);
    await sleep(400);
    try {
      const res = await fetch(authServices.auth.register, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      //Verificamos si la respuesta es json
      const contentType = res.headers.get("content-type");
      const isJson = contentType?.includes("application/json");

      if (!res.ok) {
        //Verificamos si el contenido es json, si no, esperamos y la parseamos
        const err = isJson ? await res.json() : null;

        //Mostramos el mensaje de error que venga del backend o uno por defecto
        const message = err?.message || `Error ${res.status}: ${res.statusText}` || "Error desconocido al iniciar sesión";
        throw new Error(message);
      }

      //Validamos que la respuesta sea json, si no es así, esperamos que el servidor mande un json, si no loo hace lanzamos un error
      const data = isJson ? await res.json() : null;
      if (!data?.user || data?.accessToken) throw new Error("Error por parte del servidor, intente más tarde");

      const dataUser = { id: data.user.id, email: data.user.email, name: data.user.name };
      setUser(dataUser);

      await AsyncStorage.setItem(SESSION_KEY, JSON.stringify({
        ...dataUser,
        accessToken: data.accessToken
      }));

      //Añadimos un catch para errores inesperados
    } catch (error: any) {
      throw new Error(error.message || "Error desconocido al iniciar sesión");

    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setUser(null);
    await AsyncStorage.removeItem(SESSION_KEY);
  };

  const value = useMemo(() => ({ user, loading, login, register, logout }), [user, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
