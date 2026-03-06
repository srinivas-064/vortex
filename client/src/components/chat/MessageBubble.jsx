import React from "react";

const isImageAttachment = (attachment) => {
  if (!attachment) return false;
  if (attachment.kind === "image") return true;
  return /^image\//i.test(attachment.mimeType || "");
};

export function MessageBubble({ message }) {
  const isMine = message.from === "me";
  const attachment = message.attachment || null;
  const showImage = isImageAttachment(attachment);

  return (
    <div className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[80%] px-4 py-3 rounded-2xl text-sm shadow-sm border backdrop-blur-md ${
          isMine
            ? "bg-indigo-600/80 text-white border-indigo-400/30 rounded-br-sm"
            : "bg-gray-800/60 text-gray-100 border-gray-600/30 rounded-bl-sm"
        }`}
      >
        {message.text ? (
          <p className={attachment ? "mb-2" : ""}>{message.text}</p>
        ) : null}

        {attachment ? (
          showImage ? (
            <a
              href={attachment.url}
              target="_blank"
              rel="noreferrer"
              className="block"
            >
              <img
                src={attachment.url}
                alt={attachment.name || "attachment"}
                className="max-h-64 w-auto rounded-xl border border-white/20"
                loading="lazy"
              />
            </a>
          ) : (
            <a
              href={attachment.url}
              target="_blank"
              rel="noreferrer"
              className={`inline-flex items-center gap-2 underline ${
                isMine ? "text-indigo-100" : "text-indigo-300"
              }`}
            >
              <span>{attachment.name || "Download file"}</span>
            </a>
          )
        ) : null}
      </div>
    </div>
  );
}
