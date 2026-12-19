import api from "./api";

// Run reconciliation for a specific invoice
export const runReconciliation = async (invoiceId) => {
  const response = await api.post(
    `/reconciliations/${invoiceId}/run`
  );

  return response.data;
};