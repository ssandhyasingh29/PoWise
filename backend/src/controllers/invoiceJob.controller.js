import { invoiceQueue } from "../queues/invoice.queue.js";

export const getInvoiceJobStatus = async (req, res) => {

    try {

         const { jobId } = req.params;
         const job = await invoiceQueue.getJob(jobId);

        if (!job) {

            return res.status(404).json({
                success: false,
                message: "Invoice processing job not found"
            });

        }
        if (
            String(job.data.organizationId) !==
            String(req.user.organizationId)
        ) {

            return res.status(403).json({
                success: false,
                message: "You are not authorized to access this job"
            });

        }

        const state = await job.getState();

        const response = {
            success: true,

            jobId: job.id,

            status: state.toUpperCase(),

            progress: job.progress
        };

      if (state === "completed") {

            response.result = job.returnvalue;
         }

       if (state === "failed") {

            response.error = job.failedReason;
         }

        return res.status(200).json(response);

     } catch (error) {
          console.error(
            "Invoice job status error:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve invoice job status"
        });

    }

};