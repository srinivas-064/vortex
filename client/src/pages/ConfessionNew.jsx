import React, { useState } from "react";
import { createConfession } from "../api/confession.api";
import { Button } from "../components/ui/Button";
import { Input, Textarea } from "../components/ui/Input";
import { useNavigate } from "react-router-dom";
import { useToast } from "../context/ToastContext.jsx";

export default function ConfessionNew() {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [form, setForm] = useState({
    title: "",
    content: "",
    tags: "",
    mood: "🥲",
    allowDMs: true,
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === "checkbox" ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      title: form.title,
      content: form.content,
      tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
      mood: form.mood,
      allowDMs: form.allowDMs,
      isAnonymous: true,
      author: form.allowDMs ? "You" : "Anonymous",
    };
    const res = await createConfession(payload);
    const confession = res?.confession || res;
    addToast({ title: "Confession posted", description: "Your confession is live" });
    navigate(`/confessions/${confession.id || confession._id}`);
  };

  return (
    <div className="glass-panel border border-white/10 rounded-[2rem] shadow-[0_20px_40px_rgba(0,0,0,0.3)] p-8 max-w-3xl mx-auto animate-fade-in-up">
      <h1 className="text-3xl font-black text-white mb-2 tracking-tight">Share a confession</h1>
      <p className="text-sm text-indigo-200/80 mb-8 font-medium">Anonymous by default. Toggle DMs if you want replies.</p>
      <form className="space-y-6" onSubmit={handleSubmit}>
        <div>
          <label className="text-sm font-semibold text-gray-300 mb-2 block">Title</label>
          <Input name="title" value={form.title} onChange={handleChange} required className="w-full placeholder-gray-500 text-white" />
        </div>
        <div>
          <label className="text-sm font-semibold text-gray-300 mb-2 block">Content</label>
          <Textarea name="content" value={form.content} onChange={handleChange} rows={5} required className="w-full placeholder-gray-500 text-white" />
        </div>
        <div className="grid sm:grid-cols-2 gap-6">
          <div>
            <label className="text-sm font-semibold text-gray-300 mb-2 block">Mood</label>
            <select
              name="mood"
              value={form.mood}
              onChange={handleChange}
              className="w-full glass-input rounded-xl px-4 py-3 text-white appearance-none cursor-pointer"
            >
              {"😍 🥲 😡 😭".split(" ").map((m) => (
                <option key={m} className="bg-slate-800 text-white">{m}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-sm font-semibold text-gray-300 mb-2 block">Tags (comma separated)</label>
            <Input name="tags" value={form.tags} onChange={handleChange} placeholder="friendship, labs" className="w-full placeholder-gray-500 text-white" />
          </div>
        </div>
        <div className="glass border border-white/10 rounded-xl p-4 flex items-center gap-3 mt-4">
          <input type="checkbox" name="allowDMs" checked={form.allowDMs} onChange={handleChange} className="w-5 h-5 accent-indigo-500 rounded focus:ring-indigo-500 cursor-pointer" />
          <span className="text-sm font-medium text-gray-200 cursor-pointer" onClick={() => setForm(f => ({...f, allowDMs: !f.allowDMs}))}>Allow DMs (shows Message anonymously button)</span>
        </div>
        <div className="pt-4 border-t border-white/10">
          <Button type="submit" className="w-full py-3 text-lg rounded-xl shadow-lg shadow-indigo-500/30 font-bold">Post Confession</Button>
        </div>
      </form>
    </div>
  );
}
