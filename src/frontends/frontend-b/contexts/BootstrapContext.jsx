import { createContext, useContext } from 'react';

const BootstrapContext = createContext(null);

export function BootstrapProvider({ value = null, children }) {
  return (
    <BootstrapContext.Provider value={value}>
      {children}
    </BootstrapContext.Provider>
  );
}

export function useBootstrapData() {
  return useContext(BootstrapContext);
}
