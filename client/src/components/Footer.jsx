import React from "react";

export default function Footer() {
  return (
    <footer className="glass border-t border-white/10 py-10 mt-10">
      <div className="max-w-7xl mx-auto px-4 grid gap-8 md:grid-cols-3 text-sm text-gray-300">
        <div>
          <h4 className="font-semibold text-white mb-3 flex items-center gap-2">Explore</h4>
          <ul className="space-y-2">
            <li><a className="hover:text-indigo-400 transition-colors" href="/">Home</a></li>
            <li><a className="hover:text-indigo-400 transition-colors" href="/about">About</a></li>
            <li><a className="hover:text-indigo-400 transition-colors" href="/contact">Contact</a></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-white mb-3">Account</h4>
          <ul className="space-y-2">
            <li><a className="hover:text-indigo-400 transition-colors" href="/auth/login">Sign in</a></li>
            <li><a className="hover:text-indigo-400 transition-colors" href="/auth/signup">Create account</a></li>
            <li><a className="hover:text-indigo-400 transition-colors" href="/previous-chats">Friends</a></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold text-white mb-3">Stay in touch</h4>
          <ul className="space-y-2">
            <li><a className="hover:text-indigo-400 transition-colors" href="mailto:chatwebkgp@gmail.com">chatwebkgp@gmail.com</a></li>
            <li className="flex gap-4 text-indigo-400 mt-4">
              <span className="cursor-pointer hover:text-white transition-colors">🐦 Twitter</span>
              <span className="cursor-pointer hover:text-white transition-colors">📸 Insta</span>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
