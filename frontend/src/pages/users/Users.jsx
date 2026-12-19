import { useCallback, useEffect, useState } from "react";
import { UserPlus, RefreshCw, ShieldCheck, Users as UsersIcon } from "lucide-react";
import api from "../../services/api";

const emptyForm = { name: "", email: "", password: "", role: "EMPLOYEE" };

export default function Users() {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [roleChanges, setRoleChanges] = useState({});

  const loadUsers = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const { data } = await api.get("/users");
      setUsers(data.users || []);
      setRoleChanges(Object.fromEntries((data.users || []).map((u) => [u.id, u.role])));
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load users.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { loadUsers(); }, [loadUsers]);

  const createUser = async (event) => {
    event.preventDefault(); setSaving(true); setError(""); setMessage("");
    try {
      const { data } = await api.post("/users", form);
      setMessage(data.message || "User created successfully.");
      setForm(emptyForm);
      await loadUsers();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to create user.");
    } finally { setSaving(false); }
  };

  const saveRole = async (id) => {
    setError(""); setMessage("");
    try {
      const { data } = await api.patch(`/users/${id}/role`, { role: roleChanges[id] });
      setMessage(data.message || "Role updated.");
      await loadUsers();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update role.");
      await loadUsers();
    }
  };

  const roleBadge = (role) => role === "ADMIN" ? "bg-violet-100 text-violet-800" : role === "MANAGER" ? "bg-blue-100 text-blue-800" : "bg-slate-100 text-slate-700";

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-1">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-bold text-slate-900">User & Role Management</h1><p className="mt-1 text-sm text-slate-500">Create team accounts and manage access within your organization.</p></div>
        <button onClick={loadUsers} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"><RefreshCw size={16}/> Refresh</button>
      </div>

      {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {message && <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{message}</div>}

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2"><UserPlus className="text-violet-600" size={20}/><h2 className="text-lg font-semibold text-slate-900">Create team account</h2></div>
        <form onSubmit={createUser} className="grid gap-4 md:grid-cols-2">
          <label className="text-sm font-medium text-slate-700">Full name<input required minLength={2} value={form.name} onChange={(e) => setForm({...form,name:e.target.value})} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-violet-500" placeholder="Employee name"/></label>
          <label className="text-sm font-medium text-slate-700">Email address<input required type="email" value={form.email} onChange={(e) => setForm({...form,email:e.target.value})} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-violet-500" placeholder="name@company.com"/></label>
          <label className="text-sm font-medium text-slate-700">Temporary password<input required type="password" minLength={8} value={form.password} onChange={(e) => setForm({...form,password:e.target.value})} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-violet-500" placeholder="At least 8 characters"/></label>
          <label className="text-sm font-medium text-slate-700">Assign role<select value={form.role} onChange={(e) => setForm({...form,role:e.target.value})} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="EMPLOYEE">Employee</option><option value="MANAGER">Manager</option></select></label>
          <div className="md:col-span-2"><button disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60"><UserPlus size={17}/>{saving ? "Creating..." : "Create account"}</button><p className="mt-2 text-xs text-slate-500">For security, this screen creates Manager and Employee accounts. Existing Admin accounts remain protected.</p></div>
        </form>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b border-slate-100 p-5"><UsersIcon className="text-violet-600" size={20}/><h2 className="text-lg font-semibold text-slate-900">Organization members</h2><span className="ml-auto rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{users.length} users</span></div>
        {loading ? <p className="p-6 text-sm text-slate-500">Loading users...</p> : users.length === 0 ? <p className="p-6 text-sm text-slate-500">No users found.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">User</th><th className="px-5 py-3">Email</th><th className="px-5 py-3">Current role</th><th className="px-5 py-3">Manage role</th></tr></thead><tbody className="divide-y divide-slate-100">{users.map((u) => <tr key={u.id}><td className="px-5 py-4 font-medium text-slate-800">{u.name}</td><td className="px-5 py-4 text-slate-600">{u.email}</td><td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${roleBadge(u.role)}`}>{u.role}</span></td><td className="px-5 py-4">{u.role === "ADMIN" ? <span className="inline-flex items-center gap-1 text-xs text-slate-500"><ShieldCheck size={15}/> Protected Admin</span> : <div className="flex items-center gap-2"><select aria-label={`Role for ${u.name}`} value={roleChanges[u.id] || u.role} onChange={(e) => setRoleChanges({...roleChanges,[u.id]:e.target.value})} className="rounded-md border border-slate-300 bg-white px-2 py-1.5"><option value="EMPLOYEE">Employee</option><option value="MANAGER">Manager</option></select><button disabled={roleChanges[u.id] === u.role} onClick={() => saveRole(u.id)} className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-30">Save</button></div>}</td></tr>)}</tbody></table></div>}
      </section>
    </div>
  );
}
