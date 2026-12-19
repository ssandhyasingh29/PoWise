import api from "./api";

export const getProcurementReport = async (filters = {}) => {
  const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value && value !== "ALL"));
  const response = await api.get("/reports/procurement", { params });
  return response.data;
};
