import api from "./api";

export const submitHumanDecision = async (invoiceId, payload) => {
  const response = await api.post(`/invoices/${invoiceId}/decision`, payload);
  return response.data;
};

export const getHumanDecisionHistory = async (invoiceId) => {
  const response = await api.get(`/invoices/${invoiceId}/decisions`);
  return response.data;
};
