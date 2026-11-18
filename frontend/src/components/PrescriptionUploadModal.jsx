import React, { useState, useRef, useEffect } from 'react';
import { useCart } from '../context/CartContext';
import { formatLkr } from '../utils/catalogHelpers';

export default function PrescriptionUploadModal() {
  const {
    isUploadModalOpen,
    setIsUploadModalOpen,
    selectedRxMedicine,
    setSelectedRxMedicine,
    addToCart,
    addPrescription,
    uploadedPrescriptions,
  } = useCart();

  const [activeTab, setActiveTab] = useState(uploadedPrescriptions.length > 0 ? 'active' : 'upload');
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState(null);
  const [fileError, setFileError] = useState('');
  
  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [patientAge, setPatientAge] = useState('');
  const [doctorName, setDoctorName] = useState('');
  const [clinicalNotes, setClinicalNotes] = useState('');
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [submittedRx, setSubmittedRx] = useState(null);

  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!isUploadModalOpen) return;
    if (selectedRxMedicine?.medicine) {
      setActiveTab('upload');
      setClinicalNotes(
        `Requested Medication: ${selectedRxMedicine.medicine.name} (${selectedRxMedicine.medicine.sku}) × ${selectedRxMedicine.quantity || 1}`
      );
    } else {
      setActiveTab(uploadedPrescriptions.length > 0 ? 'active' : 'upload');
    }
  }, [isUploadModalOpen, selectedRxMedicine, uploadedPrescriptions.length]);

  if (!isUploadModalOpen) return null;

  const validateAndSetFile = (file) => {
    setFileError('');
    if (!file) return;

    // Accepted types: pdf, jpg, jpeg, png
    const validTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
    const validExtensions = ['.pdf', '.jpg', '.jpeg', '.png'];
    const hasValidExt = validExtensions.some(ext => file.name.toLowerCase().endsWith(ext));

    if (!validTypes.includes(file.type) && !hasValidExt) {
      setFileError('Invalid format. Please upload a PDF, JPG, or PNG document.');
      return;
    }

    // 5MB max size
    const maxSizeBytes = 5 * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      setFileError('File exceeds 5MB limit. Please compress or choose a smaller file.');
      return;
    }

    setSelectedFile(file);
    if (file.type.startsWith('image/')) {
      const url = URL.createObjectURL(file);
      setFilePreviewUrl(url);
    } else {
      setFilePreviewUrl(null);
    }
  };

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
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const removeFile = () => {
    setSelectedFile(null);
    if (filePreviewUrl) {
      URL.revokeObjectURL(filePreviewUrl);
      setFilePreviewUrl(null);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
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
      setFileError('Please select or drag-and-drop a prescription image or PDF.');
      return;
    }
    if (!patientName.trim()) {
      alert('Please enter patient full name.');
      return;
    }
    if (!patientPhone.trim()) {
      alert('Please enter a reachable patient contact number.');
      return;
    }

    setIsSubmitting(true);
    setUploadProgress(15);

    const interval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 90) {
          clearInterval(interval);
          return 100;
        }
        return prev + 25;
      });
    }, 150);

    setTimeout(() => {
      clearInterval(interval);
      const rx = addPrescription({
        patientName,
        patientPhone,
        patientAge,
        doctorName: doctorName || 'Registered Medical Practitioner',
        fileName: selectedFile.name,
        fileSize: formatFileSize(selectedFile.size),
        notes: clinicalNotes,
        status: 'VERIFIED_READY'
      });
      if (selectedRxMedicine?.medicine) {
        addToCart(selectedRxMedicine.medicine, selectedRxMedicine.quantity || 1);
      }
      setSubmittedRx(rx);
      setIsSubmitting(false);
    }, 1000);
  };

  const handleResetAndClose = () => {
    setIsUploadModalOpen(false);
    setSelectedRxMedicine(null);
    removeFile();
    setPatientName('');
    setPatientPhone('');
    setPatientAge('');
    setDoctorName('');
    setClinicalNotes('');
    setSubmittedRx(null);
    setIsSubmitting(false);
    setUploadProgress(0);
    setFileError('');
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
          aria-label="Close prescription modal"
        >
          &times;
        </button>

        {!submittedRx ? (
          <>
            {/* Header */}
            <div className="flex items-center gap-3.5 mb-5">
              <div className="w-12 h-12 rounded-2xl bg-[#E8F4FF] border border-[#93D2FD] text-[#107AC8] flex items-center justify-center font-bold text-xl shadow-soft">
                Rx
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                  {activeTab === 'active'
                    ? 'Your Clinical Prescriptions'
                    : selectedRxMedicine?.medicine
                    ? 'Prescription Verification Required'
                    : "Upload Doctor's Prescription"}
                </h2>
                <p className="text-xs text-slate-500 font-medium">
                  {activeTab === 'active'
                    ? 'Verified prescriptions eligible for dispensing and checkout'
                    : 'Encrypted submission for clinical review by our licensed pharmacists'}
                </p>
              </div>
            </div>

            {selectedRxMedicine?.medicine && (
              <div className="mb-5 p-3.5 rounded-2xl bg-[#F4F9FF] border border-[#CBE7FE] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={selectedRxMedicine.medicine.image}
                    alt={selectedRxMedicine.medicine.name}
                    onError={(e) => {
                      e.currentTarget.src = '/images/medicines/generic-medicine.png';
                    }}
                    className="w-12 h-12 rounded-xl bg-white border border-[#E5ECF4] p-1.5 object-contain shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold">
                        Rx Only
                      </span>
                      <span className="text-[11px] text-slate-500 font-medium truncate">
                        {selectedRxMedicine.medicine.genericName}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm font-extrabold text-[#202C39] truncate mt-0.5">
                      {selectedRxMedicine.medicine.name}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-xs font-extrabold text-[#202C39] font-mono block">
                    {formatLkr(selectedRxMedicine.medicine.price)}
                  </span>
                  <span className="text-[11px] text-[#107AC8] font-semibold">
                    Qty: {selectedRxMedicine.quantity || 1}
                  </span>
                </div>
              </div>
            )}

            {/* Navigation Tabs */}
            <div className="flex border-b border-slate-200 mb-5 text-xs font-bold">
              <button
                type="button"
                onClick={() => setActiveTab('upload')}
                className={`pb-2.5 px-4 border-b-2 transition-colors cursor-pointer ${
                  activeTab === 'upload'
                    ? 'border-teal-700 text-teal-800'
                    : 'border-transparent text-slate-400 hover:text-slate-700'
                }`}
              >
                + Upload New Prescription
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('active')}
                className={`pb-2.5 px-4 border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'active'
                    ? 'border-teal-700 text-teal-800'
                    : 'border-transparent text-slate-400 hover:text-slate-700'
                }`}
              >
                <span>Active Prescriptions</span>
                <span className="w-5 h-5 rounded-full bg-teal-100 text-teal-900 flex items-center justify-center text-[10px] font-bold">
                  {uploadedPrescriptions.length}
                </span>
              </button>
            </div>

            {activeTab === 'active' ? (
              /* ACTIVE PRESCRIPTIONS LIST TAB */
              <div className="space-y-4 max-h-[460px] overflow-y-auto pr-1">
                {uploadedPrescriptions.length > 0 ? (
                  uploadedPrescriptions.map((rx) => {
                    const isVerified = rx.status === 'VERIFIED_READY' || rx.status === 'VERIFIED';
                    const isRejected = rx.status === 'REJECTED';

                    return (
                      <div
                        key={rx.id}
                        className={`p-4 rounded-2xl border transition-all ${
                          isVerified
                            ? 'bg-emerald-50/50 border-emerald-200/90'
                            : isRejected
                            ? 'bg-rose-50/50 border-rose-200'
                            : 'bg-amber-50/50 border-amber-200'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-black text-slate-900 bg-white px-2.5 py-1 rounded-md border border-slate-200 shadow-2xs">
                              {rx.id}
                            </span>
                            <span className="text-xs text-slate-500 font-medium">
                              {rx.date} &bull; {rx.timestamp}
                            </span>
                          </div>

                          {isVerified ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-[11px] font-extrabold flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                              Verified &amp; Ready
                            </span>
                          ) : isRejected ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-300 text-[11px] font-extrabold flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-600"></span>
                              Rejected
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 text-[11px] font-extrabold flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-600 animate-pulse"></span>
                              Under Pharmacist Review
                            </span>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700 mb-2.5">
                          <div>
                            <span className="text-slate-400">Patient:</span>{' '}
                            <strong>{rx.patientName || 'Alice Customer'}</strong> {rx.patientAge ? `(${rx.patientAge} yrs)` : ''}
                          </div>
                          <div>
                            <span className="text-slate-400">Doctor:</span>{' '}
                            <strong>{rx.doctorName || 'Dr. Gregory House, MD'}</strong>
                          </div>
                          <div className="sm:col-span-2">
                            <span className="text-slate-400">Document:</span>{' '}
                            <span className="font-mono text-[11px] text-teal-800 font-semibold">{rx.fileName}</span>{' '}
                            <span className="text-slate-400">({rx.fileSize || '1.2 MB'})</span>
                          </div>
                        </div>

                        {rx.notes && (
                          <div className="p-2.5 bg-white/80 rounded-xl text-xs text-slate-600 border border-slate-200/60 mb-3">
                            <strong className="text-slate-800">Dosing/Pharmacist Instructions:</strong>{' '}
                            {rx.notes}
                          </div>
                        )}

                        {/* Status Message and Next Actions */}
                        {isVerified ? (
                          <div className="p-2.5 rounded-xl bg-emerald-100/60 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between gap-2">
                            <span>
                              <strong>Next Action:</strong>{' '}
                              {selectedRxMedicine?.medicine
                                ? `Use this verified prescription to authorize ${selectedRxMedicine.medicine.name}.`
                                : 'Prescribed items are cleared for dispensing. You may now complete checkout.'}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                if (selectedRxMedicine?.medicine) {
                                  addToCart(
                                    selectedRxMedicine.medicine,
                                    selectedRxMedicine.quantity || 1
                                  );
                                }
                                handleResetAndClose();
                              }}
                              className="shrink-0 px-3 py-1.5 rounded-lg bg-emerald-700 text-white font-bold text-[11px] shadow-2xs hover:bg-emerald-800 cursor-pointer"
                            >
                              {selectedRxMedicine?.medicine ? 'Authorize & Add to Cart →' : 'Ready →'}
                            </button>
                          </div>
                        ) : isRejected ? (
                          <div className="p-2.5 rounded-xl bg-rose-100/60 border border-rose-200 text-xs text-rose-900">
                            <strong>Rejection Note:</strong> {rx.rejectionReason || 'Prescription image is blurry or illegible. Please re-upload a high-resolution photo.'}
                            <div className="mt-1.5">
                              <button
                                type="button"
                                onClick={() => setActiveTab('upload')}
                                className="font-bold underline text-rose-800 hover:text-rose-950 cursor-pointer"
                              >
                                Click here to re-upload with a clear scan &rarr;
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="p-2.5 rounded-xl bg-amber-100/60 border border-amber-200 text-xs text-amber-900">
                            <strong>In Review:</strong> Pharmacist is currently checking stock and clinical dosage. Estimated wait: ~10 minutes.
                          </div>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-10 bg-slate-50 rounded-2xl border border-slate-200">
                    <p className="text-xs text-slate-500 mb-3">No prescriptions uploaded yet.</p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('upload')}
                      className="px-4 py-2 rounded-xl bg-teal-700 text-white font-bold text-xs"
                    >
                      Upload Your First Prescription
                    </button>
                  </div>
                )}
              </div>
            ) : (
              /* UPLOAD NEW PRESCRIPTION FORM TAB */
              <form onSubmit={handleSubmit} className="space-y-4">
                
                {/* Drag and Drop Zone */}
                <div
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                  className={`relative p-5 border-2 border-dashed rounded-2xl text-center transition-all ${
                    dragActive
                      ? 'border-teal-600 bg-teal-50/70'
                      : selectedFile
                      ? 'border-emerald-400 bg-emerald-50/40'
                      : 'border-slate-300 hover:border-teal-400 bg-slate-50/60'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    id="prescription-file-input"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={handleFileChange}
                    className="hidden"
                  />

                  {selectedFile ? (
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        {filePreviewUrl ? (
                          <img
                            src={filePreviewUrl}
                            alt="Preview"
                            className="w-14 h-14 object-cover rounded-xl border border-slate-200 shadow-2xs"
                          />
                        ) : (
                          <div className="w-14 h-14 rounded-xl bg-teal-100 text-teal-800 flex items-center justify-center font-bold text-xs">
                            PDF
                          </div>
                        )}
                        <div className="text-left">
                          <p className="text-xs font-bold text-slate-900 truncate max-w-xs">
                            {selectedFile.name}
                          </p>
                          <p className="text-[11px] text-slate-500 font-medium">
                            {formatFileSize(selectedFile.size)} &bull; Ready for submission
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={removeFile}
                        className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold border border-rose-200 transition-colors cursor-pointer"
                      >
                        Remove &times;
                      </button>
                    </div>
                  ) : (
                    <div className="py-3">
                      <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center mx-auto mb-2 text-xl font-bold">
                        <svg className="w-6 h-6 text-teal-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                          <polyline points="17 8 12 3 7 8" />
                          <line x1="12" y1="3" x2="12" y2="15" />
                        </svg>
                      </div>
                      <p className="text-xs font-bold text-slate-800 mb-1">
                        Drag and drop prescription document here, or{' '}
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="text-teal-700 hover:text-teal-900 underline font-bold cursor-pointer"
                        >
                          browse files
                        </button>
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Accepted formats: <strong>PDF, JPG, PNG</strong> (Max file size: <strong>5MB</strong>)
                      </p>
                    </div>
                  )}

                  {fileError && (
                    <p className="mt-2 text-xs font-bold text-rose-600 bg-rose-50 p-2 rounded-lg border border-rose-200">
                      {fileError}
                    </p>
                  )}
                </div>

                {/* Patient Information Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Patient Full Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      placeholder="e.g. Kasun Perera"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500 bg-white"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Contact Phone <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      value={patientPhone}
                      onChange={(e) => setPatientPhone(e.target.value)}
                      placeholder="e.g. 077 123 4567"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500 bg-white"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Patient Age (Optional)
                    </label>
                    <input
                      type="number"
                      value={patientAge}
                      onChange={(e) => setPatientAge(e.target.value)}
                      placeholder="e.g. 34"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500 bg-white"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Doctor / Clinic Name (Optional)
                    </label>
                    <input
                      type="text"
                      value={doctorName}
                      onChange={(e) => setDoctorName(e.target.value)}
                      placeholder="e.g. Dr. H. Silva (Colombo Clinic)"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-teal-500 bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1 text-xs">
                    Patient Notes or Specific Medication Requests
                  </label>
                  <textarea
                    rows={2}
                    value={clinicalNotes}
                    onChange={(e) => setClinicalNotes(e.target.value)}
                    placeholder="Specify brand preferences, allergic history, or generic alternatives..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-900 text-xs focus:outline-hidden focus:ring-2 focus:ring-teal-500 bg-white"
                  />
                </div>

                {/* Progress bar during submission */}
                {isSubmitting && (
                  <div className="pt-2">
                    <div className="flex justify-between text-xs font-semibold text-teal-900 mb-1">
                      <span>Encrypting &amp; Transmitting Prescription...</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-teal-600 h-full transition-all duration-200 ease-out"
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
                    className={`px-6 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-soft transition-all cursor-pointer ${
                      isSubmitting || !selectedFile
                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        : 'bg-teal-700 hover:bg-teal-800 text-white active:scale-98'
                    }`}
                  >
                    {isSubmitting ? (
                      <>
                        <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                        <span>Transmitting...</span>
                      </>
                    ) : (
                      <>
                        <span>Submit Prescription</span>
                        <span>&rarr;</span>
                      </>
                    )}
                  </button>
                </div>

              </form>
            )}
          </>
        ) : (
          /* Confirmation Success State */
          <div className="text-center py-6">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-3xl mx-auto mb-4 animate-in zoom-in-50 duration-300">
              &#10003;
            </div>

            <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold uppercase tracking-wider inline-block mb-2">
              Prescription Successfully Queued
            </span>

            <h3 className="text-2xl font-black text-slate-900 mb-1">
              Prescription Ref: {submittedRx.id}
            </h3>

            <p className="text-xs text-slate-600 max-w-md mx-auto mb-6">
              Thank you, <strong>{submittedRx.patientName}</strong>. Your prescription file has been safely uploaded and assigned for clinical review.
            </p>

            <div className="bg-slate-50 rounded-2xl p-4 max-w-md mx-auto text-left text-xs border border-slate-200 mb-6 space-y-2">
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Document:</span>
                <span className="font-semibold text-slate-800">{submittedRx.fileName} ({submittedRx.fileSize})</span>
              </div>
              <div className="flex justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Patient Phone:</span>
                <span className="font-semibold text-slate-800">{submittedRx.patientPhone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Clinical Review:</span>
                <span className="font-bold text-teal-800 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  Pharmacist Assigned
                </span>
              </div>
            </div>

            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={handleResetAndClose}
                className="px-6 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs shadow-soft transition-all cursor-pointer"
              >
                Done &amp; Return to Store
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
