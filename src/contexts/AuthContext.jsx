import { createContext, useContext, useState } from "react";
import { runPythonDatabase } from "@/lib/pythonRuntime";

const AuthContext = createContext(null);

/** UI state mirror; profile persistence and local prototype decisions run in Python. */
export const AuthProvider = ({ children }) => {
    const [state, setState] = useState(() => runPythonDatabase("auth", "getState"));

    const login = (email, password) => {
        const result = runPythonDatabase("auth", "login", { email, password });
        if (result.ok) setState(result.state);
        return result.ok;
    };
    const signup = (email, password) => {
        const result = runPythonDatabase("auth", "signup", { email, password });
        if (result.ok) setState(result.state);
        return result.ok;
    };
    const logout = () => setState(runPythonDatabase("auth", "logout"));
    const completeOnboarding = profile => {
        const result = runPythonDatabase("auth", "completeOnboarding", { profile });
        setState(result.state);
    };
    const updateProfile = updates => {
        const profile = runPythonDatabase("auth", "updateProfile", { updates });
        if (profile) setState(previous => ({ ...previous, profile }));
    };

    return <AuthContext.Provider value={{ ...state, login, signup, logout, completeOnboarding, updateProfile }}>
      {children}
    </AuthContext.Provider>;
};

export const useAuth = () => {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth must be used within AuthProvider");
    return ctx;
};
