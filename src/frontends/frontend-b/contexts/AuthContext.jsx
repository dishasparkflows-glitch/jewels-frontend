import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authAPI, cartAPI, wishlistAPI } from '../../../shared/api/services';
import { setAnalyticsUser } from '../../../shared/config/firebase';
import { clearStorefrontCaches } from '../../../shared/utils/storefrontCache';

const AuthContext = createContext(null);

function readGuestItems(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => {
    try {
      return localStorage.getItem('token') || null;
    } catch {
      return null;
    }
  });

  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const logout = useCallback(() => {
    try {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('jewels_cart');
      localStorage.removeItem('jewels_wishlist');
    } catch {
      // ignore
    }
    clearStorefrontCaches();
    setToken(null);
    setUser(null);
  }, []);

  const fetchUser = useCallback(async () => {
    const activeToken = token || (typeof window !== 'undefined' ? localStorage.getItem('token') : null);
    if (!activeToken) return;
    try {
      const { data } = await authAPI.getMe();
      if (data?.data) {
        setUser(data.data);
        try {
          localStorage.setItem('user', JSON.stringify(data.data));
        } catch {
          // ignore
        }
      }
    } catch (err) {
      if (err?.response?.status === 401) {
        logout();
      }
    }
  }, [token, logout]);

  useEffect(() => {
    if (token) fetchUser();
  }, [token, fetchUser]);

  useEffect(() => {
    if (user?._id || user?.id) {
      setAnalyticsUser(user._id || user.id, { role: user.role || 'customer' });
    }
  }, [user]);

  const completeAuthSession = useCallback(async (authData) => {
    const receivedToken = authData?.token;
    const receivedUser = authData?.user;
    if (!receivedToken || !receivedUser) return authData;

    const guestCart = readGuestItems('jewels_cart');
    const guestWishlist = readGuestItems('jewels_wishlist');

    try {
      localStorage.setItem('token', receivedToken);
      localStorage.setItem('user', JSON.stringify(receivedUser));
    } catch {
      // ignore
    }

    const mergeTasks = [];
    if (guestCart.length > 0) {
      mergeTasks.push(
        cartAPI.merge(guestCart).then((res) => {
          const merged = res?.data?.data?.items;
          if (Array.isArray(merged)) {
            localStorage.setItem('jewels_cart', JSON.stringify(merged));
          }
        })
      );
    }
    if (guestWishlist.length > 0) {
      mergeTasks.push(
        wishlistAPI.merge(guestWishlist).then((res) => {
          const merged = res?.data?.data?.items;
          if (Array.isArray(merged)) {
            localStorage.setItem('jewels_wishlist', JSON.stringify(merged));
          }
        })
      );
    }

    if (mergeTasks.length > 0) {
      await Promise.allSettled(mergeTasks);
      window.dispatchEvent(new CustomEvent('auth:merged'));
    }

    setToken(receivedToken);
    setUser(receivedUser);
    return authData;
  }, []);

  const login = useCallback(
    async (identifier, password) => {
      const { data } = await authAPI.login({ identifier, password });
      return completeAuthSession(data.data);
    },
    [completeAuthSession]
  );

  const register = useCallback(
    async (payload) => {
      const { data } = await authAPI.register(payload);
      return completeAuthSession(data.data);
    },
    [completeAuthSession]
  );

  const loginWithGoogle = useCallback(
    async (credential) => {
      const { data } = await authAPI.googleLogin(credential);
      return completeAuthSession(data.data);
    },
    [completeAuthSession]
  );

  const updateUserState = useCallback((nextUser) => {
    if (!nextUser) return;
    setUser(nextUser);
    try {
      localStorage.setItem('user', JSON.stringify(nextUser));
    } catch {
      // ignore
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        login,
        register,
        loginWithGoogle,
        logout,
        refreshUser: fetchUser,
        updateUserState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
