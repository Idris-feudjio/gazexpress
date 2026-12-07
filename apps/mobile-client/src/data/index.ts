import type { GazExpressApi } from './api';
import { mockApi } from './mock/mockApi';

/**
 * Point d'entrée unique des données.
 * Pour brancher la vraie API : créer `httpApi` (même interface GazExpressApi)
 * et le sélectionner ici, par exemple avec EXPO_PUBLIC_API_MODE=http.
 */
export const api: GazExpressApi = mockApi;

export * from './api';
export * from './types';
