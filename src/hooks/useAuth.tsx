import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { User } from '@/lib/types';
import { useKV } from '@github/spark/hooks';
import { mockUsers } from '@/lib/mockData';

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  isAuthenticated: boolean;
  hasRole: (roles: string | string[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useKV<User | null>('current-user', null);
  const [users, setUsers] = useKV<User[]>('users', []);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (!users || users.length === 0) {
      setUsers(mockUsers);
    }
    setIsReady(true);
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    if (!users) return false;
    
    const user = users.find(u => u.email === email && u.isActive);
    
    if (user && password === 'demo123') {
      setCurrentUser(user);
      return true;
    }
    
    return false;
  };

  const logout = () => {
    setCurrentUser(null);
  };

  const hasRole = (roles: string | string[]): boolean => {
    if (!currentUser) return false;
    const roleArray = Array.isArray(roles) ? roles : [roles];
    return roleArray.includes(currentUser.role);
  };

  return (
    <AuthContext.Provider
      value={{
        user: currentUser || null,
        login,
        logout,
        isAuthenticated: !!currentUser,
        hasRole,
      }}
    >
      {isReady ? children : <div className="flex items-center justify-center min-h-screen">Loading...</div>}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
