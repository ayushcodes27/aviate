'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

type Density = 'comfortable' | 'compact';
export type Theme = 'light' | 'dark';

interface DashboardContextType {
  density: Density;
  setDensity: (density: Density) => void;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

const DashboardContext = createContext<DashboardContextType | undefined>(undefined);

export function DashboardProvider({ children }: { children: React.ReactNode }) {
  const [density, setDensityState] = useState<Density>('comfortable');
  const [theme, setThemeState] = useState<Theme>('light');

  useEffect(() => {
    const savedDensity = localStorage.getItem('aviate-density');
    if (savedDensity === 'compact') {
      setDensityState('compact');
    }

    const savedTheme = localStorage.getItem('aviate-theme');
    if (savedTheme === 'dark' || savedTheme === 'light') {
      setThemeState(savedTheme);
      document.documentElement.setAttribute('data-theme', savedTheme);
    } else {
      const attr = document.documentElement.getAttribute('data-theme');
      if (attr === 'dark') {
        setThemeState('dark');
      }
    }
  }, []);

  const setDensity = (newDensity: Density) => {
    setDensityState(newDensity);
    localStorage.setItem('aviate-density', newDensity);
  };

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
    localStorage.setItem('aviate-theme', newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
  };

  const toggleTheme = () => {
    setTheme(theme === 'light' ? 'dark' : 'light');
  };

  return (
    <DashboardContext.Provider value={{ density, setDensity, theme, setTheme, toggleTheme }}>
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboardContext() {
  const context = useContext(DashboardContext);
  if (!context) {
    throw new Error('useDashboardContext must be used within a DashboardProvider');
  }
  return context;
}
