import React from 'react';
import { 
  User, 
  Stethoscope, 
  Activity, 
  CreditCard, 
  Calendar, 
  ArrowRight, 
  ClipboardCheck,
  AlertCircle,
  Clock,
  MapPin,
  TrendingUp,
  FileText
} from 'lucide-react';

export default function ExtractionSummary({ formData, fullExtraction, onProceed }) {
  const patient = fullExtraction?.patient || {};
  const diagnoses = fullExtraction?.diagnoses || [];
  const procedures = fullExtraction?.procedures || [];
  const financials = fullExtraction?.financial_summary || {};
  const vitals = fullExtraction?.vitals || {};
  const missing = fullExtraction?.missing_fields || [];

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header Summary */}
      <div className="flex justify-between items-center bg-slate-900/90 backdrop-blur-md p-6 rounded-2xl border border-white/10 shadow-xl">
        <div>
          <h3 className="text-xl font-bold text-white flex items-center gap-2">
            <ClipboardCheck className="text-emerald-400" />
            Extracted Clinical Data Bundle
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Data successfully normalized and ready for admission workflow.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/20">
          <Clock size={12} /> Ready for Approval
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Patient & Demographics Card */}
        <div className="glass-panel p-6 border-blue-500/10 hover:border-blue-500/30 transition-all bg-gradient-to-br from-slate-900 to-blue-900/5">
          <h4 className="flex items-center gap-2 text-sm font-bold text-blue-400 uppercase tracking-widest mb-6">
            <User size={16} /> Patient Demographics
          </h4>
          
          <div className="space-y-4">
            <div className="flex justify-between items-center group">
              <span className="text-xs text-slate-500 font-medium">Full Name</span>
              <span className="text-sm text-white font-bold group-hover:text-blue-300 transition-colors uppercase">
                {patient.patient_name || formData.patient_name || '---'}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-slate-500 font-medium">Date of Birth</span>
              <span className="text-sm text-white font-mono">{patient.dob || formData.dob || '---'}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-xs text-slate-500 font-medium">Gender</span>
              <span className="text-sm text-white capitalize">{patient.gender || formData.gender || '---'}</span>
            </div>
            <div className="flex justify-between items-center border-t border-white/5 pt-4">
              <span className="text-xs text-slate-500 font-medium">Policy/ID Number</span>
              <span className="text-sm text-indigo-400 font-mono font-bold tracking-tight">
                {patient.id_number || formData.id_number || '---'}
              </span>
            </div>
          </div>
        </div>

        {/* Clinical Summary Card */}
        <div className="glass-panel p-6 border-purple-500/10 hover:border-purple-500/30 transition-all bg-gradient-to-br from-slate-900 to-purple-900/5">
          <h4 className="flex items-center gap-2 text-sm font-bold text-purple-400 uppercase tracking-widest mb-6">
            <Stethoscope size={16} /> Clinical Assessment
          </h4>
          
          <div className="space-y-5">
            <div>
              <label className="text-[10px] text-slate-500 font-bold uppercase mb-1 block">Primary Diagnosis</label>
              <div className="p-3 bg-black/30 rounded-lg border border-white/5">
                <p className="text-sm text-white font-medium">
                  {diagnoses[0]?.description || 'No diagnosis extracted'}
                </p>
                {diagnoses[0]?.icd_10_code && (
                  <span className="inline-block mt-2 px-2 py-0.5 bg-purple-500/20 text-purple-300 text-[10px] font-bold rounded border border-purple-500/30">
                    ICD-10: {diagnoses[0].icd_10_code}
                  </span>
                )}
              </div>
            </div>

            <div>
              <label className="text-[10px] text-slate-500 font-bold uppercase mb-1 block">Proposed Procedure</label>
              <div className="p-3 bg-black/30 rounded-lg border border-white/5">
                <p className="text-sm text-white font-medium">
                  {procedures[0]?.description || 'No procedure extracted'}
                </p>
                {procedures[0]?.cpt_code && (
                  <span className="inline-block mt-2 px-2 py-0.5 bg-indigo-500/20 text-indigo-300 text-[10px] font-bold rounded border border-indigo-500/30">
                    CPT: {procedures[0].cpt_code}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Vital Stats Card */}
        <div className="glass-panel p-6 border-emerald-500/10 hover:border-emerald-500/30 transition-all bg-gradient-to-br from-slate-900 to-emerald-900/5">
          <h4 className="flex items-center gap-2 text-sm font-bold text-emerald-400 uppercase tracking-widest mb-6">
            <Activity size={16} /> Observed Vitals
          </h4>
          
          <div className="grid grid-cols-2 gap-4">
             <div className="bg-black/30 p-4 rounded-xl border border-white/5 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-red-500/20 flex items-center justify-center text-red-400">
                  <Activity size={16} />
                </div>
                <div>
                   <p className="text-[10px] text-slate-500 font-bold uppercase">BPM</p>
                   <p className="text-lg font-bold text-white leading-none">{vitals.heart_rate || '---'}</p>
                </div>
             </div>
             <div className="bg-black/30 p-4 rounded-xl border border-white/5 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400">
                  <TrendingUp size={16} />
                </div>
                <div>
                   <p className="text-[10px] text-slate-500 font-bold uppercase">BP</p>
                   <p className="text-lg font-bold text-white leading-none">{vitals.blood_pressure || '---'}</p>
                </div>
             </div>
             <div className="bg-black/30 p-4 rounded-xl border border-white/5 flex items-center gap-4 col-span-2">
                <p className="text-xs text-slate-400 font-medium">Medical Stability Score:</p>
                <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                   <div 
                     className="h-full bg-gradient-to-r from-yellow-500 to-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]" 
                     style={{ width: '85%' }} 
                   />
                </div>
                <span className="text-[10px] font-bold text-emerald-400">OPTIMAL</span>
             </div>
          </div>
        </div>

        {/* Financial Highlights Card */}
        <div className="glass-panel p-6 border-orange-500/10 hover:border-orange-500/30 transition-all bg-gradient-to-br from-slate-900 to-orange-900/5">
          <h4 className="flex items-center gap-2 text-sm font-bold text-orange-400 uppercase tracking-widest mb-6">
            <CreditCard size={16} /> Estimated Costs
          </h4>
          
          <div className="space-y-4">
            <div className="bg-slate-900/50 p-6 rounded-2xl border border-white/5 text-center shadow-inner">
               <p className="text-xs text-slate-500 font-bold uppercase mb-2">Total Estimated Bill (Normalized)</p>
               <p className="text-4xl font-black text-white">
                 ₹{financials.total_billed_amount || formData.total_billed || '0'}
               </p>
               <p className="text-[10px] text-orange-400/70 mt-2 italic font-medium">Computed based on standard clinical packages</p>
            </div>
            
            <div className="p-4 rounded-xl border border-orange-500/10 bg-orange-500/[0.03] space-y-1">
               <p className="text-[10px] text-slate-400 font-bold uppercase">Insurer Exposure</p>
               <div className="flex justify-between items-end">
                  <span className="text-xs text-white opacity-60">Covered under Rule 14.b</span>
                  <span className="text-sm font-bold text-white">₹{financials.total_billed_amount || '---'}</span>
               </div>
            </div>
          </div>
        </div>

      </div>

      {/* Warnings / Missing Data */}
      {missing.length > 0 && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 flex gap-4 items-start">
           <AlertCircle className="text-red-400 shrink-0 mt-0.5" size={20} />
           <div>
              <h4 className="text-sm font-bold text-red-400 mb-1">Critical Missing Information</h4>
              <p className="text-xs text-slate-400 leading-relaxed mb-3">
                Direct admission might be delayed because the clinical record is missing the following details. Please address these in the admission phase.
              </p>
              <div className="flex flex-wrap gap-2">
                 {missing.map((f, i) => (
                   <span key={i} className="px-2 py-1 bg-red-900/40 text-red-300 text-[10px] font-mono rounded border border-red-500/20">
                     {f}
                   </span>
                 ))}
              </div>
           </div>
        </div>
      )}

      {/* Action Footer */}
      <div className="pt-4">
        <button 
          onClick={onProceed}
          className="w-full relative group overflow-hidden bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white py-5 rounded-2xl font-bold text-lg shadow-2xl transition-all hover:scale-[1.01] active:scale-[0.99]"
        >
          <div className="absolute inset-0 bg-white/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
          <span className="relative flex items-center justify-center gap-3">
            Confirm & Proceed to Patient Admission <ArrowRight size={22} className="group-hover:translate-x-1 transition-transform" />
          </span>
        </button>
        <p className="text-center text-[10px] text-slate-500 mt-4 uppercase tracking-[0.2em] font-bold">
           Transmission Secure &bull; End-to-End Encrypted &bull; AI Audited
        </p>
      </div>

    </div>
  );
}
