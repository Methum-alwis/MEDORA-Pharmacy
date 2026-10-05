import React, { useState, useRef } from 'react';
import { useCart } from '../context/CartContext';

export default function PrescriptionUploadModal() {
  const { isUploadModalOpen, setIsUploadModalOpen, addPrescription, uploadedPrescriptions, setIsCartDrawerOpen } = useCart();

  const [activeTab, setActiveTab] = useState(uploadedPrescriptions.length > 0 ? 'active' : 'upload');
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [patientAge, setPatientAge] = useState('');
  const [doctorName, setDoctorName] = useState('');
  const [clinicalNotes, setClinicalNotes] = useState('');
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [submittedRx, setSubmittedRx] = useState(null);

  const fileInputRef = useRef(null);

  if (!isUploadModalOpen) return null;

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setSelectedFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedFile) {
      alert('Please select or drag-and-drop a prescription image or PDF.');
      return;
    }

    setIsSubmitting(true);
    setUploadProgress(20);

    // Simulate clinical upload encryption progress
    const interval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 90) {
          clearInterval(interval);
          return 100;
        }
        return prev + 25;
      });
    }, 180);

    setTimeout(() => {
      clearInterval(interval);
      const rx = addPrescription({
        patientName,
        patientPhone,
        patientAge,
        doctorName: doctorName || 'Clinical Specialist',
        fileName: selectedFile.name,
        fileSize: formatFileSize(selectedFile.size),
        notes: clinicalNotes
      });
      setSubmittedRx(rx);
      setIsSubmitting(false);
    }, 1100);
  };

  const handleResetAndClose = () => {
    setIsUploadModalOpen(false);
    setSelectedFile(null);
    setPatientName('');
    setPatientPhone('');
    setPatientAge('');
    setDoctorName('');
    setClinicalNotes('');
    setSubmittedRx(null);
    setIsSubmitting(false);
    setUploadProgress(0);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-xs transition-opacity">
      <div
        className="relative bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Close Button */}
        <button
          onClick={handleResetAndClose}
          className="absolute top-5 right-5 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer"
          aria-label="Close upload modal"
        >
          ✕
        </button>

        {!submittedRx ? (
          <>
            {/* Header */}
            <div className="flex items-center gap-3.5 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-2xl shadow-xs">
                ℞
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                  {activeTab === 'active' ? 'Your Clinical Prescriptions' : "Upload Doctor's Prescription"}
                </h2>
                <p className="text-xs text-slate-500 font-medium">
                  {activeTab === 'active'
                    ? 'Verified by licensed pharmacists and ready for counter dispensing'
                    : 'Direct submission for licensed pharmacist review and counter dispensing'}
                </p>
              </div>
            </div>

            {/* Tab switch if there are existing prescriptions */}
            {uploadedPrescriptions.length > 0 && (
              <div className="flex items-center gap-2 mb-5 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setActiveTab('active')}
                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    activeTab === 'active'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Active Prescriptions ({uploadedPrescriptions.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('upload')}
                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    activeTab === 'upload'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  + Upload New Script
                </button>
              </div>
            )}

            {activeTab === 'active' && uploadedPrescriptions.length > 0 ? (
              <div className="space-y-4">
                {uploadedPrescriptions.map((rx) => (
                  <div key={rx.id} className="bg-slate-50 border border-slate-200 rounded-2xl p-5 text-xs text-slate-700">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-200">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-black text-sm text-slate-900">{rx.id}</span>
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase tracking-wide">
                          ● {rx.status.replace('_', ' ')}
                        </span>
                      </div>
                      <span className="text-slate-400 font-medium">Uploaded {rx.date || 'Today'} · {rx.timestamp || '09:45 AM'}</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                      <div>
                        <span className="text-[11px] text-slate-400 block font-medium">Patient Details</span>
                        <strong className="text-slate-800 text-sm">{rx.patientName}</strong>
                        <span className="text-slate-500 block">Phone: {rx.patientPhone} (Age {rx.patientAge})</span>
                      </div>
                      <div>
                        <span className="text-[11px] text-slate-400 block font-medium">Prescribing Physician</span>
                        <strong className="text-slate-800 text-sm">{rx.doctorName}</strong>
                        <span className="text-slate-500 block">{rx.doctorRegNo ? `Reg: ${rx.doctorRegNo}` : 'Licensed Clinical Specialist'}</span>
                      </div>
                    </div>

                    <div className="p-3 bg-white rounded-xl border border-slate-200/90 mb-4">
                      <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        Prescribed Medication & Dosage Instructions:
                      </div>
                      <p className="text-slate-900 font-bold text-sm mb-1 flex items-center gap-1.5">
                        <span>💊</span>
                        <span>{rx.approvedMedicineName || 'Amoxicillin Trihydrate 500mg'}</span>
                      </p>
                      <p className="text-slate-600 leading-relaxed text-[11px]">
                        {rx.notes}
                      </p>
                      <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                        <span>File: <span className="font-mono text-slate-700">{rx.fileName}</span></span>
                        <span>Size: {rx.fileSize}</span>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2.5 justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          handleResetAndClose();
                          setIsCartDrawerOpen(true);
                        }}
                        className="px-5 py-2.5 rounded-xl bg-medical-600 hover:bg-medical-700 text-white font-bold text-xs shadow-md shadow-medical-600/25 transition-all cursor-pointer"
                      >
                        View in Cart & Checkout →
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('upload')}
                        className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs transition-colors cursor-pointer"
                      >
                        Upload Another Script
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <>
                {/* Secure Encryption Notice */}
                <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-medical-50/80 border border-medical-200/90 text-medical-900 text-xs mb-6">
                  <span className="text-base text-medical-600 font-bold shrink-0">🔒</span>
                  <div>
                    <strong className="font-bold text-medical-800 block">256-Bit SSL/HIPAA Encrypted Channel</strong>
                    <span>Your medical records and prescription files are strictly confidential. Only authorized licensed pharmacists can inspect and fulfill your medication orders.</span>
                  </div>
                </div>

                {/* Prescription Form */}
                <form onSubmit={handleSubmit} className="space-y-4">
              
              {/* Drag and Drop Zone */}
              <div>
                <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5">
                  Prescription File (Image or PDF) *
                </label>

                <div
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                    dragActive
                      ? 'border-emerald-500 bg-emerald-50/60 scale-[1.01]'
                      : selectedFile
                      ? 'border-emerald-400 bg-emerald-50/30'
                      : 'border-slate-300 hover:border-medical-400 bg-slate-50/70 hover:bg-slate-50'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/jpg,application/pdf"
                    onChange={handleFileChange}
                    className="hidden"
                  />

                  {selectedFile ? (
                    <div className="flex items-center justify-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center text-lg font-bold">
                        📄
                      </div>
                      <div className="text-left">
                        <p className="text-sm font-bold text-slate-900">{selectedFile.name}</p>
                        <p className="text-xs text-slate-500 font-mono">{formatFileSize(selectedFile.size)} · Ready for upload</p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedFile(null);
                        }}
                        className="ml-2 text-xs text-rose-600 hover:text-rose-800 font-bold px-2 py-1 rounded-md bg-rose-50 border border-rose-200"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <div className="w-10 h-10 rounded-2xl bg-medical-50 text-medical-600 flex items-center justify-center text-xl mx-auto mb-2">
                        ↑
                      </div>
                      <p className="text-xs sm:text-sm font-semibold text-slate-700">
                        Drag and drop your prescription here, or <span className="text-medical-600 underline">browse files</span>
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Supports high-resolution PNG, JPG, or PDF up to 10MB
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Patient Details Form Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Patient Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="e.g. Kasun Fernando"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:border-medical-500 focus:ring-2 focus:ring-medical-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Contact Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={patientPhone}
                    onChange={(e) => setPatientPhone(e.target.value)}
                    placeholder="e.g. 077 123 4567"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:border-medical-500 focus:ring-2 focus:ring-medical-500/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Patient Age or Date of Birth
                  </label>
                  <input
                    type="text"
                    value={patientAge}
                    onChange={(e) => setPatientAge(e.target.value)}
                    placeholder="e.g. 34 years"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:border-medical-500 focus:ring-2 focus:ring-medical-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Doctor / Clinic Name (Optional)
                  </label>
                  <input
                    type="text"
                    value={doctorName}
                    onChange={(e) => setDoctorName(e.target.value)}
                    placeholder="e.g. Dr. Perera, General Hospital"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden focus:border-medical-500 focus:ring-2 focus:ring-medical-500/20"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Clinical Notes or Allergies (Optional)
                </label>
                <textarea
                  rows="2"
                  value={clinicalNotes}
                  onChange={(e) => setClinicalNotes(e.target.value)}
                  placeholder="Mention known medication allergies, preferred generic brands, or pick-up timing..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:border-medical-500 focus:ring-2 focus:ring-medical-500/20 resize-none"
                />
              </div>

              {/* Progress bar during submission */}
              {isSubmitting && (
                <div className="pt-2">
                  <div className="flex justify-between text-xs font-semibold text-medical-800 mb-1">
                    <span>Encrypting & Transmitting Prescription...</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-emerald-500 h-full transition-all duration-200 ease-out"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={handleResetAndClose}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold text-xs transition-colors cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting || !selectedFile}
                  className={`px-6 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer ${
                    isSubmitting || !selectedFile
                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/20 active:scale-98'
                  }`}
                >
                  {isSubmitting ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <span>Submit Prescription</span>
                      <span>→</span>
                    </>
                  )}
                </button>
              </div>

            </form>
              </>
            )}
          </>
        ) : (
          /* Confirmation Success State */
          <div className="text-center py-6">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-3xl mx-auto mb-4 animate-in zoom-in-50 duration-300">
              ✓
            </div>

            <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold uppercase tracking-wider inline-block mb-2">
              Prescription Received
            </span>

            <h3 className="text-2xl font-black text-slate-900 mb-1">
              Prescription Ref: {submittedRx.id}
            </h3>

            <p className="text-xs text-slate-600 max-w-md mx-auto mb-6">
              Thank you, <strong>{submittedRx.patientName}</strong>. Your prescription file has been safely uploaded and queued for clinical review.
            </p>

            <div className="bg-slate-50 rounded-2xl p-4 max-w-md mx-auto text-left text-xs border border-slate-200 mb-6 space-y-2">
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Document:</span>
                <span className="font-semibold text-slate-800">{submittedRx.fileName} ({submittedRx.fileSize})</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Contact:</span>
                <span className="font-semibold text-slate-800">{submittedRx.patientPhone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Review Status:</span>
                <span className="font-bold text-emerald-600 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  Pharmacist Assigned
                </span>
              </div>
            </div>

            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={handleResetAndClose}
                className="px-6 py-2.5 rounded-xl bg-medical-600 hover:bg-medical-700 text-white font-bold text-xs shadow-md shadow-medical-600/25 transition-all cursor-pointer"
              >
                Done & Return to Store
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
