import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Building2, User, Mail, Lock, ShieldCheck, CheckCircle2, Search } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";

const inputClass = "mt-1 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100";

export default function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "", organizationName: "", gstin: "" });
  const [checking, setChecking] = useState(false);
  const [checked, setChecked] = useState(false);
  const [companyMessage, setCompanyMessage] = useState("");
  const [companyError, setCompanyError] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const update = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    if (event.target.name === "gstin") {
      setChecked(false);
      setCompanyMessage("");
      setCompanyError("");
    }
    setError("");
  };

  const checkCompany = async () => {
    setChecking(true);
    setChecked(false);
    setCompanyMessage("");
    setCompanyError("");
    try {
      const { data } = await api.post("/auth/check-organization", { gstin: form.gstin.trim().toUpperCase() });
      setChecked(true);
      if (data.exists) {
        setCompanyError(data.message);
      } else {
        setCompanyMessage("GSTIN format accepted and not currently registered on PoWise. This is a PoWise database check only, not official GST verification.");
      }
    } catch (err) {
      setCompanyError(err.response?.data?.message || "Please check the GSTIN format and try again.");
    } finally {
      setChecking(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (form.password !== form.confirmPassword) return setError("Passwords do not match.");
    if (!checked || companyError) return setError("Please check your GSTIN before continuing.");
    setLoading(true);
    try {
      const { confirmPassword, ...payload } = form;
      await register({ ...payload, gstin: payload.gstin.trim().toUpperCase() });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden w-1/2 flex-col justify-between bg-indigo-950 p-14 text-white lg:flex">
        <div className="flex items-center gap-3"><Building2 size={28}/><span className="text-2xl font-bold">PoWise</span></div>
        <div className="max-w-lg">
          <div className="mb-8 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm text-indigo-200"><ShieldCheck size={17}/> Procurement Made Intelligent</div>
          <h1 className="text-5xl font-bold leading-tight">Create your organization's intelligent procurement workspace.</h1>
          <p className="mt-6 text-lg leading-8 text-indigo-200">The first authorized user becomes the organization administrator. Existing organizations join through their company link.</p>
          <div className="mt-10 space-y-4">{["AI-powered invoice extraction", "Three-way reconciliation", "Controlled team access", "Human approval workflows"].map((item) => <div key={item} className="flex items-center gap-3"><CheckCircle2 className="text-indigo-400"/><span>{item}</span></div>)}</div>
        </div>
        <p className="text-sm text-indigo-300">© 2026 PoWise</p>
      </aside>

      <main className="flex flex-1 items-center justify-center p-6 py-12">
        <div className="w-full max-w-lg">
          <div className="mb-8">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-indigo-600"><Building2 size={19}/> POWISE ORGANIZATION SETUP</div>
            <h2 className="text-3xl font-bold text-slate-900">Register your company</h2>
            <p className="mt-2 text-sm text-slate-500">Create a new organization. If your company already uses PoWise, ask its administrator for a joining link.</p>
          </div>

          <form onSubmit={submit} className="space-y-4">
            <label className="block text-sm font-medium text-slate-700">Company GSTIN
              <input name="gstin" value={form.gstin} onChange={update} required maxLength={15} placeholder="15-character GSTIN" className={inputClass}/>
            </label>
            <button type="button" onClick={checkCompany} disabled={checking || form.gstin.trim().length !== 15} className="inline-flex items-center gap-2 rounded-lg border border-indigo-200 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"><Search size={16}/>{checking ? "Checking..." : "Check company"}</button>
            {companyMessage && <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{companyMessage}</div>}
            {companyError && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{companyError}</div>}

            <label className="block text-sm font-medium text-slate-700">Legal / organization name
              <input name="organizationName" value={form.organizationName} onChange={update} required minLength={2} placeholder="Company's registered name" className={inputClass}/>
            </label>
            <label className="block text-sm font-medium text-slate-700">Your full name
              <input name="name" value={form.name} onChange={update} required minLength={2} placeholder="Full name" className={inputClass}/>
            </label>
            <label className="block text-sm font-medium text-slate-700">Work email
              <input name="email" type="email" value={form.email} onChange={update} required placeholder="you@company.com" className={inputClass}/>
            </label>
            <label className="block text-sm font-medium text-slate-700">Password
              <input name="password" type="password" value={form.password} onChange={update} required minLength={8} placeholder="At least 8 characters" className={inputClass}/>
            </label>
            <label className="block text-sm font-medium text-slate-700">Confirm password
              <input name="confirmPassword" type="password" value={form.confirmPassword} onChange={update} required minLength={8} placeholder="Re-enter password" className={inputClass}/>
            </label>

            {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
            <button type="submit" disabled={loading || !checked || Boolean(companyError)} className="w-full rounded-xl bg-indigo-600 px-5 py-3.5 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">{loading ? "Creating organization..." : "Create organization & Admin account"}</button>
          </form>
          <p className="mt-6 text-center text-sm text-slate-500">Already have an account? <Link to="/login" className="font-semibold text-indigo-600 hover:underline">Sign in</Link></p>
          <p className="mt-4 text-xs leading-5 text-slate-400">Note: This first release checks GSTIN format and whether the GSTIN is already registered on PoWise. It does not retrieve or certify official GST registration details.</p>
        </div>
      </main>
    </div>
  );
}
