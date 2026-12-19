import {
  createContext,
  useContext,
  useState,
} from "react";

import {
  loginUser,
  registerUser,
} from "../services/auth.service";

const AuthContext = createContext(null);

// Read previously saved user information
const getSavedUser = () => {
  try {
    const savedUser = localStorage.getItem("powise_user");

    return savedUser ? JSON.parse(savedUser) : null;
  } catch {
    localStorage.removeItem("powise_user");
    localStorage.removeItem("powise_token");

    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(getSavedUser);

  const [token, setToken] = useState(
    () => localStorage.getItem("powise_token")
  );

  const [loading, setLoading] = useState(false);

  // Save authentication data
  const saveAuthData = (data) => {
    localStorage.setItem("powise_token", data.token);

    localStorage.setItem(
      "powise_user",
      JSON.stringify(data.user)
    );

    setToken(data.token);
    setUser(data.user);
  };

  // REGISTER
  const register = async (formData) => {
    setLoading(true);

    try {
      const data = await registerUser(formData);

      if (data.success && data.token && data.user) {
        saveAuthData(data);
      }

      return data;

    } finally {
      setLoading(false);
    }
  };

  // LOGIN
  const login = async (credentials) => {
    setLoading(true);

    try {
      const data = await loginUser(credentials);

      if (data.success && data.token && data.user) {
        saveAuthData(data);
      }

      return data;

    } finally {
      setLoading(false);
    }
  };

  // LOGOUT
  const logout = () => {
    localStorage.removeItem("powise_token");
    localStorage.removeItem("powise_user");

    setToken(null);
    setUser(null);
  };

  const value = {
    user,
    token,
    loading,
    isAuthenticated: Boolean(token && user),
    register,
    login,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to access authentication
export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
};