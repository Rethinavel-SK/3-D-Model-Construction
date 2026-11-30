import React from 'react';
import { 
  FileStack, 
  Box, 
  Cpu, 
  Sparkles, 
  Eye, 
  Download, 
  ShieldCheck, 
  CheckCircle2,
  ArrowRight
} from 'lucide-react';
import { useReconStore } from '../../store/useReconStore';

export const MedicalPipelineShowcase: React.FC = () => {
  const { setActiveTab } = useReconStore();

  const PIPELINE_CARDS = [
    {
      step: "01",
      title: "Physical DICOM Ingestion & Validation",
      desc: "Robust parsing via SimpleITK and pydicom. Rather than relying on simple file names, slices are strictly sorted along the normal vector calculated from ImageOrientationPatient and ImagePositionPatient.",
      badge: "Spatial Order Guaranteed",
      image: "https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=800&q=80",
      stats: ["Anisotropic Voxel Preserved", "Multi-Series Disambiguation", "HU Rescale Slope/Intercept"]
    },
    {
      step: "02",
      title: "3D Voxel Grid & Multi-Planar Slicing",
      desc: "Constructs a dense 3D tensor preserving millimeter physical origin, direction cosines, and calibrated Hounsfield Units (-1000 air to +1500 cortical bone). Supports instant Axial, Coronal, and Sagittal slicing.",
      badge: "Orthogonal Projections",
      image: "https://images.unsplash.com/photo-1530497610245-94d3c16cda28?auto=format&fit=crop&w=800&q=80",
      stats: ["Bone & Soft-Tissue Window/Level", "Interactive HU Colormap", "Zero Silent Slices Discarded"]
    },
    {
      step: "03",
      title: "AI & Classical Bone Segmentation",
      desc: "Isolates the distal femur and proximal tibia. Offers both an automated morphological heuristic pipeline and a MONAI/PyTorch 3D UNet deep learning interface with clear provenance labeling.",
      badge: "Femur & Tibia Split",
      image: "https://images.unsplash.com/photo-1507413245164-6160d8298b31?auto=format&fit=crop&w=800&q=80",
      stats: ["Morphological Joint Gap Separation", "PyTorch MONAI UNet Ready", "Transparent AI Disclaimers"]
    },
    {
      step: "04",
      title: "Marching Cubes & Watertight 3D Mesh",
      desc: "Extracts zero-crossing isosurfaces via Lewiner Marching Cubes, applies volume-preserving Laplacian smoothing, and generates ready-to-print binary STL and Wavefront OBJ 3D models.",
      badge: "Interactive Three.js Viewport",
      image: "https://images.unsplash.com/photo-1581093458791-9f3c3250a8b0?auto=format&fit=crop&w=800&q=80",
      stats: ["Separate Femur/Tibia Surface IDs", "Physical Millimeter Scale", "Wireframe & Orbit Controls"]
    }
  ];

  return (
    <section id="pipeline" className="py-24 bg-slate-900/60 border-t border-slate-800 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        
        {/* Section Heading */}
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-cyan-400 text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            End-To-End Engineering Pipeline
          </div>
          
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight">
            From 2D DICOM Slices to Watertight 3D Anatomy
          </h2>
          
          <p className="text-slate-400 text-base sm:text-lg">
            A fully functional medical imaging software architecture adhering strictly to spatial coordinate transformations, anatomical physics, and automated quality auditing.
          </p>
        </div>

        {/* 4 Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {PIPELINE_CARDS.map((card, idx) => (
            <div 
              key={idx}
              className="rounded-2xl bg-slate-950 border border-slate-800 hover:border-cyan-500/50 p-5 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-cyan-500/10 group"
            >
              {/* Image banner */}
              <div className="relative h-40 -mx-5 -mt-5 mb-5 overflow-hidden bg-slate-900 rounded-t-xl">
                <img 
                  src={card.image} 
                  alt={card.title} 
                  className="w-full h-full object-cover opacity-60 group-hover:opacity-85 group-hover:scale-105 transition-all duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />
                
                <span className="absolute top-3 right-3 text-[10px] font-bold uppercase tracking-wider bg-slate-900/90 border border-slate-700/80 text-cyan-400 px-2 py-0.5 rounded-full">
                  {card.badge}
                </span>

                <span className="absolute bottom-3 left-4 text-2xl font-black text-white/90 font-mono">
                  {card.step}
                </span>
              </div>

              {/* Text content */}
              <div className="space-y-3 flex-1">
                <h3 className="text-base font-bold text-white group-hover:text-cyan-400 transition-colors">
                  {card.title}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {card.desc}
                </p>

                <ul className="space-y-1.5 pt-3 border-t border-slate-900">
                  {card.stats.map((st, i) => (
                    <li key={i} className="flex items-center gap-2 text-[11px] text-slate-300">
                      <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span>{st}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Card footer */}
              <div className="pt-4 mt-4 border-t border-slate-900/90">
                <button
                  onClick={() => setActiveTab('workspace')}
                  className="w-full py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <span>Launch in 3D Workspace</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

            </div>
          ))}
        </div>

      </div>
    </section>
  );
};
