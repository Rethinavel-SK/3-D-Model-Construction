import React from 'react';
import { useReconStore } from './store/useReconStore';
import { BlueRidgeMedicalNavbar } from './components/blueridge/BlueRidgeMedicalNavbar';
import { DashboardPage } from './pages/DashboardPage';
import { UploadPage } from './pages/UploadPage';
import { WorkspacePage } from './pages/WorkspacePage';
import { MedicalFooter } from './components/blueridge/MedicalFooter';
import { api } from './services/api';

export function App() {
  const { activeTab, setActiveTab, setStudy, setVolumeMetadata, setLoading, setError, isLoading } = useReconStore();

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
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-black">
      {/* 1. Medical BlueRidge Navbar */}
      <BlueRidgeMedicalNavbar onLaunchDemo={handleLaunchDemo} />

      {/* 2. Main Page Views */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {activeTab === 'dashboard' && <DashboardPage />}
        {activeTab === 'upload' && <UploadPage />}
        {activeTab === 'workspace' && <WorkspacePage />}
      </main>

      {/* 3. Medical BlueRidge Footer (rendered when not in full-screen workspace mode) */}
      {activeTab !== 'workspace' && <MedicalFooter />}
    </div>
  );
}

export default App;
