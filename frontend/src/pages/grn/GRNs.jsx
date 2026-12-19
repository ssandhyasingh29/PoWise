import { useEffect, useState, useRef } from "react";
import { useSearchParams } from "react-router-dom";
  import {Plus,
  Search,
  PackageCheck,
  Eye,
  X,
  LoaderCircle,
  ClipboardList,
} from "lucide-react";

import { getGRNs, createGRN } from "../../services/grn.service";
import { getPurchaseOrders } from "../../services/purchaseOrder.service";

import "./GRNs.css";

function GRNs() {
  const [searchParams] = useSearchParams();
  const openedGRNFromUrl = useRef("");
  const [grns, setGrns] = useState([]);
  const [purchaseOrders, setPurchaseOrders] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [selectedGRN, setSelectedGRN] = useState(null);

  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [formData, setFormData] = useState({
    grnNumber: "",
    purchaseOrderId: "",
    items: [],
  });

  // FETCH GRNs AND PURCHASE ORDERS
  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      const [grnResponse, poResponse] = await Promise.all([
        getGRNs(),
        getPurchaseOrders(),
      ]);

      setGrns(grnResponse.grns || []);
      setPurchaseOrders(poResponse.purchaseOrders || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load GRNs."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);
  // Open GRN directly from global search
useEffect(() => {
    const grnId = searchParams.get("open");

    if (
        !grnId ||
        loading ||
        openedGRNFromUrl.current === grnId
    ) {
        return;
    }

    const grn = grns.find(
        (item) => item.id === grnId
    );

    if (grn) {
        openedGRNFromUrl.current = grnId;
        setSelectedGRN(grn);
    }
}, [searchParams, grns, loading]);

  // HANDLE PURCHASE ORDER SELECTION
  const handlePurchaseOrderChange = (purchaseOrderId) => {
    const selectedPO = purchaseOrders.find(
        (po) => po.id === purchaseOrderId
    );

    setFormData((prev) => ({
        ...prev,
        purchaseOrderId,
        items: selectedPO
            ? selectedPO.items.map((item) => ({
                purchaseOrderItemId: item.id,
                description: item.description,
                receivedQuantity: "",
            }))
            : [],
    }));
};

  // HANDLE RECEIVED QUANTITY
  const handleQuantityChange = (index, value) => {
    setFormData((prev) => ({
      ...prev,
      items: prev.items.map((item, i) =>
        i === index
          ? { ...item, receivedQuantity: value }
          : item
      ),
    }));
  };

  // RESET FORM
  const resetForm = () => {
    setFormData({
      grnNumber: "",
      purchaseOrderId: "",
      items: [],
    });

    setError("");
    setSuccess("");
  };

  // CREATE GRN
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    const items = formData.items.map((item) => ({
    purchaseOrderItemId: item.purchaseOrderItemId,
    description: item.description,
    receivedQuantity: Number(item.receivedQuantity),
}));

    if (
      !formData.grnNumber.trim() ||
      !formData.purchaseOrderId ||
      items.length === 0
    ) {
      setError("Please fill in all required fields.");
      return;
    }

    if (
      items.some(
        (item) =>
          !Number.isFinite(item.receivedQuantity) ||
          item.receivedQuantity <= 0
      )
    ) {
      setError("Please enter a valid received quantity for every item.");
      return;
    }

    try {
      setSaving(true);

      await createGRN({
        grnNumber: formData.grnNumber.trim(),
        purchaseOrderId: formData.purchaseOrderId,
        items,
      });

      setSuccess("Goods Receipt Note created successfully!");

      resetForm();
      setShowModal(false);

      await fetchData();
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to create GRN."
      );
    } finally {
      setSaving(false);
    }
  };

  // SEARCH GRNs
  const filteredGRNs = grns.filter((grn) => {
    const query = search.toLowerCase();

    return (
      grn.grnNumber?.toLowerCase().includes(query) ||
      grn.purchaseOrder?.poNumber?.toLowerCase().includes(query) ||
      grn.purchaseOrder?.supplier?.name?.toLowerCase().includes(query)
    );
  });

  return (
    <div className="grn-page">

      {/* HEADER */}
      <div className="grn-header">
        <div>
          <h1>Goods Receipt Notes</h1>
          <p>Track and manage goods received from suppliers.</p>
        </div>

        <button
          className="grn-create-btn"
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
        >
          <Plus size={18} />
          Create GRN
        </button>
      </div>

      {/* SUCCESS MESSAGE */}
      {success && (
        <div className="grn-success-message">
          {success}
        </div>
      )}

      {/* SUMMARY */}
      <div className="grn-summary-card">
        <div className="grn-summary-icon">
          <PackageCheck size={24} />
        </div>

        <div>
          <p>Total Goods Receipts</p>
          <h2>{grns.length}</h2>
        </div>
      </div>

      {/* SEARCH */}
      <div className="grn-search-box">
        <Search size={18} />

        <input
          type="text"
          placeholder="Search by GRN number, PO number or supplier..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* ERROR */}
      {error && !showModal && (
        <div className="grn-error-message">
          {error}
        </div>
      )}

      {/* GRN TABLE */}
      <div className="grn-table-container">
        <div className="grn-table-heading">
          <h2>All Goods Receipt Notes</h2>
          <span>{filteredGRNs.length} records</span>
        </div>

        {loading ? (
          <div className="grn-loading">
            <LoaderCircle className="spin" size={28} />
            <p>Loading goods receipts...</p>
          </div>
        ) : filteredGRNs.length === 0 ? (
          <div className="grn-empty-state">
            <ClipboardList size={42} />

            <h3>No Goods Receipt Notes Found</h3>

            <p>
              Create your first GRN to start tracking received goods.
            </p>
          </div>
        ) : (
          <div className="grn-table-scroll">
            <table className="grn-table">
              <thead>
                <tr>
                  <th>GRN Number</th>
                  <th>Purchase Order</th>
                  <th>Supplier</th>
                  <th>Items</th>
                  <th>Received Date</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredGRNs.map((grn) => (
                  <tr key={grn.id}>
                    <td className="grn-number">
                      {grn.grnNumber}
                    </td>

                    <td>
                      {grn.purchaseOrder?.poNumber || "—"}
                    </td>

                    <td>
                      {grn.purchaseOrder?.supplier?.name || "—"}
                    </td>

                    <td>{grn.items?.length || 0}</td>

                    <td>
                      {new Date(grn.receivedAt).toLocaleDateString()}
                    </td>

                    <td>
                      <button
                        className="grn-view-btn"
                        onClick={() => setSelectedGRN(grn)}
                        title="View GRN"
                      >
                        <Eye size={17} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CREATE GRN MODAL */}
      {showModal && (
        <div className="grn-modal-overlay">
          <div className="grn-modal">

            <div className="grn-modal-header">
              <div>
                <h2>Create Goods Receipt Note</h2>
                <p>Record the items received from your supplier.</p>
              </div>

              <button
                onClick={() => {
                  setShowModal(false);
                  resetForm();
                }}
                className="grn-close-btn"
              >
                <X size={21} />
              </button>
            </div>

            {error && (
              <div className="grn-error-message">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="grn-form-group">
                <label>GRN Number *</label>

                <input
                  type="text"
                  placeholder="e.g. GRN-001"
                  value={formData.grnNumber}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      grnNumber: e.target.value,
                    })
                  }
                  required
                />
              </div>

              <div className="grn-form-group">
                <label>Select Purchase Order *</label>

                <select
                  value={formData.purchaseOrderId}
                  onChange={(e) =>
                    handlePurchaseOrderChange(e.target.value)
                  }
                  required
                >
                  <option value="">Choose a purchase order</option>

                  {purchaseOrders.map((po) => (
                    <option key={po.id} value={po.id}>
                      {po.poNumber} - {po.supplier?.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* ITEMS */}
              {formData.items.length > 0 && (
                <div className="grn-items-section">
                  <h3>Received Items</h3>

                  <p>
                    Enter the quantity actually received for each item.
                  </p>

                  {formData.items.map((item, index) => (
                    <div
                      className="grn-item-row"
                      key={index}
                    >
                      <div>
                        <label>{item.description}</label>
                      </div>

                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        placeholder="Received quantity"
                        value={item.receivedQuantity}
                        onChange={(e) =>
                          handleQuantityChange(index, e.target.value)
                        }
                        required
                      />
                    </div>
                  ))}
                </div>
              )}

              <div className="grn-modal-actions">
                <button
                  type="button"
                  className="grn-cancel-btn"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="grn-submit-btn"
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <LoaderCircle className="spin" size={17} />
                      Creating...
                    </>
                  ) : (
                    "Create GRN"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW GRN MODAL */}
      {selectedGRN && (
        <div className="grn-modal-overlay">
          <div className="grn-modal">

            <div className="grn-modal-header">
              <div>
                <h2>{selectedGRN.grnNumber}</h2>
                <p>Goods Receipt Note details</p>
              </div>

              <button
                onClick={() => setSelectedGRN(null)}
                className="grn-close-btn"
              >
                <X size={21} />
              </button>
            </div>

            <div className="grn-detail-info">
              <p>
                <strong>Purchase Order:</strong>{" "}
                {selectedGRN.purchaseOrder?.poNumber || "—"}
              </p>

              <p>
                <strong>Supplier:</strong>{" "}
                {selectedGRN.purchaseOrder?.supplier?.name || "—"}
              </p>

              <p>
                <strong>Received Date:</strong>{" "}
                {new Date(selectedGRN.receivedAt).toLocaleDateString()}
              </p>
            </div>

            <h3 className="grn-detail-items-heading">
              Received Items
            </h3>

            <div className="grn-detail-items">
              {selectedGRN.items?.map((item) => (
                <div key={item.id} className="grn-detail-item">
                  <span>{item.description}</span>
                  <strong>{item.receivedQuantity.toString()}</strong>
                </div>
              ))}
            </div>

            <div className="grn-modal-actions">
              <button
                className="grn-submit-btn"
                onClick={() => setSelectedGRN(null)}
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

export default GRNs;