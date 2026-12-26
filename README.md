PoWise

AI-Powered Purchase Order and Invoice Reconciliation System

PoWise is an AI-powered procurement and invoice reconciliation platform designed to simplify the process of verifying supplier invoices against Purchase Orders (POs) and Goods Received Notes (GRNs).

The system combines AI-powered document extraction, automated three-way reconciliation, discrepancy detection, and human approval workflows to make invoice verification more efficient, transparent, and reliable.

Live Application: https://athletic-possibility-production-ab3c42e7.up.railway.app

GitHub Repository: https://github.com/ssandhyasingh29/PoWise

⸻

1. The Problem

Organizations regularly process supplier invoices and compare them against purchase orders and received goods.

Performing these checks manually can be time-consuming and may lead to:

* Incorrect invoice processing.
* Quantity and price mismatches.
* Errors during manual verification.
* Delays in invoice approvals.
* Difficulty tracking discrepancies and approval history.

PoWise aims to address these challenges through an integrated, AI-assisted reconciliation workflow.

2. Project Objective

The objective of PoWise is to build a centralized system that automates invoice data extraction and assists organizations in validating supplier invoices through three-way reconciliation.

Rather than allowing AI to make financial decisions independently, PoWise follows a Human-in-the-Loop approach in which AI identifies and explains discrepancies while authorized users retain control over final approval or rejection.

3. How PoWise Works

The application follows an end-to-end procurement reconciliation workflow:

Organization Management → Supplier Management → Purchase Order Creation → Goods Received Note (GRN) → Supplier Invoice Upload → AI Invoice Extraction → Three-Way Reconciliation → Discrepancy Detection → AI Explanation → Human Review → Final Decision → Dashboard and Reports

Workflow Explanation

1. Organization Management: Organizations can register and manage their own workspace.
2. Supplier Management: Users can maintain supplier information.
3. Purchase Orders: Purchase orders are created with item details, quantities, and prices.
4. Goods Received Notes: Received goods are recorded against purchase orders.
5. Invoice Upload: Supplier invoice PDFs are uploaded to the platform.
6. AI Extraction: Google Gemini extracts relevant invoice information.
7. Three-Way Reconciliation: Extracted invoice details are compared with purchase orders and GRNs.
8. Discrepancy Detection: The system identifies mismatches in relevant invoice and procurement details.
9. AI Explanation: AI generates explanations to help reviewers understand detected discrepancies.
10. Human Review: Authorized Admins and Managers review the reconciliation results.
11. Final Decision: Invoices can be approved or rejected with a recorded reason.
12. Audit and Reporting: Decisions and activities are maintained through audit history, dashboards, and reports.

4. Key Features

AI-Powered Invoice Processing

* PDF invoice upload.
* Automated invoice data extraction using Google Gemini.
* Background invoice processing using BullMQ and Redis.

Three-Way Reconciliation

* Comparison of Purchase Orders, GRNs, and supplier invoices.
* Detection of discrepancies in invoice information.
* AI-generated explanations for identified discrepancies.

Organization and User Management

* Organization-based workspaces.
* Role-Based Access Control (RBAC).
* Admin, Manager, and Employee roles.
* Employee onboarding through organization join links.
* Admin approval for employee access.
* Organization-level data isolation.

Human-in-the-Loop Approval

* Authorized invoice approval and rejection.
* Mandatory review of detected discrepancies.
* Recorded decision reasons.
* Audit history for accountability.

Dashboard and Reporting

* Dynamic dashboard.
* Invoice status tracking.
* Reconciliation overview.
* Reports and analytics.
* Global search.

5. Technology Stack

Layer	Technologies
Frontend	React 19, Vite
Styling	Tailwind CSS
Backend	Node.js, Express.js
Database	PostgreSQL
ORM	Prisma 7
AI Integration	Google Gemini API
Background Jobs	BullMQ
Queue and Caching	Redis
Containerization	Docker, Docker Compose
Deployment	Railway

6. System Architecture

PoWise follows a full-stack architecture consisting of a React frontend, an Express backend, a PostgreSQL database, and an asynchronous invoice-processing system.

Frontend: Handles authentication, organization management, procurement operations, invoice uploads, reconciliation results, and dashboards.

Backend: Provides REST APIs, authentication, authorization, business logic, reconciliation, and approval workflows.

Database: PostgreSQL stores organizational data, suppliers, purchase orders, GRNs, invoices, reconciliation results, users, and audit records.

AI Processing: Google Gemini is used to extract structured information from uploaded supplier invoices and generate explanations for detected discrepancies.

Background Processing: BullMQ and Redis handle asynchronous invoice-processing jobs.

Deployment: Docker supports containerized development, while Railway hosts the deployed application.

7. Human-in-the-Loop Design

One of the important design principles behind PoWise is that AI should assist financial verification rather than independently make the final decision.

The system identifies discrepancies and provides AI-generated explanations. An authorized Admin or Manager reviews the results before approving or rejecting an invoice.

This approach combines automation with human accountability.

8. Running the Project Locally

Prerequisites

Make sure you have the following installed:

* Node.js
* npm
* Docker Desktop
* PostgreSQL (if running the database separately)
* Redis (if running the queue separately)

Clone the Repository

git clone https://github.com/ssandhyasingh29/PoWise.git
cd PoWise

Environment Configuration

Configure the required environment variables for the backend and frontend.

The application requires appropriate configuration for:

* PostgreSQL database connection.
* JWT authentication secret.
* Google Gemini API key.
* Redis connection.
* Frontend API endpoint.

Never commit actual credentials, API keys, or production secrets to GitHub.

Run Using Docker Compose

From the project root directory:

docker compose up --build

Once the services have started, access the application using the configured local frontend and backend ports.

The local development frontend has previously been configured on port 5173, with the backend on port 5001.

Refer to the Docker Compose and environment configuration for the current service settings.

9. Future Enhancements

PoWise has several opportunities for further development:

* Integration with accounting software and ERP platforms.
* Automated payment initiation after invoice approval.
* Bulk invoice processing.
* Email notifications for pending approvals and invoice updates.
* Advanced supplier performance analytics.
* AI confidence scores for extracted invoice fields.
* Improved validation using reviewer feedback.
* Configurable multi-level approval workflows.
* Exportable financial and reconciliation reports.

10. What I Learned

Building PoWise provided practical experience in:

* Full-stack application development.
* REST API design and integration.
* Relational database design.
* Authentication and Role-Based Access Control.
* Multi-tenant application architecture.
* AI API integration.
* Asynchronous background job processing.
* Document processing and data extraction.
* Human-in-the-loop application design.
* Docker-based development and deployment.
* Debugging and deploying a full-stack application.

The project helped me understand how AI can be integrated into practical business workflows while maintaining data security, traceability, and human oversight.

11. Project Status

PoWise has been deployed and its core workflows have been tested, including authentication, organization isolation, invoice processing, three-way reconciliation, discrepancy detection, AI explanations, and human approval.

Further improvements and integrations are planned.

12. Author

Developed as an independent full-stack development project.

GitHub: https://github.com/ssandhyasingh29

⸻

If you find this project interesting, feel free to explore the repository and share your feedback.
