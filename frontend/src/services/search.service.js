import api from "./api";

// Search across suppliers, purchase orders, GRNs and invoices
export const searchRecords = async (query) => {
  const response = await api.get("/search", {
    params: { q: query },
  });

  return response.data;
};
