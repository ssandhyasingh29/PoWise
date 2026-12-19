import { useEffect, useMemo, useState, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import {
    Plus,
    Search,
    FileText,
    Package,
    X,
    Trash2,
    Eye,
    Pencil,
    LoaderCircle,
    ShoppingCart,
} from "lucide-react";

import {
    createPurchaseOrder,
    getPurchaseOrders,
    updatePurchaseOrder,
    deletePurchaseOrder,
} from "../../services/purchaseOrder.service";

import { getSuppliers } from "../../services/supplier.service";

import "./PurchaseOrders.css";

const createEmptyItem = () => ({
    description: "",
    quantity: "",
    unitPrice: "",
    taxRate: 18,
});

const PurchaseOrders = () => {
    const [searchParams] = useSearchParams();
    const openedOrderFromUrl = useRef("");
    const [purchaseOrders, setPurchaseOrders] = useState([]);
    const [suppliers, setSuppliers] = useState([]);

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [deletingId, setDeletingId] = useState(null);

    const [error, setError] = useState("");
    const [search, setSearch] = useState("");

    const [showModal, setShowModal] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [editingOrder, setEditingOrder] = useState(null);

    const [formData, setFormData] = useState({
        poNumber: "",
        supplierId: "",
        items: [createEmptyItem()],
    });

    // FETCH PURCHASE ORDERS AND SUPPLIERS
    const fetchData = async () => {
        try {
            setLoading(true);
            setError("");

            const [poData, supplierData] = await Promise.all([
                getPurchaseOrders(),
                getSuppliers(),
            ]);

            setPurchaseOrders(poData.purchaseOrders || []);
            setSuppliers(supplierData.suppliers || []);

        } catch (err) {
            console.error("Purchase order fetch error:", err);

            setError(
                err.response?.data?.message ||
                "Unable to load purchase orders. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);
    // Open purchase order directly from global search
useEffect(() => {
    const orderId = searchParams.get("open");

    if (
        !orderId ||
        loading ||
        openedOrderFromUrl.current === orderId
    ) {
        return;
    }

    const order = purchaseOrders.find(
        (item) => item.id === orderId
    );

    if (order) {
        openedOrderFromUrl.current = orderId;
        setSelectedOrder(order);
    }
}, [searchParams, purchaseOrders, loading]);

    // FORM INPUT HANDLING
    const handleInputChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleItemChange = (index, field, value) => {
        setFormData((prev) => ({
            ...prev,
            items: prev.items.map((item, i) =>
                i === index
                    ? {
                        ...item,
                        [field]: value,
                    }
                    : item
            ),
        }));
    };

    // ADD ITEM ROW
    const addItem = () => {
        setFormData((prev) => ({
            ...prev,
            items: [...prev.items, createEmptyItem()],
        }));
    };

    // REMOVE ITEM ROW
    const removeItem = (index) => {
        setFormData((prev) => ({
            ...prev,
            items: prev.items.filter((_, i) => i !== index),
        }));
    };

    // CALCULATE TOTALS
    const totals = useMemo(() => {
        const subtotal = formData.items.reduce(
            (sum, item) =>
                sum + Number(item.quantity || 0) * Number(item.unitPrice || 0),
            0
        );

        const tax = formData.items.reduce(
            (sum, item) =>
                sum +
                (Number(item.quantity || 0) *
                    Number(item.unitPrice || 0) *
                    Number(item.taxRate || 0)) / 100,
            0
        );

        return {
            subtotal,
            tax,
            total: subtotal + tax,
        };
    }, [formData.items]);

    // OPEN CREATE MODAL
    const openCreateModal = () => {
        setFormData({
            poNumber: "",
            supplierId: "",
            items: [createEmptyItem()],
        });

        setError("");
        setEditingOrder(null);
        setSelectedOrder(null);
        setShowModal(true);
    };

    // OPEN EDIT MODAL
    const openEditModal = (order) => {
        setFormData({
            poNumber: order.poNumber,
            supplierId: order.supplierId,
            items: order.items.map((item) => ({
                description: item.description,
                quantity: String(item.quantity),
                unitPrice: String(item.unitPrice),
                taxRate: Number(item.taxRate),
            })),
        });

        setError("");
        setSelectedOrder(null);
        setEditingOrder(order);
        setShowModal(true);
    };

    // CLOSE FORM MODAL
    const closeModal = () => {
        setShowModal(false);
        setEditingOrder(null);
        setError("");
    };

    // CREATE OR UPDATE PURCHASE ORDER
    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!formData.poNumber.trim()) {
            setError("Please enter a PO number.");
            return;
        }

        if (!formData.supplierId) {
            setError("Please select a supplier.");
            return;
        }

        const invalidItem = formData.items.some(
            (item) =>
                !item.description.trim() ||
                item.quantity === "" ||
                !Number.isFinite(Number(item.quantity)) ||
                Number(item.quantity) <= 0 ||
                item.unitPrice === "" ||
                !Number.isFinite(Number(item.unitPrice)) ||
                Number(item.unitPrice) < 0 ||
                !Number.isFinite(Number(item.taxRate)) ||
                Number(item.taxRate) < 0 ||
                Number(item.taxRate) > 100
        );

        if (invalidItem) {
            setError("Please enter valid details for every item.");
            return;
        }

        try {
            setSubmitting(true);

            const payload = {
                poNumber: formData.poNumber.trim(),
                supplierId: formData.supplierId,
                items: formData.items.map((item) => ({
                    description: item.description.trim(),
                    quantity: Number(item.quantity),
                    unitPrice: Number(item.unitPrice),
                    taxRate: Number(item.taxRate),
                })),
            };

            if (editingOrder) {
                await updatePurchaseOrder(editingOrder.id, payload);
            } else {
                await createPurchaseOrder(payload);
            }

            closeModal();
            await fetchData();

        } catch (err) {
            console.error("Purchase order save error:", err);

            setError(
                err.response?.data?.message ||
                `Failed to ${editingOrder ? "update" : "create"} purchase order.`
            );
        } finally {
            setSubmitting(false);
        }
    };

    // DELETE PURCHASE ORDER
    const handleDeleteOrder = async (order) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete purchase order ${order.poNumber}?`
        );

        if (!confirmed) return;

        try {
            setDeletingId(order.id);
            setError("");

            await deletePurchaseOrder(order.id);

            if (selectedOrder?.id === order.id) {
                setSelectedOrder(null);
            }

            await fetchData();

        } catch (err) {
            console.error("Purchase order deletion error:", err);

            window.alert(
                err.response?.data?.message ||
                "Unable to delete purchase order. It may be linked to a GRN or invoice."
            );
        } finally {
            setDeletingId(null);
        }
    };

    // SEARCH
    const filteredOrders = purchaseOrders.filter((order) => {
        const searchText = search.toLowerCase();

        return (
            order.poNumber?.toLowerCase().includes(searchText) ||
            order.supplier?.name?.toLowerCase().includes(searchText)
        );
    });

    // FORMAT CURRENCY
    const formatCurrency = (amount) =>
        new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2,
        }).format(amount || 0);

    // CALCULATE ORDER TOTAL
    const calculateOrderTotal = (items = []) => {
        return items.reduce((total, item) => {
            const subtotal =
                Number(item.quantity) * Number(item.unitPrice);

            const tax =
                (subtotal * Number(item.taxRate)) / 100;

            return total + subtotal + tax;
        }, 0);
    };

    // VIEW ORDER DETAILS
    const openOrderDetails = (order) => {
        setSelectedOrder(order);
    };

    const totalValue = purchaseOrders.reduce(
        (sum, order) => sum + calculateOrderTotal(order.items),
        0
    );

    return (
        <div className="po-page">

            {/* PAGE HEADER */}
            <div className="po-page-header">
                <div>
                    <span className="po-eyebrow">
                        PROCUREMENT / PURCHASE ORDERS
                    </span>

                    <h1>Purchase Orders</h1>

                    <p>
                        Create and manage orders placed with your suppliers.
                    </p>
                </div>

                <button
                    className="po-primary-button"
                    onClick={openCreateModal}
                    disabled={suppliers.length === 0}
                >
                    <Plus size={18} />
                    Create Purchase Order
                </button>
            </div>

            {/* SUMMARY CARDS */}
            <div className="po-summary-grid">

                <div className="po-summary-card">
                    <div className="po-summary-icon purple">
                        <FileText size={21} />
                    </div>

                    <div>
                        <span>Total Purchase Orders</span>
                        <h2>{purchaseOrders.length}</h2>
                    </div>
                </div>

                <div className="po-summary-card">
                    <div className="po-summary-icon green">
                        <Package size={21} />
                    </div>

                    <div>
                        <span>Registered Suppliers</span>
                        <h2>{suppliers.length}</h2>
                    </div>
                </div>

                <div className="po-summary-card">
                    <div className="po-summary-icon orange">
                        <ShoppingCart size={21} />
                    </div>

                    <div>
                        <span>Total Order Value</span>
                        <h2>{formatCurrency(totalValue)}</h2>
                    </div>
                </div>

            </div>

            {/* TABLE CARD */}
            <div className="po-table-card">

                <div className="po-table-header">
                    <div>
                        <h2>All Purchase Orders</h2>
                        <p>View and manage your procurement orders.</p>
                    </div>

                    <div className="po-search-box">
                        <Search size={17} />

                        <input
                            type="text"
                            placeholder="Search PO or supplier..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                </div>

                {loading ? (
                    <div className="po-loading">
                        <LoaderCircle className="po-spinner" size={28} />
                        <p>Loading purchase orders...</p>
                    </div>
                ) : error && purchaseOrders.length === 0 ? (
                    <div className="po-empty-state">
                        <p>{error}</p>
                        <button onClick={fetchData}>Try Again</button>
                    </div>
                ) : filteredOrders.length === 0 ? (
                    <div className="po-empty-state">
                        <div className="po-empty-icon">
                            <FileText size={30} />
                        </div>

                        <h3>
                            {search
                                ? "No matching purchase orders"
                                : "No purchase orders yet"}
                        </h3>

                        <p>
                            {search
                                ? "Try searching with another PO number or supplier."
                                : "Create your first purchase order to get started."}
                        </p>

                        {!search && suppliers.length > 0 && (
                            <button
                                className="po-primary-button"
                                onClick={openCreateModal}
                            >
                                <Plus size={17} />
                                Create Purchase Order
                            </button>
                        )}

                        {!search && suppliers.length === 0 && (
                            <p>
                                Add a supplier first before creating a purchase order.
                            </p>
                        )}
                    </div>
                ) : (
                    <div className="po-table-wrapper">
                        <table className="po-table">
                            <thead>
                                <tr>
                                    <th>PO NUMBER</th>
                                    <th>SUPPLIER</th>
                                    <th>ITEMS</th>
                                    <th>ORDER VALUE</th>
                                    <th>CREATED ON</th>
                                    <th>ACTION</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredOrders.map((order) => (
                                    <tr key={order.id}>
                                        <td>
                                            <span className="po-number">
                                                {order.poNumber}
                                            </span>
                                        </td>

                                        <td>
                                            <div className="po-supplier-cell">
                                                <div className="po-supplier-avatar">
                                                    {order.supplier?.name
                                                        ?.charAt(0)
                                                        .toUpperCase()}
                                                </div>

                                                <span>
                                                    {order.supplier?.name || "Unknown"}
                                                </span>
                                            </div>
                                        </td>

                                        <td>
                                            {order.items?.length || 0} items
                                        </td>

                                        <td className="po-amount">
                                            {formatCurrency(
                                                calculateOrderTotal(order.items)
                                            )}
                                        </td>

                                        <td>
                                            {order.createdAt
                                                ? new Date(order.createdAt).toLocaleDateString("en-IN")
                                                : "—"}
                                        </td>

                                        <td>
                                            <div className="po-action-buttons">

                                                <button
                                                    className="po-view-button"
                                                    onClick={() => openOrderDetails(order)}
                                                    aria-label={`View ${order.poNumber}`}
                                                    title="View"
                                                >
                                                    <Eye size={17} />
                                                </button>

                                                <button
                                                    className="po-view-button"
                                                    onClick={() => openEditModal(order)}
                                                    aria-label={`Edit ${order.poNumber}`}
                                                    title="Edit"
                                                >
                                                    <Pencil size={17} />
                                                </button>

                                                <button
                                                    className="po-view-button"
                                                    onClick={() => handleDeleteOrder(order)}
                                                    disabled={deletingId === order.id}
                                                    aria-label={`Delete ${order.poNumber}`}
                                                    title="Delete"
                                                >
                                                    {deletingId === order.id ? (
                                                        <LoaderCircle
                                                            className="po-spinner"
                                                            size={17}
                                                        />
                                                    ) : (
                                                        <Trash2 size={17} />
                                                    )}
                                                </button>

                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

            </div>

            {/* CREATE / EDIT PURCHASE ORDER MODAL */}
            {showModal && (
                <div
                    className="po-modal-overlay"
                    onMouseDown={closeModal}
                >
                    <div
                        className="po-modal"
                        onMouseDown={(e) => e.stopPropagation()}
                    >
                        <div className="po-modal-header">
                            <div>
                                <h2>
                                    {editingOrder
                                        ? "Edit Purchase Order"
                                        : "Create Purchase Order"}
                                </h2>

                                <p>
                                    {editingOrder
                                        ? "Update your purchase order details."
                                        : "Enter the supplier and order details."}
                                </p>
                            </div>

                            <button
                                className="po-close-button"
                                onClick={closeModal}
                                type="button"
                            >
                                <X size={21} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit}>

                            <div className="po-form-section">
                                <h3>Basic Information</h3>

                                <div className="po-form-grid">

                                    <div className="po-form-group">
                                        <label>PO Number *</label>

                                        <input
                                            type="text"
                                            name="poNumber"
                                            placeholder="e.g. PO-2026-001"
                                            value={formData.poNumber}
                                            onChange={handleInputChange}
                                            required
                                        />
                                    </div>

                                    <div className="po-form-group">
                                        <label>Select Supplier *</label>

                                        <select
                                            name="supplierId"
                                            value={formData.supplierId}
                                            onChange={handleInputChange}
                                            required
                                        >
                                            <option value="">
                                                Choose supplier
                                            </option>

                                            {suppliers.map((supplier) => (
                                                <option
                                                    key={supplier.id}
                                                    value={supplier.id}
                                                >
                                                    {supplier.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                </div>
                            </div>

                            <div className="po-form-section">

                                <div className="po-items-heading">
                                    <h3>Order Items</h3>

                                    <button
                                        type="button"
                                        className="po-add-item-button"
                                        onClick={addItem}
                                    >
                                        <Plus size={15} />
                                        Add Item
                                    </button>
                                </div>

                                {formData.items.map((item, index) => (
                                    <div
                                        className="po-item-card"
                                        key={index}
                                    >
                                        <div className="po-item-top">
                                            <span>Item {index + 1}</span>

                                            {formData.items.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() => removeItem(index)}
                                                    className="po-remove-item"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            )}
                                        </div>

                                        <div className="po-form-group">
                                            <label>Item Description *</label>

                                            <input
                                                type="text"
                                                placeholder="e.g. Wireless Keyboard"
                                                value={item.description}
                                                onChange={(e) =>
                                                    handleItemChange(
                                                        index,
                                                        "description",
                                                        e.target.value
                                                    )
                                                }
                                                required
                                            />
                                        </div>

                                        <div className="po-item-fields">

                                            <div className="po-form-group">
                                                <label>Quantity *</label>

                                                <input
                                                    type="number"
                                                    min="0.01"
                                                    step="any"
                                                    value={item.quantity}
                                                    onChange={(e) =>
                                                        handleItemChange(
                                                            index,
                                                            "quantity",
                                                            e.target.value
                                                        )
                                                    }
                                                    required
                                                />
                                            </div>

                                            <div className="po-form-group">
                                                <label>Unit Price (₹) *</label>

                                                <input
                                                    type="number"
                                                    min="0"
                                                    step="any"
                                                    value={item.unitPrice}
                                                    onChange={(e) =>
                                                        handleItemChange(
                                                            index,
                                                            "unitPrice",
                                                            e.target.value
                                                        )
                                                    }
                                                    required
                                                />
                                            </div>

                                            <div className="po-form-group">
                                                <label>Tax (%) *</label>

                                                <input
                                                    type="number"
                                                    min="0"
                                                    max="100"
                                                    step="any"
                                                    value={item.taxRate}
                                                    onChange={(e) =>
                                                        handleItemChange(
                                                            index,
                                                            "taxRate",
                                                            e.target.value
                                                        )
                                                    }
                                                    required
                                                />
                                            </div>

                                        </div>
                                    </div>
                                ))}

                            </div>

                            {/* TOTAL CALCULATION */}
                            <div className="po-calculation-box">

                                <div>
                                    <span>Subtotal</span>
                                    <strong>
                                        {formatCurrency(totals.subtotal)}
                                    </strong>
                                </div>

                                <div>
                                    <span>Total Tax</span>
                                    <strong>
                                        {formatCurrency(totals.tax)}
                                    </strong>
                                </div>

                                <div className="po-grand-total">
                                    <span>Grand Total</span>
                                    <strong>
                                        {formatCurrency(totals.total)}
                                    </strong>
                                </div>

                            </div>

                            {error && (
                                <div className="po-form-error">
                                    {error}
                                </div>
                            )}

                            <div className="po-modal-actions">

                                <button
                                    type="button"
                                    className="po-cancel-button"
                                    onClick={closeModal}
                                    disabled={submitting}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="po-primary-button"
                                    disabled={submitting}
                                >
                                    {submitting ? (
                                        <>
                                            <LoaderCircle
                                                className="po-spinner"
                                                size={17}
                                            />
                                            Saving...
                                        </>
                                    ) : (
                                        <>
                                            {editingOrder ? (
                                                <Pencil size={17} />
                                            ) : (
                                                <Plus size={17} />
                                            )}

                                            {editingOrder
                                                ? "Update Purchase Order"
                                                : "Save Purchase Order"}
                                        </>
                                    )}
                                </button>

                            </div>

                        </form>
                    </div>
                </div>
            )}

            {/* PURCHASE ORDER DETAILS MODAL */}
            {selectedOrder && (
                <div
                    className="po-modal-overlay"
                    onMouseDown={() => setSelectedOrder(null)}
                >
                    <div
                        className="po-modal po-details-modal"
                        onMouseDown={(e) => e.stopPropagation()}
                    >
                        <div className="po-modal-header">
                            <div>
                                <h2>{selectedOrder.poNumber}</h2>
                                <p>Purchase order details</p>
                            </div>

                            <button
                                className="po-close-button"
                                onClick={() => setSelectedOrder(null)}
                            >
                                <X size={21} />
                            </button>
                        </div>

                        <div className="po-detail-info">
                            <span>Supplier</span>
                            <strong>
                                {selectedOrder.supplier?.name}
                            </strong>
                        </div>

                        <div className="po-detail-info">
                            <span>Created On</span>
                            <strong>
                                {selectedOrder.createdAt
                                    ? new Date(selectedOrder.createdAt).toLocaleDateString("en-IN")
                                    : "—"}
                            </strong>
                        </div>

                        <h3 className="po-detail-items-title">
                            Order Items
                        </h3>

                        {selectedOrder.items?.map((item) => (
                            <div
                                className="po-detail-item"
                                key={item.id}
                            >
                                <div>
                                    <strong>{item.description}</strong>

                                    <span>
                                        {item.quantity} × {formatCurrency(item.unitPrice)}
                                        {" "}({item.taxRate}% tax)
                                    </span>
                                </div>

                                <strong>
                                    {formatCurrency(
                                        Number(item.quantity) *
                                        Number(item.unitPrice) *
                                        (1 + Number(item.taxRate) / 100)
                                    )}
                                </strong>
                            </div>
                        ))}

                        <div className="po-detail-total">
                            <span>Total Order Value</span>

                            <strong>
                                {formatCurrency(
                                    calculateOrderTotal(selectedOrder.items)
                                )}
                            </strong>
                        </div>

                        {/* EDIT AND DELETE ACTIONS */}
                        <div className="po-modal-actions">

                            <button
                                className="po-cancel-button"
                                onClick={() => setSelectedOrder(null)}
                            >
                                Close
                            </button>

                            <button
                                className="po-primary-button"
                                onClick={() => openEditModal(selectedOrder)}
                            >
                                <Pencil size={17} />
                                Edit
                            </button>

                            <button
                                className="po-cancel-button"
                                onClick={() => handleDeleteOrder(selectedOrder)}
                                disabled={deletingId === selectedOrder.id}
                            >
                                <Trash2 size={17} />
                                Delete
                            </button>

                        </div>

                    </div>
                </div>
            )}

        </div>
    );
};

export default PurchaseOrders;