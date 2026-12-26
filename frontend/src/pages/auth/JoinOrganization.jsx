import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Building2, CheckCircle2, Clock3, Mail, Lock, UserRound, ShieldCheck } from "lucide-react";
import api from "../../services/api";

const inputClass = "mt-1 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100";

export default function JoinOrganization() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";
  const [organization, setOrganization] = useState(null);
  const [expiresAt, setExpiresAt] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });

  useEffect(() => {
    let active = true;
    const loadLink = async () => {
      if (!token) {
        setError("This joining link is missing its invitation token.");
        setLoading(false);
        return;
      }
      try {
        const { data } = await api.get(`/auth/join/${encodeURIComponent(token)}`);
        if (active) {
          setOrganization(data.organization);
          setExpiresAt(data.expiresAt);
        }
      } catch (err) {
        if (active) setError(err.response?.data?.message || "This joining link is invalid or expired.");
      } finally {
        if (active) setLoading(false);
      }
    };
    loadLink();
    return () => { active = false; };
  }, [token]);

  const update = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setError("");
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post("/auth/join", {
        token,
        name: form.name,
        email: form.email,
        password: form.password,
      });
      setSuccess(data.message || "Your request has been submitted.");
      setForm({ name: "", email: "", password: "", confirmPassword: "" });
    } catch (err) {
      setError(err.response?.data?.message || "Could not submit your join request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-xl">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700"><Building2 size={25}/></div>
          <p className="text-sm font-bold tracking-widest text-indigo-600">POWISE</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">Join your organization</h1>
          <p className="mt-2 text-sm text-slate-500">Create your account using the company joining link.</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          {loading ? (
            <p className="py-8 text-center text-sm text-slate-500">Verifying your company joining link...</p>
          ) : success ? (
            <div className="py-5 text-center">
              <CheckCircle2 className="mx-auto mb-4 text-emerald-500" size={48}/>
              <h2 className="text-xl font-bold text-slate-900">Request submitted</h2>
              <p className="mt-3 text-sm leading-6 text-slate-600">{success}</p>
              <div className="mt-6 rounded-xl bg-amber-50 p-4 text-left text-sm text-amber-800">
                <div className="mb-1 flex items-center gap-2 font-semibold"><Clock3 size={17}/> What happens next?</div>
                An organization administrator must approve your request. You can sign in after approval.
              </div>
              <Link to="/login" className="mt-6 inline-flex rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700">Go to sign in</Link>
            </div>
          ) : error && !organization ? (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
              <p className="mt-3 text-slate-600">Please contact your company administrator and request a new joining link.</p>
              <Link to="/login" className="mt-4 inline-block font-semibold text-indigo-600 hover:underline">Back to sign in</Link>
            </div>
          ) : organization ? (
            <>
              <div className="mb-6 rounded-xl border border-indigo-100 bg-indigo-50 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-indigo-600"><ShieldCheck size={16}/> Joining organization</div>
                <p className="mt-1 text-lg font-bold text-slate-900">{organization.name}</p>
                {expiresAt && <p className="mt-1 text-xs text-slate-500">Link expires: {new Date(expiresAt).toLocaleString()}</p>}
              </div>
              <form onSubmit={submit} className="space-y-4">
                <label className="block text-sm font-medium text-slate-700">Full name
                  <span className="relative block"><UserRound className="absolute left-3 top-3.5 text-slate-400" size={18}/><input name="name" value={form.name} onChange={update} required minLength={2} maxLength={100} autoComplete="name" placeholder="Your full name" className={`${inputClass} pl-10`}/></span>
                </label>
                <label className="block text-sm font-medium text-slate-700">Work email
                  <span className="relative block"><Mail className="absolute left-3 top-3.5 text-slate-400" size={18}/><input name="email" type="email" value={form.email} onChange={update} required autoComplete="email" placeholder="you@company.com" className={`${inputClass} pl-10`}/></span>
                </label>
                <label className="block text-sm font-medium text-slate-700">Password
                  <span className="relative block"><Lock className="absolute left-3 top-3.5 text-slate-400" size={18}/><input name="password" type="password" value={form.password} onChange={update} required minLength={8} maxLength={100} autoComplete="new-password" placeholder="At least 8 characters" className={`${inputClass} pl-10`}/></span>
                </label>
                <label className="block text-sm font-medium text-slate-700">Confirm password
                  <input name="confirmPassword" type="password" value={form.confirmPassword} onChange={update} required minLength={8} autoComplete="new-password" placeholder="Re-enter your password" className={inputClass}/>
                </label>
                {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
                <button type="submit" disabled={submitting} className="w-full rounded-xl bg-indigo-600 px-5 py-3.5 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50">{submitting ? "Submitting request..." : "Request to join organization"}</button>
              </form>
              <p className="mt-5 text-center text-sm text-slate-500">Already have an account? <Link to="/login" className="font-semibold text-indigo-600 hover:underline">Sign in</Link></p>
              <p className="mt-4 text-xs leading-5 text-slate-400">Your account will remain pending until an organization administrator approves it. This link can be shared with multiple employees until it expires or is disabled.</p>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
