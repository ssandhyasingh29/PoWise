import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  Building2,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  FileCheck2,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (error) setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);
      setError("");

      await login(formData);

      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Login failed. Please check your credentials and try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full bg-[#f6f7fc]">

      {/* LEFT BRANDING PANEL */}

      <section className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-[#171936] p-12 text-white lg:flex xl:p-16">

        {/* Background Decoration */}
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-indigo-500/10 blur-3xl" />

        <div className="pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-purple-500/10 blur-3xl" />

        {/* Logo */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500 shadow-lg shadow-indigo-950/30">
            <Building2 size={25} />
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-wide">
              PoWise
            </h1>

            <p className="text-[10px] font-medium tracking-[2px] text-indigo-300">
              SMART PROCUREMENT
            </p>
          </div>
        </div>

        {/* Main Content */}
        <div className="relative z-10 max-w-xl">

          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm text-indigo-200">
            <ShieldCheck size={17} />
            Intelligent Procurement Management
          </div>

          <h2 className="text-4xl font-bold leading-tight xl:text-5xl">
            Smarter procurement.
            <span className="mt-2 block text-indigo-400">
              Better decisions.
            </span>
          </h2>

          <p className="mt-6 max-w-lg text-base leading-8 text-indigo-200 xl:text-lg">
            Simplify your procurement operations with AI-powered
            invoice extraction, intelligent reconciliation and
            seamless approval workflows.
          </p>

          {/* Feature Cards */}
          <div className="mt-10 grid grid-cols-2 gap-4">

            <div className="rounded-2xl border border-white/10 bg-white/10 p-5 backdrop-blur-sm">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
                <Sparkles size={22} />
              </div>

              <h3 className="text-lg font-semibold">
                AI Powered
              </h3>

              <p className="mt-1 text-sm leading-6 text-indigo-200">
                Intelligent invoice processing
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/10 p-5 backdrop-blur-sm">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
                <FileCheck2 size={22} />
              </div>

              <h3 className="text-lg font-semibold">
                3-Way Match
              </h3>

              <p className="mt-1 text-sm leading-6 text-indigo-200">
                Accurate invoice reconciliation
              </p>
            </div>

          </div>
        </div>

        {/* Footer */}
        <p className="relative z-10 text-xs text-indigo-300">
          © 2026 PoWise. All rights reserved.
        </p>

      </section>


      {/* RIGHT LOGIN SECTION */}

      <section className="flex min-h-screen w-full flex-1 items-center justify-center px-6 py-12 sm:px-10 lg:w-1/2">

        <div className="w-full max-w-[440px]">

          {/* Mobile Logo */}
          <div className="mb-12 flex items-center justify-center gap-3 lg:hidden">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Building2 size={25} />
            </div>

            <h1 className="text-2xl font-bold text-[#171936]">
              PoWise
            </h1>
          </div>

          {/* Heading */}
          <div className="mb-9">

            <p className="mb-3 text-sm font-bold tracking-wider text-indigo-600">
              WELCOME BACK
            </p>

            <h2 className="text-3xl font-bold tracking-tight text-[#171936] sm:text-4xl">
              Sign in to your account
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-500 sm:text-base">
              Enter your credentials to access your workspace.
            </p>

          </div>


          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-6">

            {/* EMAIL FIELD */}
            <div>

              <label
                htmlFor="email"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Email address
              </label>

              <div className="flex h-[52px] w-full items-center overflow-hidden rounded-xl border border-slate-200 bg-white transition focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-100">

                {/* Icon Container */}
                <div className="flex h-full w-12 shrink-0 items-center justify-center text-slate-400">
                  <Mail size={19} />
                </div>

                {/* Input */}
                <input
                  id="email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="you@company.com"
                  autoComplete="email"
                  required
                  className="h-full min-w-0 flex-1 border-0 bg-transparent px-1 pr-4 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:outline-none focus:ring-0"
                />

              </div>

            </div>


            {/* PASSWORD FIELD */}
            <div>

              <label
                htmlFor="password"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Password
              </label>

              <div className="flex h-[52px] w-full items-center overflow-hidden rounded-xl border border-slate-200 bg-white transition focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-100">

                {/* Icon Container */}
                <div className="flex h-full w-12 shrink-0 items-center justify-center text-slate-400">
                  <Lock size={19} />
                </div>

                {/* Input */}
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  className="h-full min-w-0 flex-1 border-0 bg-transparent px-1 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:outline-none focus:ring-0"
                />

                {/* Password Visibility */}
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="flex h-full w-12 shrink-0 items-center justify-center text-slate-400 transition hover:text-indigo-600"
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>

              </div>

            </div>


            {/* ERROR MESSAGE */}
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                {error}
              </div>
            )}


            {/* SUBMIT BUTTON */}
            <button
              type="submit"
              disabled={loading}
              className="flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign In"}

              {!loading && <ArrowRight size={19} />}
            </button>

          </form>


          {/* REGISTER LINK */}
          <p className="mt-8 text-center text-sm text-slate-500">
            Don't have an account?

            <Link
              to="/register"
              className="ml-1 font-semibold text-indigo-600 transition hover:text-indigo-800"
            >
              Create account
            </Link>
          </p>


          {/* SECURITY MESSAGE */}
          <div className="mt-10 flex items-center justify-center gap-2 text-xs text-slate-400">
            <ShieldCheck size={16} className="shrink-0" />

            <span>
              Secure access to your procurement workspace
            </span>
          </div>

        </div>

      </section>

    </div>
  );
}

export default Login;