import api from "./api";

export const queueInvoiceExtraction = async (file) => {
    const formData = new FormData();

    formData.append("invoice", file);

    const response = await api.post("/ai/queue-pdf", formData, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });

    return response.data;
};

export const getInvoiceJobStatus = async (jobId) => {
    const response = await api.get(`/ai/jobs/${jobId}`);

    return response.data;
};