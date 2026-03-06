import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Input, Textarea } from "../components/ui/Input";
import { Button } from "../components/ui/Button";
import { useToast } from "../context/ToastContext.jsx";
import { createSocietyUpdate } from "../api/societyUpdate.api";
import { uploadImage } from "../api/upload.api";

export default function SocietyUpdateNew() {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [form, setForm] = useState({ title: "", tags: "", imageUrl: "", club: "Society" });
  const [imageData, setImageData] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    if (imageData) setForm((f) => ({ ...f, imageUrl: imageData }));
  }, [imageData]);

  const handleImageFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setImageData(ev.target?.result || "");
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const tags = form.tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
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
      title: form.title.trim(),
      club: form.club || "Society",
      tags,
      imageUrl,
    };
    const res = await createSocietyUpdate(payload);
    const update = res?.update || res;
    addToast({ title: "Update posted", description: "Your society update is live" });
    navigate(`/society-updates/${update.id || update._id}`);
  };

  return (
    <div className="max-w-3xl mx-auto glass-panel border border-white/10 rounded-[2.5rem] shadow-[0_20px_40px_rgba(0,0,0,0.3)] p-8 sm:p-12 space-y-8 animate-fade-in-up">
      <div>
        <h1 className="text-3xl sm:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-300 tracking-tight mb-2">Post a society update</h1>
        <p className="text-lg text-indigo-200/80 font-medium">Title, tags, and an image are enough. Others will see it in the feed.</p>
      </div>
      <form className="space-y-6" onSubmit={handleSubmit}>
        <div className="glass p-6 rounded-3xl border border-white/5 space-y-6">
          <div>
            <label className="text-sm font-bold text-gray-300 mb-2 block tracking-wide">Title</label>
            <Input
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Event headline"
              required
              className="w-full text-lg py-3"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-6">
            <div>
              <label className="text-sm font-bold text-gray-300 mb-2 block tracking-wide">Club / Society</label>
            <Input
              value={form.club}
              onChange={(e) => setForm((f) => ({ ...f, club: e.target.value }))}
              placeholder="e.g., DramSoc"
            />
            </div>
            <div>
              <label className="text-sm font-bold text-gray-300 mb-2 block tracking-wide">Tags (comma separated)</label>
              <Input
                value={form.tags}
                onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))}
                placeholder="auditions, cultural"
              />
            </div>
          </div>
          <div className="space-y-3">
            <label className="text-sm font-bold text-gray-300 mb-2 block tracking-wide">Image URL</label>
            <div className="flex items-stretch rounded-xl border border-white/20 overflow-hidden focus-within:ring-2 focus-within:ring-indigo-500/50 focus-within:border-indigo-500/50 transition-all bg-white/5">
              <Input
                value={form.imageUrl}
                onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
                placeholder="https://example.com/photo.jpg"
                className="flex-1 h-full border-0 rounded-none focus:ring-0 bg-transparent text-white placeholder-gray-500"
              />
              <label className="px-6 self-stretch flex items-center text-sm font-bold text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 border-l border-white/20 cursor-pointer whitespace-nowrap transition-colors">
              Choose file
                <input type="file" accept="image/*" onChange={handleImageFile} className="hidden" />
              </label>
            </div>
            <div className="text-xs font-medium text-indigo-200/60 pb-2">Paste a URL or choose a file to upload.</div>
            {imageData && (
              <div className="rounded-2xl overflow-hidden border border-white/10 mt-4 shadow-lg">
                <img src={imageData} alt="preview" className="w-full h-64 object-cover" />
              </div>
            )}
          </div>
        </div>
        <div className="flex justify-end gap-4 pt-4">
          <Button variant="ghost" type="button" onClick={() => navigate(-1)} className="px-6 py-3 text-base">
            Cancel
          </Button>
          <Button type="submit" disabled={uploadingImage} className="px-8 py-3 text-base shadow-[0_8px_20px_rgba(79,70,229,0.3)] hover:shadow-[0_12px_25px_rgba(79,70,229,0.5)]">
            {uploadingImage ? "Uploading..." : "Post update"}
          </Button>
        </div>
      </form>
    </div>
  );
}
