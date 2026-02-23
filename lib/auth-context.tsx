import { createContext, useContext, useState, useMemo, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

interface Student {
  uid: string;
  name: string;
  department: string;
}

interface AuthContextValue {
  student: Student | null;
  isLoggedIn: boolean;
  login: (student: Student) => Promise<void>;
  logout: () => Promise<void>;
  restoreSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const STORAGE_KEY = "bims_student_session";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [student, setStudent] = useState<Student | null>(null);

  const login = async (s: Student) => {
    setStudent(s);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  };

  const logout = async () => {
    setStudent(null);
    await AsyncStorage.removeItem(STORAGE_KEY);
  };

  const restoreSession = async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        setStudent(JSON.parse(stored));
      }
    } catch {
      await AsyncStorage.removeItem(STORAGE_KEY);
    }
  };

  const value = useMemo(
    () => ({
      student,
      isLoggedIn: !!student,
      login,
      logout,
      restoreSession,
    }),
    [student]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
