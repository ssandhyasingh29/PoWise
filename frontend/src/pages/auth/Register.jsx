import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  Building2,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    organizationName: "",
  });

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }));

    if (error) {
      setError("");
    }
  };

  // Handle registration
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      // Remove confirmPassword before sending data to backend
      const { confirmPassword, ...registrationData } = formData;

      // Call registration function from AuthContext
      await register(registrationData);

      // Redirect after successful registration
      navigate("/dashboard", { replace: true });

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Registration failed. Please try again."
      );

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">

      {/* LEFT SECTION */}

      <div className="hidden lg:flex lg:w-1/2 bg-indigo-950 text-white p-14 flex-col justify-between">

        <div className="flex items-center gap-3">
          <div className="bg-indigo-500 p-2 rounded-xl">
            <Building2 size={25} />
          </div>

          <span className="text-2xl font-bold">
            PoWise
          </span>
        </div>

        <div className="max-w-lg">

          <div className="inline-flex items-center gap-2 bg-white/10 px-4 py-2 rounded-full text-sm text-indigo-200 mb-8">
            <ShieldCheck size={17} />
            Procurement Made Intelligent
          </div>

          <h1 className="text-5xl font-bold leading-tight">
            Take control of your
            <span className="text-indigo-400">
              {" "}procurement.
            </span>
          </h1>

          <p className="text-indigo-200 mt-6 text-lg leading-8">
            Bring your suppliers, purchase orders,
            goods receipts and invoices together
            in one intelligent workspace.
          </p>

          <div className="mt-12 space-y-5">

            {[
              "Centralized supplier management",
              "AI-powered invoice extraction",
              "Automated three-way reconciliation",
              "Smart approval workflows",
            ].map((feature) => (
              <div
                key={feature}
                className="flex items-center gap-3"
              >
                <CheckCircle2
                  size={21}
                  className="text-indigo-400"
                />

                <span className="text-indigo-100">
                  {feature}
                </span>
              </div>
            ))}

          </div>

        </div>

        <p className="text-indigo-300 text-sm">
          © 2026 PoWise. All rights reserved.
        </p>

      </div>

      {/* RIGHT SECTION */}

      <div className="flex-1 flex items-center justify-center p-6 py-12">

        <div className="w-full max-w-md">

          {/* Mobile Logo */}

          <div className="lg:hidden flex items-center justify-center gap-2 mb-9">

            <Building2
              className="text-indigo-600"
              size={30}
            />

            <span className="text-2xl font-bold text-slate-900">
              PoWise
            </span>

          </div>

          {/* Heading */}

          <div className="mb-8">

            <p className="text-indigo-600 font-semibold text-sm mb-3">
              GET STARTED
            </p>

            <h2 className="text-3xl font-bold text-slate-900">
              Create your account
            </h2>

            <p className="text-slate-500 mt-3">
              Set up your organization and start managing procurement.
            </p>

          </div>

          <form
            onSubmit={handleSubmit}
            className="space-y-5"
          >

            {/* Full Name */}

            <div>

              <label className="block text-sm font-medium text-slate-700 mb-2">
                Full name
              </label>

              <div className="relative">

                <User
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  minLength={2}
                  required
                  className="w-full pl-12 pr-4 py-3.5 border border-slate-200 rounded-xl outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 transition"
                />

              </div>

            </div>

            {/* Organization Name */}

            <div>

              <label className="block text-sm font-medium text-slate-700 mb-2">
                Organization name
              </label>

              <div className="relative">

                <Building2
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="text"
                  name="organizationName"
                  value={formData.organizationName}
                  onChange={handleChange}
                  placeholder="Enter your company name"
                  minLength={2}
                  required
                  className="w-full pl-12 pr-4 py-3.5 border border-slate-200 rounded-xl outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 transition"
                />

              </div>

            </div>

            {/* Email */}

            <div>

              <label className="block text-sm font-medium text-slate-700 mb-2">
                Work email
              </label>

              <div className="relative">

                <Mail
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="you@company.com"
                  required
                  className="w-full pl-12 pr-4 py-3.5 border border-slate-200 rounded-xl outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 transition"
                />

              </div>

            </div>

            {/* Password */}

            <div>

              <label className="block text-sm font-medium text-slate-700 mb-2">
                Password
              </label>

              <div className="relative">

                <Lock
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Create a password"
                  minLength={8}
                  required
                  className="w-full pl-12 pr-12 py-3.5 border border-slate-200 rounded-xl outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 transition"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>

              </div>

              <p className="text-xs text-slate-400 mt-2">
                Password must contain at least 8 characters.
              </p>

            </div>

            {/* Confirm Password */}

            <div>

              <label className="block text-sm font-medium text-slate-700 mb-2">
                Confirm password
              </label>

              <div className="relative">

                <Lock
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type={showConfirmPassword ? "text" : "password"}
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Confirm your password"
                  required
                  className="w-full pl-12 pr-12 py-3.5 border border-slate-200 rounded-xl outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 transition"
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  {showConfirmPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>

              </div>

            </div>

            {/* Error Message */}

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 text-sm rounded-xl px-4 py-3">
                {error}
              </div>
            )}

            {/* Submit Button */}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 disabled:cursor-not-allowed text-white py-3.5 rounded-xl font-semibold flex items-center justify-center gap-2 transition shadow-lg shadow-indigo-200"
            >
              {loading ? "Creating account..." : "Create Account"}

              {!loading && <ArrowRight size={19} />}
            </button>

          </form>

          {/* Login Link */}

          <p className="text-center text-sm text-slate-500 mt-7">

            Already have an account?

            <Link
              to="/login"
              className="text-indigo-600 font-semibold ml-1 hover:text-indigo-800"
            >
              Sign in
            </Link>

          </p>

          <div className="flex items-center justify-center gap-2 text-xs text-slate-400 mt-9">
            <ShieldCheck size={15} />

            Your organization data stays protected.
          </div>

        </div>

      </div>

    </div>
  );
}

export default Register;