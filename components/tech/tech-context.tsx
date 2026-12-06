'use client';

import { createContext, useContext } from 'react';

export type TechContextValue = {
  technicianId: string | null;
  technicianName: string;
  organizationId: string;
};

export const TechContext = createContext<TechContextValue>({
  technicianId: null,
  technicianName: '',
  organizationId: '',
});

export function useTech() {
  return useContext(TechContext);
}
