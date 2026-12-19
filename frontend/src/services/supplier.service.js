import api from "./api";

// Fetch all suppliers
export const getSuppliers = async () => {
  const response = await api.get("/suppliers");
  return response.data;
};

// Fetch one supplier
export const getSupplier = async (id) => {
  const response = await api.get(`/suppliers/${id}`);
  return response.data;
};

// Create a supplier
export const createSupplier = async (supplierData) => {
  const response = await api.post("/suppliers", supplierData);
  return response.data;
};

// Update a supplier
export const updateSupplier = async (id, supplierData) => {
  const response = await api.put(`/suppliers/${id}`, supplierData);
  return response.data;
};

// Delete a supplier
export const deleteSupplier = async (id) => {
  const response = await api.delete(`/suppliers/${id}`);
  return response.data;
};