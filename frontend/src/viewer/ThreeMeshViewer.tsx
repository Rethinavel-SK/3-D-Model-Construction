import React, { useRef, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid, GizmoHelper, GizmoViewport, Html, Line } from '@react-three/drei';
import * as THREE from 'three';
import { useReconStore } from '../store/useReconStore';
import { RotateCcw, Box, Eye, EyeOff, Download, Layers } from 'lucide-react';

interface MeshPieceProps {
  positions: number[];
  normals: number[];
  indices: number[];
  color: string;
  wireframe: boolean;
  name: string;
  uncertaintyColors?: number[] | null;
  opacity?: number;
}

const MeshPiece: React.FC<MeshPieceProps> = ({
  positions,
  normals,
  indices,
  color,
  wireframe,
  uncertaintyColors,
  opacity = 1.0,
}) => {
  const hasVertexColors = Boolean(
    uncertaintyColors && uncertaintyColors.length === positions.length
  );

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    if (normals && normals.length === positions.length) {
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    } else {
      geo.computeVertexNormals();
    }
    if (uncertaintyColors && uncertaintyColors.length === positions.length) {
      geo.setAttribute('color', new THREE.Float32BufferAttribute(uncertaintyColors, 3));
    }
    geo.setIndex(indices);
    return geo;
  }, [positions, normals, indices, uncertaintyColors]);

  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial
        color={hasVertexColors ? '#ffffff' : color}
        vertexColors={hasVertexColors}
        roughness={0.35}
        metalness={0.15}
        wireframe={wireframe}
        transparent={opacity < 1.0}
        opacity={opacity}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
};

export const ThreeMeshViewer: React.FC = () => {
  const {
    meshResponse,
    visibleStructures,
    wireframeMode,
    showAxes,
    showScale,
    studyId,
    showUncertaintyOverlay,
    uncertaintyMeshData,
    landmarkResult,
    showLandmarks,
    showMeasurements,
    visibleLandmarks,
    visibleMeasurements,
    toggleStructureVisibility,
    toggleWireframe,
    toggleAxes,
    toggleScale,
  } = useReconStore();

  const controlsRef = useRef<any>(null);

  const resetCamera = () => {
    if (controlsRef.current) {
      controlsRef.current.reset();
    }
  };

  const threejsData = meshResponse?.threejs_data;
  const hasMeshes = threejsData && Object.keys(threejsData).length > 0;

  // Deterministic vertical offset so bottom of knee sits cleanly above Grid at y=-50
  // and landmarks stay strictly locked to bone meshes when toggling visibility
  const modelYOffset = useMemo(() => {
    if (!threejsData) return 0;
    let minY = Infinity;
    Object.values(threejsData).forEach((d) => {
      for (let i = 1; i < d.positions.length; i += 3) {
        if (d.positions[i] < minY) minY = d.positions[i];
      }
    });
    return Number.isFinite(minY) ? -minY - 35 : 0;
  }, [threejsData]);

  const uncertaintyActiveOnMesh = Boolean(
    showUncertaintyOverlay && uncertaintyMeshData?.available
  );

  // Aggregate statistics
  const totalVerts = useMemo(() => {
    if (!meshResponse?.meshes) return 0;
    return Object.values(meshResponse.meshes).reduce((acc, m) => acc + m.vertex_count, 0);
  }, [meshResponse]);

  const totalFaces = useMemo(() => {
    if (!meshResponse?.meshes) return 0;
    return Object.values(meshResponse.meshes).reduce((acc, m) => acc + m.face_count, 0);
  }, [meshResponse]);

  return (
    <div className="relative w-full h-full bg-[#080C14] flex flex-col overflow-hidden rounded-xl border border-slate-800 shadow-2xl">
      {/* 3D Viewer Toolbar */}
      <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        {/* Structure visibility pills */}
        <div className="flex items-center gap-2 pointer-events-auto bg-slate-900/85 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-700/80 shadow-md">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-cyan-400" /> Anatomy:
          </span>
          {threejsData &&
            Object.entries(threejsData).map(([key, data]) => {
              const isVisible = visibleStructures[key] !== false;
              return (
                <button
                  key={key}
                  onClick={() => toggleStructureVisibility(key)}
                  className={`text-xs px-2.5 py-1 rounded-md font-medium transition-all flex items-center gap-1.5 border ${
                    isVisible
                      ? 'bg-slate-800 text-slate-100 border-slate-600 shadow-sm'
                      : 'bg-slate-950/60 text-slate-500 border-transparent hover:text-slate-400'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full inline-block"
                    style={{ backgroundColor: isVisible ? data.color : '#64748B' }}
                  />
                  {data.name}
                  {isVisible ? <Eye className="w-3 h-3 text-slate-400" /> : <EyeOff className="w-3 h-3" />}
                </button>
              );
            })}
        </div>

        {/* Viewport controls */}
        <div className="flex items-center gap-1.5 pointer-events-auto bg-slate-900/85 backdrop-blur-md p-1 rounded-lg border border-slate-700/80 shadow-md">
          <button
            onClick={resetCamera}
            title="Reset Camera View"
            className="p-1.5 text-slate-300 hover:text-cyan-400 hover:bg-slate-800 rounded-md transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            onClick={toggleWireframe}
            title="Toggle Wireframe Mode"
            className={`p-1.5 rounded-md transition-colors ${
              wireframeMode ? 'bg-cyan-500/20 text-cyan-400' : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Box className="w-4 h-4" />
          </button>
          <button
            onClick={toggleAxes}
            title="Toggle Coordinate Axes"
            className={`px-2 py-1 text-xs font-mono font-medium rounded-md transition-colors ${
              showAxes ? 'bg-cyan-500/20 text-cyan-400' : 'text-slate-400 hover:bg-slate-800'
            }`}
          >
            XYZ
          </button>
        </div>
      </div>

      {/* 3D Canvas or Empty State */}
      <div className="w-full h-full">
        {hasMeshes ? (
          <Canvas
            camera={{ position: [0, 80, 220], fov: 45 }}
            className="w-full h-full cursor-grab active:cursor-grabbing"
            gl={{ antialias: true, alpha: false }}
          >
            <color attach="background" args={['#070B12']} />
            <ambientLight intensity={0.65} />
            <directionalLight position={[100, 150, 100]} intensity={1.1} castShadow />
            <directionalLight position={[-100, -80, -100]} intensity={0.4} color="#60A5FA" />
            <pointLight position={[0, 0, 100]} intensity={0.5} />

            <group position={[0, modelYOffset, 0]}>
              {Object.entries(threejsData).map(([key, data]) => {
                if (visibleStructures[key] === false) return null;
                const uncColors = uncertaintyActiveOnMesh
                  ? uncertaintyMeshData?.structures?.[key]?.vertex_colors || null
                  : null;
                return (
                  <MeshPiece
                    key={key}
                    name={data.name}
                    positions={data.positions}
                    normals={data.normals}
                    indices={data.indices}
                    color={data.color}
                    wireframe={wireframeMode}
                    uncertaintyColors={uncColors}
                    opacity={showLandmarks && landmarkResult ? 0.85 : 1.0}
                  />
                );
              })}

              {/* 3D Anatomical Landmarks synchronized in physical viewer space */}
              {showLandmarks &&
                landmarkResult?.landmarks.map((lm) => {
                  if (visibleLandmarks[lm.id] === false) return null;
                  const lmColor =
                    lm.structure === 'femur'
                      ? '#38BDF8'
                      : lm.structure === 'tibia'
                      ? '#34D399'
                      : '#F59E0B';
                  return (
                    <group key={lm.id} position={lm.viewer_coords}>
                      <mesh>
                        <sphereGeometry args={[2.6, 16, 16]} />
                        <meshStandardMaterial
                          color={lmColor}
                          emissive={lmColor}
                          emissiveIntensity={0.6}
                        />
                      </mesh>
                      <Html distanceFactor={160} position={[0, 4, 0]} center>
                        <div className="px-1.5 py-0.5 rounded bg-slate-950/90 border border-slate-700/80 text-[9px] font-mono text-slate-100 whitespace-nowrap shadow pointer-events-none">
                          {lm.name}
                        </div>
                      </Html>
                    </group>
                  );
                })}

              {/* 3D Measurement Lines */}
              {showMeasurements &&
                landmarkResult?.measurements.map((m) => {
                  if (visibleMeasurements[m.id] === false || !m.line_segments_viewer?.length) {
                    return null;
                  }
                  return m.line_segments_viewer.map((seg, idx) => {
                    if (seg.length !== 2) return null;
                    const p1 = seg[0] as [number, number, number];
                    const p2 = seg[1] as [number, number, number];
                    const mid: [number, number, number] = [
                      (p1[0] + p2[0]) / 2,
                      (p1[1] + p2[1]) / 2,
                      (p1[2] + p2[2]) / 2,
                    ];
                    return (
                      <group key={`${m.id}-${idx}`}>
                        <Line
                          points={[p1, p2]}
                          color="#FBBF24"
                          lineWidth={2}
                          dashed
                          dashSize={2}
                          gapSize={1}
                        />
                        <Html distanceFactor={160} position={mid} center>
                          <div className="px-1.5 py-0.5 rounded bg-amber-950/95 border border-amber-500/60 text-[9px] font-mono font-bold text-amber-300 whitespace-nowrap shadow pointer-events-none">
                            {m.value} {m.unit}
                          </div>
                        </Html>
                      </group>
                    );
                  });
                })}
            </group>

            {showScale && (
              <Grid
                position={[0, -50, 0]}
                args={[200, 200]}
                cellSize={10}
                cellThickness={0.6}
                cellColor="#1E293B"
                sectionSize={50}
                sectionThickness={1.2}
                sectionColor="#334155"
                fadeDistance={300}
              />
            )}

            {showAxes && (
              <GizmoHelper alignment="bottom-right" margin={[60, 60]}>
                <GizmoViewport axisColors={['#EF4444', '#10B981', '#3B82F6']} labelColor="#F8FAFC" />
              </GizmoHelper>
            )}

            <OrbitControls
              ref={controlsRef}
              makeDefault
              enableDamping
              dampingFactor={0.08}
              minDistance={30}
              maxDistance={600}
            />
          </Canvas>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-slate-500 p-8 text-center bg-[#070B12]">
            <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center mb-4 text-cyan-400">
              <Box className="w-8 h-8 opacity-60" />
            </div>
            <h4 className="text-base font-semibold text-slate-300 mb-1">3D Viewport Ready</h4>
            <p className="text-xs text-slate-500 max-w-sm mb-4">
              Upload a DICOM series and click <span className="text-cyan-400 font-medium">Reconstruct 3D Model</span> to extract anatomical bone surfaces.
            </p>
          </div>
        )}
      </div>

      {/* Bottom Info & Download Bar */}
      {hasMeshes && (
        <div className="absolute bottom-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-3 pointer-events-none">
          {/* Mesh stats badge */}
          <div className="bg-slate-900/85 backdrop-blur-md px-3.5 py-1.5 rounded-lg border border-slate-700/80 text-xs text-slate-400 flex items-center gap-3 shadow-md pointer-events-auto">
            <span>
              Vertices: <strong className="text-slate-200">{totalVerts.toLocaleString()}</strong>
            </span>
            <span className="text-slate-700">•</span>
            <span>
              Faces: <strong className="text-slate-200">{totalFaces.toLocaleString()}</strong>
            </span>
            <span className="text-slate-700">•</span>
            <span className="text-emerald-400 font-medium">Watertight Isosurface</span>
          </div>

          {/* Export buttons */}
          {studyId && (
            <div className="flex items-center gap-2 pointer-events-auto">
              <a
                href={`/api/reconstruction/${studyId}/mesh/femur?format=obj`}
                download
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-medium text-slate-200 rounded-lg shadow-sm transition-all"
              >
                <Download className="w-3.5 h-3.5 text-cyan-400" /> Export Femur (OBJ)
              </a>
              <a
                href={`/api/reconstruction/${studyId}/mesh/tibia?format=stl`}
                download
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-xs font-medium text-white rounded-lg shadow-sm transition-all"
              >
                <Download className="w-3.5 h-3.5" /> Export Tibia (STL)
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
