import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { Button } from "../components/ui/Button";
import { Input } from "../components/ui/Input";
import { useToast } from "../context/ToastContext.jsx";
import { sendSignupOtp } from "../api/auth.api";

export default function Signup() {
  const { signup, loading } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", gender: "" });
  const [error, setError] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [expiresAt, setExpiresAt] = useState(null);
  const [countdown, setCountdown] = useState(0);
  const [sendingOtp, setSendingOtp] = useState(false);
  const campusDomain = "kgpian.iitkgp.ac.in";
  const isCampusEmail = (value) =>
    value.toLowerCase().endsWith(`@${campusDomain}`);

  useEffect(() => {
    if (!expiresAt) return;
    const tick = () => {
      const remaining = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
      setCountdown(remaining);
      if (remaining === 0) setOtpSent(false);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expiresAt]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const cleanEmail = form.email.trim();
    if (!isCampusEmail(cleanEmail)) {
      setError(`Use your campus email (@${campusDomain})`);
      return;
    }
    if (!form.gender) {
      setError("Please select a gender");
      return;
    }
    if (!otpSent || !otp.trim()) {
      setError("Please request and enter OTP");
      return;
    }
    try {
      await signup({ ...form, email: cleanEmail, otp: otp.trim() });
      addToast({ title: "Account created", description: "You are signed in" });
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Signup failed");
    }
  };

  const handleSendOtp = async () => {
    setError("");
    const cleanEmail = form.email.trim();
    if (!cleanEmail) {
      setError("Enter your email");
      return;
    }
    if (!isCampusEmail(cleanEmail)) {
      setError(`Use your campus email (@${campusDomain})`);
      return;
    }
    try {
      setSendingOtp(true);
      await sendSignupOtp(cleanEmail);
      setOtpSent(true);
      setExpiresAt(Date.now() + 5 * 60 * 1000);
      addToast({ title: "OTP sent", description: "Check your email (expires in 5 min)." });
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to send OTP");
    } finally {
      setSendingOtp(false);
    }
  };

  return (
    <div className="glass-panel rounded-[2rem] p-8 w-full max-w-md mx-auto mt-6 animate-fade-in-up shadow-[0_20px_40px_rgba(0,0,0,0.3)]">
      <h1 className="text-3xl font-black text-white mb-2 tracking-tight">Create account</h1>
      <p className="text-sm text-indigo-200/80 mb-6 font-medium">Sign up with your details.</p>
      {error && <div className="mb-4 text-sm text-red-200 bg-red-900/40 border border-red-500/30 rounded-xl p-3 backdrop-blur-sm">{error}</div>}
      <form className="space-y-4" onSubmit={handleSubmit}>
        <div>
          <label className="text-sm font-semibold text-gray-200 mb-1 block">Name</label>
          <Input name="name" value={form.name} onChange={handleChange} placeholder="Your name" required className="placeholder-gray-500 text-white block w-full" />
        </div>
        <div>
          <label className="text-sm font-semibold text-gray-200 mb-1 block">Email</label>
          <Input
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            placeholder={`you@${campusDomain}`}
            required
            className="placeholder-gray-500 text-white block w-full"
          />
        </div>
        <div>
          <label className="text-sm font-semibold text-gray-200 mb-1 block">Password</label>
          <Input name="password" type="password" value={form.password} onChange={handleChange} placeholder="Create a password" required className="placeholder-gray-500 text-white block w-full" />
        </div>
        <div>
          <label className="text-sm font-semibold text-gray-200 mb-1 block">Gender</label>
          <select
            name="gender"
            value={form.gender}
            onChange={handleChange}
            required
            className="w-full px-4 py-3 rounded-xl glass-input appearance-none cursor-pointer"
          >
            <option value="" disabled className="text-gray-900 bg-slate-200">
              Select gender
            </option>
            <option value="male" className="text-gray-900 bg-slate-200">Male</option>
            <option value="female" className="text-gray-900 bg-slate-200">Female</option>
          </select>
        </div>
        <div className="grid sm:grid-cols-[1fr_auto] gap-3 items-end">
          <div>
            <label className="text-sm font-semibold text-gray-200 mb-1 block">OTP</label>
            <Input
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="Enter 6-digit OTP"
              required
              disabled={!otpSent}
              className="placeholder-gray-500 text-white block w-full"
            />
            {otpSent && countdown > 0 && (
              <p className="text-xs text-indigo-300 mt-1 font-medium">
                Expires in {Math.floor(countdown / 60)}:{`${countdown % 60}`.padStart(2, "0")}
              </p>
            )}
          </div>
          <Button type="button" variant="soft" onClick={handleSendOtp} disabled={sendingOtp}>
            {sendingOtp ? "Sending..." : otpSent ? "Resend OTP" : "Send OTP"}
          </Button>
        </div>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "Creating..." : "Sign Up"}
        </Button>
      </form>
      <p className="text-sm text-gray-400 mt-6 text-center">
        Already have an account? <Link className="text-indigo-400 font-semibold hover:text-indigo-300 transition-colors" to="/auth/login">Sign in</Link>
      </p>
    </div>
  );
}
