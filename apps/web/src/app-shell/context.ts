'use client';
import { createContext, useContext } from 'react';

/* ---------- app context ---------- */
export const Ctx = createContext<any>(null);
export const useApp = () => useContext(Ctx);
