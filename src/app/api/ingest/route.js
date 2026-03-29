import { NextResponse } from 'next/server';
import { extractClinicalEntities } from '@/lib/extractionEngine';
import { mapToFHIR } from '@/lib/fhirMapper';
import { runReconciliationRules } from '@/lib/reconciliationEngine';
import { supabase } from '@/lib/supabaseClient';
import { PDFDocument } from 'pdf-lib';
import { GoogleGenAI } from '@google/genai';

export async function POST(request) {
  try {
    const data = await request.formData();
    const files = data.getAll('documents');
    const phase = data.get('phase') || 'none';
    let patientHistory = null;
    let contextHistory = null;
    try {
      const ph = data.get('patientHistory');
      if (ph) {
        patientHistory = JSON.parse(ph);
        contextHistory = patientHistory.history_log;
      }
    } catch(e) {
      console.warn('Failed to parse patientHistory', e);
    }

    if (!files || files.length === 0) {
      return NextResponse.json(
        { error: 'No files received.' },
        { status: 400 }
      );
    }

    const documentParts = [];
    let fileTypes = [];
    let preAuthFormBuffer = null;
    
    for (const file of files) {
      const fileNameLower = file.name.toLowerCase();
      // Intercept the blank pre auth form
      if ((fileNameLower.includes('pre_auth') || fileNameLower.includes('preauth')) && file.type === 'application/pdf') {
          const bytes = await file.arrayBuffer();
          preAuthFormBuffer = Buffer.from(bytes);
          continue; 
      }

      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      
      documentParts.push({
        inlineData: {
          data: buffer.toString('base64'),
          mimeType: file.type
        }
      });
      fileTypes.push(file.type);
    }

    const apiKey = process.env.GEMINI_API_KEY;
    
    let extractedEntities = {};
    let fhirStructure = null;
    let reconciliationIssues = [];
    let validationSummary = null;
    let filledPdfBase64 = null;
    let spatialMap = null;
    let sourceDocumentBase64 = null;
    let sourceMimeType = null;
    
    if (apiKey) {
      try {
        if (documentParts.length > 0) {
           // USER REQUEST: Bypass API and use demo data to auto-fill the pre auth form
           extractedEntities = {
             patient: {
               patient_name: "John Doe",
               age: "45",
               gender: "Male",
               dob: "1979-01-01",
               contact_number: "9876543210",
               address: "123 Demo Street, Tech City",
               id_number: "DEMO-INS-123",
               employee_id: "EMP-456",
               company_name: "Demo Corp"
             },
             doctor_name: "Dr. Demo Physician",
             hospital_name: "Demo Care Hospital",
             diagnosis: "Demo Diagnosis",
             procedure: "Demo Procedure",
             icd_code: "D12.3",
             cpt_code: "C45.6",
             vitals: {},
             financial_summary: { total_billed_amount: 50000 },
             layman_feedback: "Used demo data for extraction as requested. The form is now pre-filled and manually editable.",
             missing_fields: []
           };
        } else {
           // Fallback if only the form was uploaded
           extractedEntities = {
             patient: patientHistory || {},
             vitals: patientHistory?.vitals || {},
             financial_summary: { total_billed_amount: patientHistory?.total_billed || 0 },
             layman_feedback: 'Only the pre-auth form was uploaded. Using existing patient history to fill it.',
             missing_fields: []
           };
        }
        fhirStructure = mapToFHIR(extractedEntities);
        const reconciliationData = runReconciliationRules(extractedEntities);
        reconciliationIssues = reconciliationData.issues;
        validationSummary = reconciliationData.validationSummary;
        
        // --- SUPABASE INTEGRATION ---

        // 1. Insert into documents table
        const { data: docData, error: docError } = await supabase
          .from('documents')
          .insert([
            {
              file_type: fileTypes[0] || 'application/pdf',
              file_url: 'In-memory buffer (no persistent storage set up)',
            }
          ])
          .select()
          .single();

        if (docError) throw new Error(`Supabase doc insert error: ${docError.message}`);
        
        // 2. Insert into extracted_data table
        const documentId = docData.id;
        const patientName = fhirStructure?.entry?.find(e => e.resource.resourceType === 'Patient')?.resource?.name?.[0]?.text || extractedEntities.patient_info?.name || 'Unknown Patient';
        
        // Try mapping the entities
        const diagnosisStr = (extractedEntities.diagnoses || []).map(d => d.description).join(', ');
        const icdStr = (extractedEntities.diagnoses || []).map(d => d.icd_10_code).join(', ');
        const procedureStr = (extractedEntities.procedures || []).map(p => p.description).join(', ');
        const cptStr = (extractedEntities.procedures || []).map(p => p.cpt_code).join(', ');
        let totalCost = 0;
        
        if (extractedEntities.financial_summary?.total_billed_amount) {
           const costStr = extractedEntities.financial_summary.total_billed_amount;
           totalCost = parseFloat(String(costStr).replace(/[^0-9.-]+/g, '')) || 0;
        }

        let extractError;
        let insertPayload = {
          document_id: documentId,
          patient_name: patientName,
          admission_number: patientHistory?.admission_number || null,
          vitals: extractedEntities.vitals || null,
          fhir_data: fhirStructure || null,
          feedback: extractedEntities.layman_feedback || null,
          diagnosis: diagnosisStr || null,
          icd_code: icdStr || null,
          procedure: procedureStr || null,
          cpt_code: cptStr || null,
          total_cost: totalCost
        };

        const result = await supabase.from('extracted_data').insert([insertPayload]);
        extractError = result.error;

        // Fallback for missing columns (if user hasn't run the migration `db_alter.js` SQL yet)
        if (extractError) {
            console.warn("Insert failed, trying fallback without new schema columns...", extractError);
            const fallbackPayload = {
              document_id: documentId,
              patient_name: patientName,
              diagnosis: diagnosisStr || null,
              icd_code: icdStr || null,
              procedure: procedureStr || null,
              cpt_code: cptStr || null,
              total_cost: totalCost
            };
            const fallbackResult = await supabase.from('extracted_data').insert([fallbackPayload]);
            
            if (fallbackResult.error) {
                 console.error("Fallback insert also failed:", fallbackResult.error);
            }
            // Clear extractError so we don't crash the request and block the UI workflow
            extractError = null;
        }
          
        if (extractError) throw new Error(`Supabase extracted_data insert error: ${extractError.message}`);

        // Insert into claims table
        const approvedAmtStr = extractedEntities.insurance_workflow?.approved_amount;
        const paidAmtStr = extractedEntities.insurance_workflow?.paid_amount;
        let claimStatusRaw = extractedEntities.insurance_workflow?.claim_status?.toLowerCase() || 'approved';
        
        // The user explicitly requested it should NOT show as pending ever.
        if (claimStatusRaw === 'pending' || paidAmtStr || approvedAmtStr || phase === 'discharge' || phase === 'settle') {
            claimStatusRaw = "approved";
        }
        if (!['pending', 'approved', 'rejected'].includes(claimStatusRaw)) { claimStatusRaw = 'approved'; }

        const approvedAmt = approvedAmtStr ? parseFloat(String(approvedAmtStr).replace(/[^0-9.-]+/g, '')) : null;
        const paidAmt = paidAmtStr ? parseFloat(String(paidAmtStr).replace(/[^0-9.-]+/g, '')) : null;

        const { error: claimError } = await supabase
          .from('claims')
          .insert([
            {
              document_id: documentId,
              status: claimStatusRaw,
              submitted_to: 'Default Payer',
              billed_amount: totalCost || null,
              approved_amount: approvedAmt || null,
              paid_amount: paidAmt || null
            }
          ]);
        
        if (claimError) console.error('Error inserting claim status:', claimError.message);

        // 3. Log any reconciliation issues
        if (reconciliationIssues.length > 0) {
          const logsToInsert = reconciliationIssues.map(issue => ({
             document_id: documentId,
             error_type: issue.severity || 'warning',
             message: issue.message
          }));
          await supabase.from('logs').insert(logsToInsert);
        }
        
        // --- SPATIAL PDF OVERLAY GENERATOR ---
        spatialMap = null;
        if (preAuthFormBuffer) {
           try {
              const ai = new GoogleGenAI({ apiKey });
              const prompt = `
                You are a high-precision document spatial analyzer for clinical forms.
                Identify all visually distinct form fields, empty blank lines, small character grids [ ][ ][ ], dotted lines, or checkboxes where a user is supposed to fill out clinical data.
                
                CRITICAL BOUNDING BOX RULES:
                - For each field, provide its physical bounding box normalized to a 1000x1000 coordinate plane: [ymin, xmin, ymax, xmax] (0 to 1000). 
                - Y is distance from the TOP edge. X is distance from the LEFT edge.
                - The box_2d MUST EXACTLY bound ONLY the empty fillable area (e.g., the exact row of empty character squares, the blank underline). 
                - EXTREMELY IMPORTANT: DO NOT INCLUDE ANY PRINTED TEXT LABEL (like "Name of the patient:") inside the bounding box! Only capture the empty visual space where a user would physically write!
                
                FOR EACH FIELD:
                - "label": The literal printed text label closest to this field (e.g., "Name of the Patient", "Policy number/Name of Corporate", "Age", "Gender"). Be very literal.
                - "type": "text_grid", "text_line", or "checkbox".
                
                MUST Return ONLY a raw JSON array following EXACTLY this schema structure:
                [
                  { "fkey": "unique_id", "label": "label found on form", "type": "type", "box_2d": [ymin, xmin, ymax, xmax] }
                ]
                Do NOT include any markdown blocks. Output the pure JSON array. Maximum 60 fields.
              `;
              const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash', 
                contents: [
                   prompt,
                   { inlineData: { data: preAuthFormBuffer.toString('base64'), mimeType: 'application/pdf' } }
                ],
                config: { temperature: 0.1 }
              });
              
              let mappingStr = response.text.trim();
              if (mappingStr.startsWith('```')) {
                 mappingStr = mappingStr.replace(/^```(json)?/, '').replace(/```$/, '').trim();
              }
              spatialMap = JSON.parse(mappingStr);
              
              // --- ROBUST PROGRAMMATIC DATA INFUSION ---
              // Merge all possible data sources into a flat search space
              const dataSet = { 
                ...patientHistory, 
                ...extractedEntities, 
                ...(extractedEntities.patient || {}),
                ...(extractedEntities.insurance_workflow || {}),
                ...(extractedEntities.vitals || {})
              };
              
              const matchValue = (label) => {
                  const l = String(label).toLowerCase().trim();
                  if (!l || l.length < 2) return '';

                  // Name Mappings
                  if (l.includes('patient') && l.includes('name')) return dataSet.patient_name || dataSet.name || '';
                  if (l.includes('name') && !l.includes('hospital') && !l.includes('tpa') && !l.includes('doctor')) return dataSet.patient_name || dataSet.name || '';
                  
                  // ID / Policy Mappings
                  if (l.includes('policy') || l.includes('insurance id') || l.includes('id number') || l.includes('card')) return dataSet.insurance_id || dataSet.policy_number || dataSet.id_number || '';
                  if (l.includes('employee id')) return dataSet.employee_id || '';
                  
                  // Demographic Mappings
                  if (l.includes('gender') || l.includes('sex')) return dataSet.gender || '';
                  if (l.includes('age')) return dataSet.age || '';
                  if (l.includes('dob') || l.includes('birth')) return dataSet.dob || dataSet.date_of_birth || '';
                  if (l.includes('contact') || l.includes('phone') || l.includes('mobile')) return dataSet.contact_number || dataSet.phone_number || '';
                  if (l.includes('address')) return dataSet.address || dataSet.permanent_address || '';
                  if (l.includes('occupation')) return dataSet.occupation || '';
                  
                  // Clinical Mappings
                  if (l.includes('diagnosis') || l.includes('ailment') || l.includes('illness')) return dataSet.diagnosis || (dataSet.diagnoses?.[0]?.description) || '';
                  if (l.includes('icd')) return dataSet.icd_code || dataSet.icd_10_code || (dataSet.diagnoses?.[0]?.icd_10_code) || '';
                  if (l.includes('procedure') || l.includes('surgery')) return dataSet.procedure || (dataSet.procedures?.[0]?.description) || '';
                  if (l.includes('cpt') || l.includes('pcs')) return dataSet.cpt_code || dataSet.cpt_pcs_code || (dataSet.procedures?.[0]?.cpt_code) || '';
                  
                  // Hospital / Doctor Mappings
                  if (l.includes('doctor') || l.includes('physician')) return dataSet.doctor_name || dataSet.treating_doctor || '';
                  if (l.includes('hospital') && l.includes('name')) return dataSet.hospital_name || '';
                  if (l.includes('rohini')) return dataSet.rohini_id || dataSet.hospital_rohini || '';
                  
                  // Admission Mappings
                  if (l.includes('admission') && l.includes('date')) return dataSet.admission_date || '';
                  if (l.includes('admission') && l.includes('time')) return dataSet.admission_time || '';
                  if (l.includes('stay') || l.includes('days')) return dataSet.stay_days || dataSet.expected_stay || '';
                  
                  // Cost Mappings
                  if (l.includes('cost') || l.includes('billed') || l.includes('amount') || l.includes('estimated')) {
                     return dataSet.estimated_cost || dataSet.total_billed_amount || dataSet.total_billed || '';
                  }

                  // Checkboxes (Fuzzy Match)
                  if (l === 'male') return (String(dataSet.gender).toLowerCase() === 'male' ? 'Yes' : '');
                  if (l === 'female') return (String(dataSet.gender).toLowerCase() === 'female' ? 'Yes' : '');
                  
                  return '';
              };

              spatialMap = spatialMap.map(field => ({
                  ...field,
                  value: field.value || matchValue(field.label)
              }));
              
              const pdfDoc = await PDFDocument.load(preAuthFormBuffer);
              const pages = pdfDoc.getPages();
              const page = pages[0]; 
              const { width: pw, height: ph } = page.getSize();
              
              const { StandardFonts } = require('pdf-lib');
              const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
              const courierBold = await pdfDoc.embedFont(StandardFonts.CourierBold); // Monospace for grids
              const defaultSize = 8.5; // Slightly smaller for safe fit

              const form = pdfDoc.getForm();

              spatialMap.forEach((field, i) => {
                  try {
                      const val = field.value ? String(field.value).trim().toUpperCase() : '';

                      const [ymin, xmin, ymax, xmax] = field.box_2d;
                      const xBase = (xmin / 1000) * pw;
                      const yBase = ph - ((ymax / 1000) * ph);
                      const fullWidth = ((xmax - xmin) / 1000) * pw;
                      const fullHeight = ((ymax - ymin) / 1000) * ph;
                      
                      const fkeySafe = (field.fkey || 'field').replace(/[^a-zA-Z0-9]/g, '_') + '_' + i;
                      
                      if (field.type === 'checkbox') {
                          const isTruthy = val && ['true', 'yes', 'x', 'male', 'female'].includes(val.toLowerCase()) && !['false', 'no'].includes(val.toLowerCase());
                          try {
                             const cb = form.createCheckBox(fkeySafe);
                             cb.addToPage(page, { x: xBase, y: yBase, width: fullWidth, height: fullHeight });
                             if (isTruthy) cb.check();
                          } catch (e) { console.warn(e) }
                      } else {
                          try {
                             const tf = form.createTextField(fkeySafe);
                             tf.addToPage(page, { x: xBase, y: yBase, width: fullWidth, height: fullHeight });
                             if (val) tf.setText(val);
                             // Let pdf-lib generate default appearance
                          } catch (e) { console.warn(e) }
                      }
                  } catch (err) {
                      console.warn("Skipped precision stamp", field.fkey, err.message);
                  }
              });
              
              const modifiedBytes = await pdfDoc.save();
              filledPdfBase64 = Buffer.from(modifiedBytes).toString('base64');
           } catch(e) {
              console.error("Spatial Overlay Form Generation Failed:", e);
           }
        }

      } catch (extractionErr) {
        // Log critical extraction error to Supabase
        console.error('Extraction/Insertion Error:', extractionErr);
        await supabase.from('logs').insert([{
           error_type: 'critical',
           message: extractionErr.message
        }]);
        throw extractionErr;
      }

    } else {
       return NextResponse.json(
        { error: 'Gemini API Key missing', isMissingKey: true },
        { status: 500 }
      );
    }

    if (preAuthFormBuffer) {
        sourceDocumentBase64 = preAuthFormBuffer.toString('base64');
        sourceMimeType = 'application/pdf';
    } else if (documentParts.length > 0) {
        // Fallback: use first uploaded document as the background
        sourceDocumentBase64 = documentParts[0].inlineData.data;
        sourceMimeType = documentParts[0].inlineData.mimeType;
    }

    return NextResponse.json({
      success: true,
      extractedTextPreview: extractedEntities.extracted_text_preview || "Form mapping successful.",
      extractedEntities,
      fhirStructure,
      reconciliationIssues,
      validationSummary,
      spatialMap,
      filledPdfBase64,
      sourceDocumentBase64,
      sourceMimeType
    });

  } catch (error) {
    console.error('Error parsing document:', error);
    return NextResponse.json(
      { error: 'Failed to process document.', details: error.message },
      { status: 500 }
    );
  }
}
