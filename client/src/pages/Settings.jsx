import React, { useState } from "react";
import { Button } from "../components/ui/Button";

export default function Settings() {
  const [prefs, setPrefs] = useState({
    emailAlerts: true,
    darkMode: true,
    allowDMs: true,
  });

  const toggle = (key) => setPrefs((p) => ({ ...p, [key]: !p[key] }));

  return (
    <div className="glass-panel rounded-[2rem] p-8 space-y-8 max-w-3xl mx-auto shadow-[0_20px_40px_rgba(0,0,0,0.3)] animate-fade-in-up">
      <h1 className="text-3xl font-black text-white tracking-tight">Settings</h1>
      <div className="space-y-4">
        {[{ key: "emailAlerts", label: "Email alerts" }, { key: "allowDMs", label: "Allow DMs by default" }, { key: "darkMode", label: "Dark mode (active)" }].map((item) => (
          <label key={item.key} className="flex items-center justify-between gap-4 glass border border-white/10 rounded-2xl p-5 cursor-pointer hover:bg-white/5 transition-colors">
            <span className="text-base font-medium text-gray-200">{item.label}</span>
            <input type="checkbox" checked={prefs[item.key]} onChange={() => toggle(item.key)} className="w-5 h-5 accent-indigo-500 rounded focus:ring-indigo-500" />
          </label>
        ))}
      </div>
      <div className="pt-4 border-t border-white/10">
        <Button className="px-8 py-3 w-full sm:w-auto">Save preferences</Button>
      </div>
    </div>
  );
}
