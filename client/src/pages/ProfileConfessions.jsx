import React, { useEffect, useMemo, useState } from "react";
import { deleteConfession, fetchConfessions, updateConfession } from "../api/confession.api";
import { ConfirmDeleteModal } from "../components/common/ConfirmDeleteModal";
import { Button } from "../components/ui/Button";
import { Modal } from "../components/ui/Modal";
import { Input, Textarea } from "../components/ui/Input";
import { useToast } from "../context/ToastContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";

export default function ProfileConfessions() {
  const [confs, setConfs] = useState([]);
  const [target, setTarget] = useState(null);
  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({ title: "", tags: "", content: "" });
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();
  const { user } = useAuth();

  const userId = user?.id;
  const myConfs = useMemo(() => {
    if (!userId) return confs;
    return confs.filter((c) => {
      const authorId = c.author?._id || c.author?.id || c.author;
      return authorId?.toString?.() === userId.toString();
    });
  }, [confs, userId]);

  useEffect(() => {
    fetchConfessions({ page: 1, limit: 50 })
      .then((data) => setConfs(data?.confessions || []))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async () => {
    if (!target) return;
    const targetId = target.id || target._id;
    try {
      await deleteConfession(targetId);
      setConfs((prev) => prev.filter((c) => (c.id || c._id) !== targetId));
      setTarget(null);
    } catch (err) {
      addToast({ title: "Error", description: err?.response?.data?.message || "Delete failed" });
    }
  };

  const openEdit = (conf) => {
    setEditTarget(conf);
    setEditForm({
      title: conf.title || "",
      tags: (conf.tags || []).join(", "),
      content: conf.content || "",
    });
  };

  const handleUpdate = async () => {
    if (!editTarget) return;
    const targetId = editTarget.id || editTarget._id;
    const payload = {
      title: editForm.title,
      content: editForm.content,
      tags: editForm.tags.split(",").map((t) => t.trim()).filter(Boolean),
    };
    try {
      const res = await updateConfession(targetId, payload);
      const updated = res?.confession || res;
      setConfs((prev) =>
        prev.map((c) => ((c.id || c._id) === targetId ? { ...c, ...updated } : c))
      );
      setEditTarget(null);
    } catch (err) {
      addToast({ title: "Error", description: err?.response?.data?.message || "Update failed" });
    }
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <h1 className="text-3xl font-black text-white tracking-tight">Manage confessions</h1>
      <div className="space-y-4">
        {loading ? (
          <div className="glass border border-white/10 rounded-2xl p-6 text-indigo-300/60 font-medium text-center">Loading confessions...</div>
        ) : myConfs.map((c) => (
          <div key={c.id || c._id} className="glass border border-white/10 rounded-2xl p-5 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between hover:bg-white/5 transition-colors shadow-sm">
            <div className="space-y-1">
              <p className="text-lg font-bold text-gray-100 leading-tight">{c.title}</p>
              <div className="flex flex-wrap gap-2">
                {(c.tags || []).map(t => (
                  <span key={t} className="text-xs font-semibold text-indigo-300 bg-indigo-500/20 px-2 py-1.5 rounded-md border border-indigo-500/30">#{t}</span>
                ))}
              </div>
            </div>
            <div className="flex gap-3 w-full sm:w-auto">
              <Button variant="soft" onClick={() => openEdit(c)} className="flex-1 sm:flex-none justify-center">Edit</Button>
              <Button variant="danger" onClick={() => setTarget(c)} className="flex-1 sm:flex-none justify-center">Delete</Button>
            </div>
          </div>
        ))}
        {!loading && !myConfs.length && (
          <div className="glass border border-white/10 border-dashed rounded-2xl p-10 text-center text-indigo-300/60 font-medium text-lg">No confessions yet.</div>
        )}
      </div>
      <ConfirmDeleteModal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        onConfirm={handleDelete}
        itemLabel="confession"
      />
      <Modal open={Boolean(editTarget)} onClose={() => setEditTarget(null)} title="Edit confession">
        <div className="space-y-5 p-2">
          <div>
            <label className="text-sm font-semibold text-gray-300 mb-1 block">Title</label>
            <Input className="w-full text-white placeholder-gray-500 border-white/20 focus:ring-indigo-500/50 hover:border-white/30" value={editForm.title} onChange={(e) => setEditForm((f) => ({ ...f, title: e.target.value }))} />
          </div>
          <div>
            <label className="text-sm font-semibold text-gray-300 mb-1 block">Tags (comma separated)</label>
            <Input className="w-full text-white placeholder-gray-500 border-white/20 focus:ring-indigo-500/50 hover:border-white/30" value={editForm.tags} onChange={(e) => setEditForm((f) => ({ ...f, tags: e.target.value }))} />
          </div>
          <div>
            <label className="text-sm font-semibold text-gray-300 mb-1 block">Content</label>
            <Textarea className="w-full text-white placeholder-gray-500 border-white/20 focus:ring-indigo-500/50 hover:border-white/30" rows={6} value={editForm.content} onChange={(e) => setEditForm((f) => ({ ...f, content: e.target.value }))} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setEditTarget(null)} className="px-5">Cancel</Button>
            <Button onClick={handleUpdate} className="px-6 shadow-lg shadow-indigo-500/30">Save changes</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
