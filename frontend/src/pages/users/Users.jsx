import { useCallback, useEffect, useMemo, useState } from "react";
import {
  UserPlus, RefreshCw, ShieldCheck, Users as UsersIcon,
  Link2, Copy, Ban, CheckCircle2, XCircle, Clock3,
} from "lucide-react";
import api from "../../services/api";

const emptyForm = { name: "", email: "", password: "", role: "EMPLOYEE" };

export default function Users() {
  const [users, setUsers] = useState([]);
  const [pendingUsers, setPendingUsers] = useState([]);
  const [selectedPending, setSelectedPending] = useState([]);
  const [approvalRole, setApprovalRole] = useState("EMPLOYEE");
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [reviewBusy, setReviewBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [roleChanges, setRoleChanges] = useState({});
  const [joinUrl, setJoinUrl] = useState("");
  const [joinBusy, setJoinBusy] = useState(false);
  const [expiresAt, setExpiresAt] = useState("");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [usersResponse, pendingResponse] = await Promise.all([
        api.get("/users"),
        api.get("/users/pending"),
      ]);
      const nextUsers = usersResponse.data.users || [];
      const nextPending = pendingResponse.data.users || [];
      setUsers(nextUsers);
      setPendingUsers(nextPending);
      setSelectedPending((current) => current.filter((id) => nextPending.some((user) => user.id === id)));
      setRoleChanges(Object.fromEntries(nextUsers.map((user) => [user.id, user.role])));
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load organization users.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadUsers(); }, [loadUsers]);

  const allPendingSelected = useMemo(
    () => pendingUsers.length > 0 && pendingUsers.every((user) => selectedPending.includes(user.id)),
    [pendingUsers, selectedPending]
  );

  const createUser = async (event) => {
    event.preventDefault();
    setSaving(true); setError(""); setMessage("");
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

  const generateLink = async () => {
    setJoinBusy(true); setError(""); setMessage("");
    try {
      const { data } = await api.post("/users/join-link");
      setJoinUrl(data.joinUrl);
      setExpiresAt(data.expiresAt);
      setMessage(data.message);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to generate join link. Check FRONTEND_URL on the backend.");
    } finally { setJoinBusy(false); }
  };

  const disableLink = async () => {
    setJoinBusy(true); setError(""); setMessage("");
    try {
      const { data } = await api.delete("/users/join-link");
      setJoinUrl(""); setExpiresAt("");
      setMessage(data.message);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to disable join link.");
    } finally { setJoinBusy(false); }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl);
      setMessage("Company join link copied to clipboard.");
    } catch {
      setError("Clipboard access was blocked. Select and copy the link manually.");
    }
  };

  const togglePending = (id) => {
    setSelectedPending((current) => current.includes(id)
      ? current.filter((item) => item !== id)
      : [...current, id]);
  };

  const toggleAllPending = () => {
    setSelectedPending(allPendingSelected ? [] : pendingUsers.map((user) => user.id));
  };

  const reviewPending = async (decision) => {
    if (!selectedPending.length) return;
    const action = decision === "APPROVE" ? "approve" : "reject";
    const confirmation = `Are you sure you want to ${action} ${selectedPending.length} selected join request${selectedPending.length === 1 ? "" : "s"}?`;
    if (!window.confirm(confirmation)) return;

    setReviewBusy(true); setError(""); setMessage("");
    try {
      const { data } = await api.post("/users/pending/review", {
        userIds: selectedPending,
        decision,
        ...(decision === "APPROVE" ? { role: approvalRole } : {}),
      });
      setMessage(data.message || "Join requests reviewed.");
      setSelectedPending([]);
      await loadUsers();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to review selected requests.");
      await loadUsers();
    } finally {
      setReviewBusy(false);
    }
  };

  const roleBadge = (role) => role === "ADMIN"
    ? "bg-violet-100 text-violet-800"
    : role === "MANAGER" ? "bg-blue-100 text-blue-800" : "bg-slate-100 text-slate-700";

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-1">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">User & Role Management</h1>
          <p className="mt-1 text-sm text-slate-500">Manage organization members, review join requests, and share one joining link with your team.</p>
        </div>
        <button onClick={loadUsers} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">
          <RefreshCw size={16}/> Refresh
        </button>
      </div>

      {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {message && <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{message}</div>}

      <section className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-5">
        <div className="mb-2 flex items-center gap-2"><Link2 className="text-indigo-600" size={20}/><h2 className="text-lg font-semibold text-slate-900">Company-wide join link</h2></div>
        <p className="mb-4 text-sm text-slate-600">Generate one link and share it in your company communication channels. Employees who register through it enter a pending approval queue. The link expires after 7 days; generating a new link revokes the previous one.</p>
        <div className="flex flex-wrap gap-2">
          <button onClick={generateLink} disabled={joinBusy} className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">{joinBusy ? "Please wait..." : "Generate / Regenerate link"}</button>
          <button onClick={disableLink} disabled={joinBusy} className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"><Ban size={16}/> Disable link</button>
        </div>
        {joinUrl && <div className="mt-4 rounded-lg border border-slate-200 bg-white p-3">
          <div className="break-all text-sm text-slate-700">{joinUrl}</div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button onClick={copyLink} className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white"><Copy size={14}/> Copy link</button>
            {expiresAt && <span className="text-xs text-slate-500">Expires: {new Date(expiresAt).toLocaleString()}</span>}
          </div>
          <p className="mt-2 text-xs text-emerald-700">This link is ready to share. New members must be approved by an Admin before they can access PoWise.</p>
        </div>}
      </section>

      <section className="overflow-hidden rounded-xl border border-amber-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center gap-2 border-b border-amber-100 bg-amber-50/70 p-5">
          <Clock3 className="text-amber-600" size={20}/>
          <h2 className="text-lg font-semibold text-slate-900">Pending join requests</h2>
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">{pendingUsers.length} pending</span>
          <span className="ml-auto text-xs text-slate-500">Select multiple requests to review together.</span>
        </div>
        {loading ? <p className="p-5 text-sm text-slate-500">Loading requests...</p> : pendingUsers.length === 0 ? (
          <div className="p-6 text-center">
            <CheckCircle2 className="mx-auto mb-2 text-emerald-500" size={26}/>
            <p className="text-sm font-medium text-slate-700">No pending join requests</p>
            <p className="mt-1 text-xs text-slate-500">New employee requests from your company link will appear here.</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="w-12 px-5 py-3"><input type="checkbox" aria-label="Select all pending requests" checked={allPendingSelected} onChange={toggleAllPending} /></th>
                    <th className="px-5 py-3">Name</th><th className="px-5 py-3">Email</th><th className="px-5 py-3">Requested</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pendingUsers.map((user) => (
                    <tr key={user.id}>
                      <td className="px-5 py-4"><input type="checkbox" aria-label={`Select ${user.name}`} checked={selectedPending.includes(user.id)} onChange={() => togglePending(user.id)} /></td>
                      <td className="px-5 py-4 font-medium text-slate-800">{user.name}</td>
                      <td className="px-5 py-4 text-slate-600">{user.email}</td>
                      <td className="px-5 py-4 text-xs text-slate-500">{new Date(user.createdAt).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 p-4">
              <span className="text-sm text-slate-600">{selectedPending.length} selected</span>
              <label className="flex items-center gap-2 text-sm text-slate-700">Assign role on approval
                <select value={approvalRole} onChange={(event) => setApprovalRole(event.target.value)} className="rounded-lg border border-slate-300 bg-white px-2 py-2">
                  <option value="EMPLOYEE">Employee</option><option value="MANAGER">Manager</option>
                </select>
              </label>
              <div className="ml-auto flex flex-wrap gap-2">
                <button onClick={() => reviewPending("REJECT")} disabled={!selectedPending.length || reviewBusy} className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-40"><XCircle size={16}/> Reject selected</button>
                <button onClick={() => reviewPending("APPROVE")} disabled={!selectedPending.length || reviewBusy} className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"><CheckCircle2 size={16}/>{reviewBusy ? "Processing..." : "Approve selected"}</button>
              </div>
            </div>
          </>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2"><UserPlus className="text-violet-600" size={20}/><h2 className="text-lg font-semibold text-slate-900">Create team account</h2></div>
        <form onSubmit={createUser} className="grid gap-4 md:grid-cols-2">
          <label className="text-sm font-medium text-slate-700">Full name<input required minLength={2} value={form.name} onChange={(e) => setForm({...form,name:e.target.value})} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="Employee name"/></label>
          <label className="text-sm font-medium text-slate-700">Email address<input required type="email" value={form.email} onChange={(e) => setForm({...form,email:e.target.value})} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="name@company.com"/></label>
          <label className="text-sm font-medium text-slate-700">Temporary password<input required type="password" minLength={8} value={form.password} onChange={(e) => setForm({...form,password:e.target.value})} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" placeholder="At least 8 characters"/></label>
          <label className="text-sm font-medium text-slate-700">Assign role<select value={form.role} onChange={(e) => setForm({...form,role:e.target.value})} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2"><option value="EMPLOYEE">Employee</option><option value="MANAGER">Manager</option></select></label>
          <div className="md:col-span-2"><button disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"><UserPlus size={17}/>{saving ? "Creating..." : "Create account"}</button><p className="mt-2 text-xs text-slate-500">Existing Admin accounts remain protected. Accounts created directly by an Admin are active immediately.</p></div>
        </form>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-2 border-b border-slate-100 p-5"><UsersIcon className="text-violet-600" size={20}/><h2 className="text-lg font-semibold text-slate-900">Organization members</h2><span className="ml-auto rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{users.length} users</span></div>
        {loading ? <p className="p-6 text-sm text-slate-500">Loading users...</p> : users.length === 0 ? <p className="p-6 text-sm text-slate-500">No users found.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">User</th><th className="px-5 py-3">Email</th><th className="px-5 py-3">Current role</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Manage role</th></tr></thead><tbody className="divide-y divide-slate-100">{users.map((u) => <tr key={u.id}><td className="px-5 py-4 font-medium text-slate-800">{u.name}</td><td className="px-5 py-4 text-slate-600">{u.email}</td><td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${roleBadge(u.role)}`}>{u.role}</span></td><td className="px-5 py-4 text-xs text-slate-600">{u.status || "ACTIVE"}</td><td className="px-5 py-4">{u.role === "ADMIN" ? <span className="inline-flex items-center gap-1 text-xs text-slate-500"><ShieldCheck size={15}/> Protected Admin</span> : <div className="flex items-center gap-2"><select aria-label={`Role for ${u.name}`} value={roleChanges[u.id] || u.role} onChange={(e) => setRoleChanges({...roleChanges,[u.id]:e.target.value})} className="rounded-md border border-slate-300 bg-white px-2 py-1.5"><option value="EMPLOYEE">Employee</option><option value="MANAGER">Manager</option></select><button disabled={roleChanges[u.id] === u.role} onClick={() => saveRole(u.id)} className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-30">Save</button></div>}</td></tr>)}</tbody></table></div>}
      </section>
    </div>
  );
}
