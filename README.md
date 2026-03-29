# 🏥 Jilo Health AI: Clinical & Administrative Data Normalization Engine

> **Hackathon Submission · Problem Statement PS-2**
> Revenue Reconciliation Management (RCM) · Built with **Next.js 16 + Gemini 1.5/2.5 Flash + Supabase**

[![Next.js](https://img.shields.io/badge/Next.js-16.1.6-black?logo=next.js)](https://nextjs.org/)
[![Gemini](https://img.shields.io/badge/Gemini-1.5%20Flash-blue?logo=google)](https://ai.google.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-Persistence-green?logo=supabase)](https://supabase.com/)
[![FHIR](https://img.shields.io/badge/FHIR-R4-orange)](https://hl7.org/fhir/R4/)

---

## 📌 Problem Statement

Revenue Reconciliation Management (RCM) in hospitals is plagued by:

- **Manual Inefficiency:** Clinical diagnoses that don't map to correct billing codes.
- **Revenue Leakage:** Procedures that are documented but never billed.
- **Payer Disconnect:** No intelligent normalization layer between hospital raw data and payer requirements.
- **Siloed Data:** Lab tests performed without corresponding CPT claim codes.

This leads to millions in uncaptured revenue and delayed claim approvals.

---

## 💡 Solution: The 5-Stage Intelligent Insurance Wizard

Jilo Health AI provides an end-to-end normalization pipeline that transforms raw clinical documents into structured, payer-ready FHIR data while guiding users through a professional insurance claim lifecycle:

```mermaid
graph LR
    A[Pre-Auth] --> B[Admission]
    B --> C[Enhancement]
    C --> D[Discharge]
    D --> E[Settlement]
    style A fill:#3b82f6,color:#fff
    style E fill:#10b981,color:#fff
```

1. **Pre-Authorization:** Automated extraction of initial ICD-10/CPT codes from medical history and referral letters.
2. **Admission:** Capturing real-time vital stats (BP, Temp, SpO2) and demographic confirmation.
3. **Enhancement:** Mid-stay clinical documentation updates and lab result normalization.
4. **Discharge:** Final reconciliation of all procedures and conditions into a comprehensive FHIR R4 bundle.
5. **Settlement:** UTR & closure tracking for finalized claims.

---

## ✨ Key Features

| Feature | Description |
|---|---|
| **Intelligent Insurance Wizard** | A professional 5-stage workflow for managing the entire claim lifecycle. |
| **Multimodal AI Extraction** | Gemini 1.5 Flash reads native PDFs and images directly to perform OCR and clinical NLP. |
| **FHIR R4 Normalization** | Transforms extracted data into valid HL7 FHIR resources: Patient, Encounter, Condition, Procedure, Observation, and Claim. |
| **Revenue Reconciliation** | Rule-based engine maps LOINC codes to CPT codes and flags missing revenue opportunities with dollar-value estimates. |
| **Patient CRM (Database)** | Persistent storage via Supabase to track patient journeys across multi-stage workflows. |
| **Automated ICD/CPT/LOINC** | Industry-standard coding for diagnoses, procedures, and lab results. |
| **Nodemailer Integration** | Automated communication layer for sending reports and notifications. |

---

## 🏗️ Architecture

```
src/
├── app/
│   ├── page.js                    # Landing page (hero, pipeline, stakeholders)
│   ├── layout.js                  # Root layout + top navigation bar
│   ├── globals.css                # Design system (glassmorphism, Tailwind 4)
│   ├── dashboard/                 # 5-Stage Insurance Wizard main interface
│   ├── database/                  # Patient CRM & records view
│   └── api/
│       ├── ingest/                # Gemini-powered AI extraction pipeline
│       └── mail/                  # Nodemailer communication service
├── lib/
│   ├── extractionEngine.js        # Gemini 1.5 Flash multimodal extraction
│   ├── fhirMapper.js              # JSON → FHIR R4 Bundle conversion
│   ├── reconciliationEngine.js    # LOINC→CPT revenue logic
│   └── supabaseClient.js          # Persistent data layer client
└── components/
    ├── WorkflowSteps.jsx          # Stage navigation for the Wizard
    ├── PreAuthForm.jsx            # Stage 1: Initial document ingestion
    ├── PatientBanner.jsx          # Live patient vitals and ID header
    ├── FileUploadZone.jsx         # Multimodal document uploader
    └── DatabaseClient.jsx         # CRUD interface for patient records
```

---

## ⚙️ Setup & Running

### Prerequisites

- **Node.js 18+**
- **Google Gemini API Key** — [Google AI Studio](https://aistudio.google.com/app/apikey)
- **Supabase Project** — [Supabase Dashboard](https://supabase.com/dashboard)

### 1. Install dependencies

```bash
npm install
```

### 2. Configure Environment

Create a `.env.local` file in the root:

```env
GEMINI_API_KEY=your_gemini_key
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 3. Start the Website

On Windows PowerShell:
```bash
npm.cmd run dev
```

On Linux/macOS:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🛠️ Developer Utilities

| Script | Description |
|---|---|
| `npm run db:setup` | Initializes the Supabase database schema (`db_setup.js`). |
| `npm run db:clear` | Clears test records from the database (`clear_db.mjs`). |
| `npm run gen:pdfs` | Regenerates mock clinical PDFs for demo testing (`regenerate_pdfs.js`). |

---

## 👥 Key Stakeholders Addressed

- **Hospital Billing Teams:** Eliminates manual code lookups via automated ICD-10/CPT mapping.
- **TPAs & Payer Coordination:** Provides standardized FHIR R4 bundles for seamless inter-operability.
- **RCM Managers:** Real-time visibility into revenue leakage with severity-based alerts.
- **Patients:** Faster claim approvals and transparent billing status updates.

---

## 📄 License

This project was created for **hackathon demonstration purposes** under PS-2 of the Revenue Reconciliation Management (RCM) competition.

