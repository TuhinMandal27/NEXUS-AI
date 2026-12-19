import { useEffect, useState } from "react";
import { Route, Routes } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import Navbar from "./components/Navbar";
import Dashboard from "./pages/Dashboard";
import Projects from "./pages/Projects";
import Memories from "./pages/Memories";
import Agents from "./pages/Agents";
import Handoffs from "./pages/Handoffs";
import Analytics from "./pages/Analytics";

export default function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem("nexus_theme") || "");
  useEffect(() => {
    if (theme) { document.documentElement.dataset.theme = theme; localStorage.setItem("nexus_theme", theme); }
  }, [theme]);
  const toggle = () => {
    const dark = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim() === "#090a1d";
    setTheme(dark ? "light" : "dark");
  };
  return (
    <div className="app">
      <Sidebar />
      <main>
        <Navbar onTheme={toggle} />
        <div className="page">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/memories" element={<Memories />} />
            <Route path="/agents" element={<Agents />} />
            <Route path="/handoffs" element={<Handoffs />} />
            <Route path="/analytics" element={<Analytics />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}
