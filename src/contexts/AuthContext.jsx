import React, { createContext, useContext, useState, useEffect } from "react";
const AuthContext = createContext(null);
export const AuthProvider = ({ children }) => {
    const [isLoggedIn, setIsLoggedIn] = useState(() => {
        return localStorage.getItem("auth_logged_in") === "true";
    });
    const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(() => {
        return localStorage.getItem("auth_onboarded") === "true";
    });
    const [profile, setProfile] = useState(() => {
        try {
            const saved = localStorage.getItem("user_profile");
            return saved ? JSON.parse(saved) : null;
        }
        catch {
            return null;
        }
    });
    useEffect(() => {
        localStorage.setItem("auth_logged_in", String(isLoggedIn));
    }, [isLoggedIn]);
    useEffect(() => {
        localStorage.setItem("auth_onboarded", String(hasCompletedOnboarding));
    }, [hasCompletedOnboarding]);
    useEffect(() => {
        if (profile)
            localStorage.setItem("user_profile", JSON.stringify(profile));
    }, [profile]);
    const login = (email, password) => {
        if (email && password.length >= 4) {
            setIsLoggedIn(true);
            return true;
        }
        return false;
    };
    const signup = (email, password) => {
        if (email && password.length >= 4) {
            setIsLoggedIn(true);
            setHasCompletedOnboarding(false);
            return true;
        }
        return false;
    };
    const logout = () => {
        setIsLoggedIn(false);
        setHasCompletedOnboarding(false);
        setProfile(null);
        localStorage.removeItem("auth_logged_in");
        localStorage.removeItem("auth_onboarded");
        localStorage.removeItem("user_profile");
    };
    const completeOnboarding = (p) => {
        setProfile(p);
        setIsLoggedIn(true);
        setHasCompletedOnboarding(true);
    };
    const updateProfile = (updates) => {
        setProfile(prev => prev ? { ...prev, ...updates } : null);
    };
    return (<AuthContext.Provider value={{ isLoggedIn, hasCompletedOnboarding, profile, login, signup, logout, completeOnboarding, updateProfile }}>
      {children}
    </AuthContext.Provider>);
};
export const useAuth = () => {
    const ctx = useContext(AuthContext);
    if (!ctx)
        throw new Error("useAuth must be used within AuthProvider");
    return ctx;
};
