import { useEffect, useState } from "react";
import {
  Users,
  Plus,
  Search,
  Building2,
  Mail,
  Hash,
  Pencil,
  Trash2,
  X,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";

import {
  getSuppliers,
  createSupplier,
  updateSupplier,
  deleteSupplier,
} from "../../services/supplier.service";

import "./Suppliers.css";

const emptyForm = {
  name: "",
  email: "",
  taxId: "",
};

function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);

  const [formData, setFormData] = useState(emptyForm);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Fetch suppliers from PostgreSQL through backend API
  const fetchSuppliers = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getSuppliers();
      setSuppliers(data.suppliers || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load suppliers. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSuppliers();
  }, []);

  // Open modal for adding supplier
  const openAddModal = () => {
    setEditingSupplier(null);
    setFormData(emptyForm);
    setError("");
    setModalOpen(true);
  };

  // Open modal for editing supplier
  const openEditModal = (supplier) => {
    setEditingSupplier(supplier);

    setFormData({
      name: supplier.name || "",
      email: supplier.email || "",
      taxId: supplier.taxId || "",
    });

    setError("");
    setModalOpen(true);
  };

  // Close modal
  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditingSupplier(null);
    setFormData(emptyForm);
    setError("");
  };

  // Handle form input
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setError("");
  };

  // Create or update supplier
  const handleSubmit = async (e) => {
    e.preventDefault();

    const name = formData.name.trim();
    const email = formData.email.trim();
    const taxId = formData.taxId.trim();

    if (name.length < 2) {
      setError("Supplier name must contain at least 2 characters.");
      return;
    }

    if (
      email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      setError("Please enter a valid email address.");
      return;
    }

    const supplierData = {
      name,
      ...(email && { email }),
      ...(taxId && { taxId }),
    };

    try {
      setSaving(true);
      setError("");

      if (editingSupplier) {
        await updateSupplier(editingSupplier.id, supplierData);
        setMessage("Supplier updated successfully.");
      } else {
        await createSupplier(supplierData);
        setMessage("Supplier added successfully.");
      }

      closeModal();
      await fetchSuppliers();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Something went wrong. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete supplier
  const handleDelete = async (supplier) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${supplier.name}?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setMessage("");

      await deleteSupplier(supplier.id);

      setMessage("Supplier deleted successfully.");

      setSuppliers((prev) =>
        prev.filter((item) => item.id !== supplier.id)
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to delete supplier."
      );
    }
  };

  // Search suppliers
  const filteredSuppliers = suppliers.filter((supplier) => {
    const searchValue = search.toLowerCase();

    return (
      supplier.name?.toLowerCase().includes(searchValue) ||
      supplier.email?.toLowerCase().includes(searchValue) ||
      supplier.taxId?.toLowerCase().includes(searchValue)
    );
  });

  return (
    <div className="suppliers-page">

      {/* Page Heading */}
      <div className="suppliers-heading">
        <div>
          <span className="suppliers-eyebrow">PROCUREMENT MANAGEMENT</span>

          <h1>Suppliers</h1>

          <p>
            Manage your supplier information and business relationships.
          </p>
        </div>

        <button
          className="add-supplier-button"
          onClick={openAddModal}
        >
          <Plus size={19} />
          Add Supplier
        </button>
      </div>

      {/* Notifications */}
      {message && (
        <div className="supplier-message">
          <span>{message}</span>
          <button onClick={() => setMessage("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {error && !modalOpen && (
        <div className="supplier-error">
          <span>{error}</span>
          <button onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="supplier-summary">

        <div className="supplier-summary-card">
          <div className="summary-icon purple">
            <Users size={22} />
          </div>

          <div>
            <p>Total Suppliers</p>
            <h2>{suppliers.length}</h2>
          </div>
        </div>

        <div className="supplier-summary-card">
          <div className="summary-icon blue">
            <Building2 size={22} />
          </div>

          <div>
            <p>Registered Suppliers</p>
            <h2>{suppliers.length}</h2>
          </div>
        </div>

        <div className="supplier-summary-card">
          <div className="summary-icon green">
            <Mail size={22} />
          </div>

          <div>
            <p>Suppliers With Email</p>
            <h2>
              {suppliers.filter((supplier) => supplier.email).length}
            </h2>
          </div>
        </div>

      </div>

      {/* Supplier Table Card */}
      <div className="supplier-table-card">

        <div className="supplier-table-header">
          <div>
            <h2>All Suppliers</h2>
            <p>
              View and manage your registered suppliers.
            </p>
          </div>

          <button
            className="refresh-button"
            onClick={fetchSuppliers}
            disabled={loading}
            title="Refresh suppliers"
          >
            <RefreshCw size={17} />
          </button>
        </div>

        {/* Search */}
        <div className="supplier-search-wrapper">
          <Search size={19} />

          <input
            type="text"
            placeholder="Search by supplier name, email or tax ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Table */}
        <div className="supplier-table-container">

          <table className="supplier-table">

            <thead>
              <tr>
                <th>SUPPLIER</th>
                <th>EMAIL ADDRESS</th>
                <th>TAX ID</th>
                <th>DATE ADDED</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan="5" className="supplier-state">
                    <LoaderCircle className="loading-icon" size={25} />
                    <span>Loading suppliers...</span>
                  </td>
                </tr>
              ) : filteredSuppliers.length === 0 ? (
                <tr>
                  <td colSpan="5" className="supplier-state">
                    <Users size={32} />
                    <strong>
                      {search
                        ? "No matching suppliers found"
                        : "No suppliers added yet"}
                    </strong>
                    <span>
                      {search
                        ? "Try searching with a different keyword."
                        : "Click Add Supplier to register your first supplier."}
                    </span>
                  </td>
                </tr>
              ) : (
                filteredSuppliers.map((supplier) => (
                  <tr key={supplier.id}>

                    <td>
                      <div className="supplier-name-cell">
                        <div className="supplier-avatar">
                          {supplier.name?.charAt(0).toUpperCase()}
                        </div>

                        <div>
                          <strong>{supplier.name}</strong>
                          <span>Supplier</span>
                        </div>
                      </div>
                    </td>

                    <td>
                      {supplier.email || (
                        <span className="not-available">Not provided</span>
                      )}
                    </td>

                    <td>
                      {supplier.taxId || (
                        <span className="not-available">Not provided</span>
                      )}
                    </td>

                    <td>
                      {supplier.createdAt
                        ? new Date(supplier.createdAt).toLocaleDateString()
                        : "—"}
                    </td>

                    <td>
                      <div className="supplier-actions">

                        <button
                          className="edit-action"
                          title="Edit supplier"
                          onClick={() => openEditModal(supplier)}
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          className="delete-action"
                          title="Delete supplier"
                          onClick={() => handleDelete(supplier)}
                        >
                          <Trash2 size={17} />
                        </button>

                      </div>
                    </td>

                  </tr>
                ))
              )}

            </tbody>

          </table>

        </div>

        <div className="supplier-table-footer">
          Showing {filteredSuppliers.length} of {suppliers.length} suppliers
        </div>

      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="supplier-modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >

          <div className="supplier-modal">

            <div className="supplier-modal-header">
              <div>
                <h2>
                  {editingSupplier ? "Edit Supplier" : "Add New Supplier"}
                </h2>

                <p>
                  {editingSupplier
                    ? "Update your supplier information."
                    : "Enter the details to register a new supplier."}
                </p>
              </div>

              <button
                className="modal-close-button"
                onClick={closeModal}
                disabled={saving}
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>

              <div className="supplier-form-field">
                <label>Supplier Name *</label>

                <div className="supplier-input-wrapper">
                  <Building2 size={18} />

                  <input
                    type="text"
                    name="name"
                    placeholder="Enter supplier name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    minLength={2}
                  />
                </div>
              </div>

              <div className="supplier-form-field">
                <label>Email Address</label>

                <div className="supplier-input-wrapper">
                  <Mail size={18} />

                  <input
                    type="email"
                    name="email"
                    placeholder="supplier@company.com"
                    value={formData.email}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="supplier-form-field">
                <label>Tax ID / GST Number</label>

                <div className="supplier-input-wrapper">
                  <Hash size={18} />

                  <input
                    type="text"
                    name="taxId"
                    placeholder="Enter tax identification number"
                    value={formData.taxId}
                    onChange={handleChange}
                  />
                </div>
              </div>

              {error && (
                <div className="supplier-error modal-error">
                  {error}
                </div>
              )}

              <div className="supplier-modal-actions">

                <button
                  type="button"
                  className="cancel-button"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="save-supplier-button"
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <LoaderCircle size={17} className="loading-icon" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Plus size={18} />
                      {editingSupplier ? "Save Changes" : "Add Supplier"}
                    </>
                  )}
                </button>

              </div>

            </form>

          </div>

        </div>
      )}

    </div>
  );
}

export default Suppliers;