import api from "./api";

// CREATE invoice
export const createInvoice = async (invoiceData) => {
    const response = await api.post("/invoices", invoiceData);
    return response.data;
};

// GET all invoices
export const getInvoices = async () => {
    const response = await api.get("/invoices");
    return response.data;
};

// GET single invoice
export const getInvoiceById = async (id) => {
    const response = await api.get(`/invoices/${id}`);
    return response.data;
};

// UPDATE / REVIEW invoice
export const updateInvoice = async (id, invoiceData) => {
    const response = await api.patch(`/invoices/${id}/review`, invoiceData);
    return response.data;
};

// APPROVE invoice
export const approveInvoice = async (id) => {
    const response = await api.post(`/invoices/${id}/approve`);
    return response.data;
};

// REJECT invoice
export const rejectInvoice = async (id) => {
    const response = await api.post(`/invoices/${id}/reject`);
    return response.data;
};