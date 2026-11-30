import React, { useState } from 'react';
import { useReconStore } from '../store/useReconStore';
import { api } from '../services/api';
import { 
  Upload, 
  FileUp, 
  CheckCircle2, 
  AlertCircle, 
  Sparkles, 
  Layers, 
  ArrowRight,
  ShieldCheck,
  FileText,
  Clock,
  HardDrive
} from 'lucide-react';

export const UploadPage: React.FC = () => {
  const { 
    setStudy, 
    setVolumeMetadata, 
    setActiveTab, 
    setLoading, 
    setError, 
    isLoading,
    studyId 
  } = useReconStore();

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<string>('');

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setSelectedFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleUploadAndReconstruct = async () => {
    if (!selectedFile) return;

    setLoading(true, 'Uploading and validating DICOM package...');
    setUploadProgress(20);
    setStatusMessage('Uploading DICOM archive to local secure buffer...');

    try {
      // 1. Upload scan
      const resp = await api.uploadDicomFiles([selectedFile]);
      setUploadProgress(60);
      setStatusMessage('Ingesting spatial slice metadata and checking series continuity...');
      setStudy(resp.study_id, resp.series_list);

      // 2. Reconstruct 3D Volume automatically
      setUploadProgress(85);
      setStatusMessage('Constructing calibrated 3D voxel volume and multi-planar planes...');
      const volMeta = await api.createVolume(resp.study_id);
      setVolumeMetadata(volMeta);

      setUploadProgress(100);
      setStatusMessage('Reconstruction prepared! Redirecting to 3D Workspace...');
      setTimeout(() => {
        setActiveTab('workspace');
      }, 500);

    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to process DICOM upload.');
      setStatusMessage('');
      setUploadProgress(0);
    } finally {
      setLoading(false);
    }
  };

  const handleLaunchDemo = async () => {
    setLoading(true, 'Synthesizing verified Knee CT test series...');
    try {
      const resp = await api.createSyntheticDemoScan();
      setStudy(resp.study_id, resp.series_list);
      const volMeta = await api.createVolume(resp.study_id);
      setVolumeMetadata(volMeta);
      setActiveTab('workspace');
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Demo generation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 sm:p-10 max-w-6xl mx-auto space-y-10">
      
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-cyan-400 text-xs font-semibold uppercase tracking-wider">
          <Upload className="w-3.5 h-3.5" />
          Clinical DICOM Ingestion
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          Upload Patient Knee CT DICOM Series
        </h1>
        <p className="text-sm text-slate-400 leading-relaxed">
          Select or drop a ZIP archive containing axial knee CT slices (.dcm format). 
          Our pipeline automatically validates physical spatial geometry, orientation, and voxel spacing.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Upload Dropzone */}
        <div className="lg:col-span-7 space-y-6">
          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleFileDrop}
            className={`relative rounded-2xl border-2 border-dashed p-10 text-center transition-all duration-200 cursor-pointer ${
              dragOver 
                ? 'border-cyan-400 bg-cyan-950/20' 
                : 'border-slate-800 bg-slate-900/40 hover:border-slate-700'
            }`}
          >
            <input
              type="file"
              accept=".zip,.dcm"
              onChange={handleFileInput}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />

            <div className="w-16 h-16 rounded-2xl bg-slate-800/80 border border-slate-700/80 flex items-center justify-center mx-auto text-cyan-400 mb-4 shadow-inner">
              <FileUp className="w-8 h-8" />
            </div>

            <h3 className="text-base font-bold text-white mb-1">
              Drag & Drop DICOM ZIP Archive
            </h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto mb-4">
              Supports .zip archives containing raw .dcm CT slice files. Maximum recommended package size: 500 MB.
            </p>

            <span className="inline-flex items-center px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-md shadow-blue-600/30">
              Browse Local Files
            </span>
          </div>

          {/* Selected File Card */}
          {selectedFile && (
            <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <FileText className="w-6 h-6 text-cyan-400" />
                <div>
                  <h4 className="text-xs font-bold text-white">{selectedFile.name}</h4>
                  <p className="text-[11px] text-slate-400">
                    {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                  </p>
                </div>
              </div>

              <button
                onClick={handleUploadAndReconstruct}
                disabled={isLoading}
                className="px-5 py-2.5 rounded-lg text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 flex items-center gap-1.5 shadow"
              >
                <span>{isLoading ? 'Processing...' : 'Start Ingestion'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Upload Progress Bar */}
          {uploadProgress > 0 && (
            <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2">
              <div className="flex justify-between text-xs text-slate-300">
                <span>{statusMessage}</span>
                <span className="font-mono text-cyan-400">{uploadProgress}%</span>
              </div>
              <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Or instant demo button */}
          <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900 to-slate-900/60 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                No DICOM files on hand?
              </h4>
              <p className="text-xs text-slate-400 mt-0.5">
                Generate an anatomically calibrated synthetic knee CT scan with femur, tibia, and patella for immediate testing.
              </p>
            </div>

            <button
              onClick={handleLaunchDemo}
              disabled={isLoading}
              className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center gap-2 shrink-0 transition-colors"
            >
              <span>Launch Knee Demo Scan</span>
            </button>
          </div>

        </div>

        {/* Right Column: Ingestion Validation & Security Notice */}
        <div className="lg:col-span-5 space-y-6">
          
          <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-6 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              Automated Spatial Ingestion Checks
            </h3>

            <div className="space-y-3 text-xs text-slate-300">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-white">Spatial Normal Projection:</strong>
                  <p className="text-slate-400">Calculates normal slice vectors to order slices physically in 3D space, ignoring unreliable file names.</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-white">Pixel Calibration (HU):</strong>
                  <p className="text-slate-400">Extracts Rescale Slope and Rescale Intercept tags for absolute Hounsfield density verification.</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-white">Voxel Spacing (dx, dy, dz):</strong>
                  <p className="text-slate-400">Preserves true millimeter scale for surgical and anatomical fidelity.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-900/40 border border-slate-800 p-6 space-y-3 text-xs text-slate-400">
            <h4 className="font-bold text-white text-xs uppercase tracking-wider">Data Privacy & Local Storage</h4>
            <p className="leading-relaxed">
              All uploaded CT DICOM data is processed strictly locally inside temporary secure buffers. 
              No medical imagery is uploaded to external third-party cloud models or third-party servers.
            </p>
          </div>

        </div>

      </div>

    </div>
  );
};
