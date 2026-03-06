import React, { useState } from "react";
import { createBlog } from "../api/blog.api";
import { Button } from "../components/ui/Button";
import { Input, Textarea } from "../components/ui/Input";
import { useNavigate } from "react-router-dom";
import { useToast } from "../context/ToastContext.jsx";
import { uploadImage } from "../api/upload.api";

export default function BlogNew() {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [form, setForm] = useState({ title: "", tags: "", content: "", imageUrl: "" });
  const [uploadingImage, setUploadingImage] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleImageFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) =>
      setForm((prev) => ({ ...prev, imageUrl: ev.target?.result || "" }));
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    let imageUrl = form.imageUrl;
    if (imageUrl?.startsWith("data:")) {
      try {
        setUploadingImage(true);
        const uploaded = await uploadImage(imageUrl);
        imageUrl = uploaded?.url || imageUrl;
        setForm((prev) => ({ ...prev, imageUrl }));
    } catch (err) {
      void err;
        addToast({ title: "Upload failed", description: "Unable to upload image" });
        setUploadingImage(false);
        return;
      } finally {
        setUploadingImage(false);
      }
    }
    const payload = {
      title: form.title,
      tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
      content: form.content,
      imageUrl,
      author: "You",
    };
    const res = await createBlog(payload);
    const blog = res?.blog || res;
    addToast({ title: "Blog created", description: "Your post is live" });
    navigate(`/blogs/${blog?.id || blog?._id}`);
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] animate-fade-in-up">
      <div className="glass-panel border border-white/10 rounded-[2rem] shadow-[0_20px_40px_rgba(0,0,0,0.3)] p-8 space-y-6">
        <h1 className="text-3xl font-black text-white tracking-tight">Create a blog</h1>
        <form className="space-y-5" onSubmit={handleSubmit}>
          <div>
            <label className="text-sm font-semibold text-gray-300 mb-2 block">Title</label>
            <Input name="title" value={form.title} onChange={handleChange} required className="placeholder-gray-500 text-white w-full" />
          </div>
          <div>
            <label className="text-sm font-semibold text-gray-300 mb-2 block">Tags</label>
            <Input name="tags" value={form.tags} onChange={handleChange} placeholder="tips, study" className="placeholder-gray-500 text-white w-full" />
          </div>
          <div className="space-y-3">
            <label className="text-sm font-semibold text-gray-300 mb-2 block">Image URL</label>
            <div className="flex items-stretch rounded-xl border border-white/10 overflow-hidden focus-within:ring-2 focus-within:ring-indigo-500/50">
              <Input
                name="imageUrl"
                value={form.imageUrl}
                onChange={handleChange}
                placeholder="https://..."
                className="flex-1 h-full border-0 rounded-none focus:ring-0 text-white placeholder-gray-500 bg-black/20"
              />
              <label className="px-6 self-stretch flex items-center text-sm font-bold text-indigo-300 bg-indigo-900/40 border-l border-white/10 cursor-pointer whitespace-nowrap hover:bg-indigo-900/60 transition-colors">
                Choose file
                <input type="file" accept="image/*" onChange={handleImageFile} className="hidden" />
              </label>
            </div>
            <div className="text-xs text-gray-400">Paste a URL or choose a file to upload.</div>
          </div>
          <div>
            <label className="text-sm font-semibold text-gray-300 mb-2 block">Content</label>
            <Textarea name="content" value={form.content} onChange={handleChange} rows={8} required className="w-full text-white placeholder-gray-500" />
          </div>
          <Button type="submit" disabled={uploadingImage} className="w-full py-3 text-lg rounded-xl">
            {uploadingImage ? "Uploading..." : "Publish"}
          </Button>
        </form>
      </div>

      <div className="glass-panel border border-white/10 rounded-[2rem] shadow-[0_20px_40px_rgba(0,0,0,0.3)] p-8">
        <h2 className="text-2xl font-black text-white mb-2">Preview</h2>
        <p className="text-sm text-indigo-300/80 mb-6 font-medium">Live preview of your post</p>
        <div className="glass border border-white/5 rounded-2xl p-6 space-y-4">
          <h3 className="text-2xl font-semibold text-white leading-tight">{form.title || "Your title"}</h3>
          {form.imageUrl && (
            <img src={form.imageUrl} alt="preview" className="w-full h-64 object-cover rounded-xl shadow-lg border border-white/10" />
          )}
          <p className="text-sm sm:text-base text-gray-300 whitespace-pre-line leading-relaxed">
            {form.content || "Start writing to see preview..."}
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            {form.tags
              .split(",")
              .filter(Boolean)
              .map((t) => (
                <span key={t} className="text-xs font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-3 py-1.5 rounded-full">
                  #{t.trim()}
                </span>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}
