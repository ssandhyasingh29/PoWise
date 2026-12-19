import api from "./api";

export const generateDiscrepancyExplanation = async (invoiceId) => {
  const response = await api.post(`/reconciliations/${invoiceId}/explain`);
  return response.data;
};

export const getDiscrepancyExplanation = async (invoiceId) => {
  const response = await api.get(`/reconciliations/${invoiceId}/explanation`);
  return response.data;
};
