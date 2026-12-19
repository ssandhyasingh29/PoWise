import api from "./api";


export const createGRN = async (grnData) => {
    const response = await api.post("/grns", grnData);
    return response.data;
};


export const getGRNs = async () => {
    const response = await api.get("/grns");
    return response.data;
};


export const getGRNById = async (id) => {
    const response = await api.get(`/grns/${id}`);
    return response.data;
};