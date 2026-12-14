import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

const storedTheme = localStorage.getItem("app_theme");
document.documentElement.classList.toggle("dark", storedTheme === "dark");
document.documentElement.classList.toggle("light", storedTheme !== "dark");

createRoot(document.getElementById("root")!).render(<App />);
