import React from "react";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";

export function ConfirmDeleteModal({ open, onClose, onConfirm, itemLabel = "item" }) {
  return (
    <Modal open={open} onClose={onClose} title={`Delete ${itemLabel}?`}>
      <p className="text-sm text-indigo-200/80 mb-6 font-medium">This action cannot be undone.</p>
      <div className="flex justify-end gap-3 pt-4 border-t border-white/10 mt-2">
        <Button variant="ghost" onClick={onClose} className="px-6">
          Cancel
        </Button>
        <Button variant="danger" onClick={onConfirm} className="px-6 shadow-lg shadow-rose-500/30">
          Delete
        </Button>
      </div>
    </Modal>
  );
}
