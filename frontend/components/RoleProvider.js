'use client';

import { createContext, useContext, useEffect, useState } from 'react';

const RoleContext = createContext({
  role: 'admin',
  setRole: () => {},
  isAdmin: true,
});

const STORAGE_KEY = 'gopratle_simulated_role';

export function RoleProvider({ children }) {
  const [role, setRoleState] = useState('admin');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'admin' || saved === 'client') {
        setRoleState(saved);
      }
    } catch (_err) {
      // Ignore storage restrictions
    }
  }, []);

  const setRole = (nextRole) => {
    if (nextRole !== 'admin' && nextRole !== 'client') return;
    setRoleState(nextRole);
    try {
      window.localStorage.setItem(STORAGE_KEY, nextRole);
    } catch (_err) {
      // Ignore storage restrictions
    }
  };

  return (
    <RoleContext.Provider
      value={{
        role,
        setRole,
        isAdmin: role === 'admin',
      }}
    >
      {children}
    </RoleContext.Provider>
  );
}

export function useRoleContext() {
  return useContext(RoleContext);
}
