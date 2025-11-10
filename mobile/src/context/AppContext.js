/**
 * App Context - Global app state management
 */

import React, {createContext, useContext} from 'react';

export const AppContext = createContext({
  isConnected: true,
  isLoading: false,
  appState: 'active',
});

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};

export default AppContext;
