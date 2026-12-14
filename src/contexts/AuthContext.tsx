import React, { createContext, useContext, useState, useEffect } from "react";

export interface UserProfile {
  name: string;
  age: number;
  gender: string;
  height: number; // cm
  weight: number; // kg
  goal: string;
  goalMode: "gain" | "loss" | "maintain";
  activityLevel: "Beginner" | "Intermediate" | "Advanced";
  dietType: "veg" | "nonveg" | "vegan";
  proteinGoal: number; // grams
  carbsGoal: number; // grams
  bodyType?: "ectomorph" | "mesomorph" | "endomorph";
  dailyProteinIntake?: number; // grams currently eating
  dailyCarbIntake?: number; // grams currently eating
  mealsPerDay?: number;
  waterIntake?: number; // liters
  sleepHours?: number;
  gymFrequency?: number; // days per week
  cardioMinutes?: number; // per week
  workoutDayType?: "chest" | "shoulders" | "legs" | "full_body" | "rest" | "other";
}

interface AuthContextType {
  isLoggedIn: boolean;
  hasCompletedOnboarding: boolean;
  profile: UserProfile | null;
  login: (email: string, password: string) => boolean;
  signup: (email: string, password: string) => boolean;
  logout: () => void;
  completeOnboarding: (profile: UserProfile) => void;
  updateProfile: (updates: Partial<UserProfile>) => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return localStorage.getItem("auth_logged_in") === "true";
  });
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(() => {
    return localStorage.getItem("auth_onboarded") === "true";
  });
  const [profile, setProfile] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem("user_profile");
      return saved ? JSON.parse(saved) : null;
    } catch { return null; }
  });

  useEffect(() => {
    localStorage.setItem("auth_logged_in", String(isLoggedIn));
  }, [isLoggedIn]);

  useEffect(() => {
    localStorage.setItem("auth_onboarded", String(hasCompletedOnboarding));
  }, [hasCompletedOnboarding]);

  useEffect(() => {
    if (profile) localStorage.setItem("user_profile", JSON.stringify(profile));
  }, [profile]);

  const login = (email: string, password: string) => {
    if (email && password.length >= 4) {
      setIsLoggedIn(true);
      return true;
    }
    return false;
  };

  const signup = (email: string, password: string) => {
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

  const completeOnboarding = (p: UserProfile) => {
    setProfile(p);
    setIsLoggedIn(true);
    setHasCompletedOnboarding(true);
  };

  const updateProfile = (updates: Partial<UserProfile>) => {
    setProfile(prev => prev ? { ...prev, ...updates } : null);
  };

  return (
    <AuthContext.Provider value={{ isLoggedIn, hasCompletedOnboarding, profile, login, signup, logout, completeOnboarding, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
