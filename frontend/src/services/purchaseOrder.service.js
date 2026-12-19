import api from "./api";


export const createPurchaseOrder = async (purchaseOrderData) => {
  const response = await api.post("/purchase-orders", purchaseOrderData);
  return response.data;
};


export const getPurchaseOrders = async () => {
  const response = await api.get("/purchase-orders");
  return response.data;
};


export const getPurchaseOrderById = async (id) => {
  const response = await api.get(`/purchase-orders/${id}`);
  return response.data;
};


export const updatePurchaseOrder = async (id, purchaseOrderData) => {
  const response = await api.put(
    `/purchase-orders/${id}`,
    purchaseOrderData
  );
  return response.data;
};


export const deletePurchaseOrder = async (id) => {
  const response = await api.delete(`/purchase-orders/${id}`);
  return response.data;
};