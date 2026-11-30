import React, { useState, useEffect } from 'react';
import { useReconStore } from '../store/useReconStore';
import { api } from '../services/api';
import { BlueRidgeMedicalHero } from '../components/blueridge/BlueRidgeMedicalHero';
import { MedicalPipelineShowcase } from '../components/blueridge/MedicalPipelineShowcase';
import { MedicalQualityAuditSection } from '../components/blueridge/MedicalQualityAuditSection';
import { 
  Upload, 
  Sparkles, 
  Layers, 
  ShieldAlert, 
  ArrowRight, 
  Database, 
  Cpu, 
  Box, 
  FileCheck2, 
  CheckCircle2, 
  Activity,
  HardDrive
} from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { setActiveTab, setStudy, setVolumeMetadata, setLoading, setError, isLoading, studyId } = useReconStore();
  const [backendHealth, setBackendHealth] = useState<string>('checking');
  const [aiModelInfo, setAiModelInfo] = useState<any>(null);

  useEffect(() => {
    api.checkBackendHealth()
      .then(() => setBackendHealth('connected'))
      .catch(() => setBackendHealth('disconnected'));

    api.getAiModelsInfo()
      .then((info) => setAiModelInfo(info))
      .catch(() => {});
  }, []);

  const handleLaunchDemo = async () => {
    setLoading(true, 'Synthesizing 3D Knee CT scan (Femur, Tibia, Patella)...');
    try {
      const resp = await api.createSyntheticDemoScan();
      setStudy(resp.study_id, resp.series_list);
      // Automatically construct volume
      const volMeta = await api.createVolume(resp.study_id);
      setVolumeMetadata(volMeta);
      setActiveTab('workspace');
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to initialize demo scan');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto">
      
      {/* 1. BlueRidge Tech Style Medical Hero */}
      <BlueRidgeMedicalHero 
        onLaunchDemo={handleLaunchDemo}
        isLoading={isLoading}
        studyId={studyId}
      />

      {/* 2. Technical System Telemetry Strip */}
      <section className="border-y border-slate-800/80 bg-slate-900/80 py-6 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
          
          <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="p-2 rounded-lg bg-blue-500/10 text-cyan-400">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] text-slate-400">DICOM Engine</div>
              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${backendHealth === 'connected' ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                {backendHealth === 'connected' ? 'FastAPI 0.115 / ITK Online' : 'Connecting Engine...'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] text-slate-400">AI Deep Learning</div>
              <div className="text-xs font-bold text-white">
                {aiModelInfo?.pytorch_available ? 'MONAI / PyTorch Ready' : 'Heuristic Mode Active'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
              <Box className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Surface Extractor</div>
              <div className="text-xs font-bold text-white">
                Lewiner Marching Cubes
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-950/70 border border-slate-800">
            <div className="p-2 rounded-lg bg-purple-500/10 text-purple-400">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Export Formats</div>
              <div className="text-xs font-bold text-white">
                Binary STL & Wavefront OBJ
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 3. Medical Reconstruction Pipeline Showcase */}
      <MedicalPipelineShowcase />

      {/* 4. Automated Technical Quality Audit & Verification */}
      <MedicalQualityAuditSection />

    </div>
  );
};
