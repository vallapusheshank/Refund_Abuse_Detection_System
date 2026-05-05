import { createContext, useContext, useEffect, useMemo, useState } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    const username = localStorage.getItem("username");
    const email = localStorage.getItem("email");

    if (token) {
      setUser({
        token,
        username: username || "admin",
        email: email || "",
      });
    }

    setLoading(false);
  }, []);

  const login = ({ access_token, username, email }) => {
    localStorage.setItem("access_token", access_token);
    localStorage.setItem("username", username || "admin");
    localStorage.setItem("email", email || "");

    setUser({
      token: access_token,
      username: username || "admin",
      email: email || "",
    });
  };

  const logout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("username");
    localStorage.removeItem("email");
    setUser(null);
  };

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: !!user?.token,
      loading,
      login,
      logout,
    }),
    [user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}