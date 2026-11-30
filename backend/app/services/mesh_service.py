import os
import time
import struct
from typing import Dict, Any, List, Tuple, Optional
import numpy as np
from skimage import measure
from scipy import ndimage

from app.services.volume_service import VolumeService
from app.services.segmentation_service import SegmentationService
from app.schemas.reconstruction import MeshGenerationRequest, MeshResponse, MeshInfo

class MeshService:
    def __init__(
        self, 
        volume_service: VolumeService, 
        segmentation_service: SegmentationService,
        processed_dir: str = "data/processed"
    ):
        self.volume_service = volume_service
        self.segmentation_service = segmentation_service
        self.processed_dir = processed_dir
        self._mesh_cache: Dict[str, Dict[str, Any]] = {}

    def get_mesh_dir(self, study_id: str) -> str:
        d = os.path.join(self.processed_dir, study_id, "meshes")
        os.makedirs(d, exist_ok=True)
        return d

    def generate_meshes(
        self, 
        study_id: str, 
        request: MeshGenerationRequest
    ) -> MeshResponse:
        """
        Converts the 3D segmentation mask into high-quality surface meshes for
        Femur, Tibia, and other structures using Marching Cubes.
        """
        start_time = time.time()
        vol_data = self.volume_service.build_or_get_volume(study_id)
        spacing = vol_data["spacing"] # [dz, dy, dx] mm
        mask = self.segmentation_service.get_segmentation_mask(study_id)

        mesh_dir = self.get_mesh_dir(study_id)
        meshes_info: Dict[str, MeshInfo] = {}
        threejs_data: Dict[str, Any] = {}

        # Target structures to mesh
        structures = [
            ("femur", 1, "#38BDF8"),
            ("tibia", 2, "#34D399"),
            ("patella", 3, "#FBBF24")
        ]

        # Calculate global center for unified coordinate centering
        all_bone_voxels = np.argwhere(mask > 0)
        if len(all_bone_voxels) == 0:
            raise ValueError("Segmentation mask is empty; cannot generate 3D mesh.")

        # Voxel center in [z, y, x]
        center_voxel = np.mean(all_bone_voxels, axis=0)
        # Center in physical mm
        center_mm = np.array([
            center_voxel[2] * spacing[2], # X
            center_voxel[1] * spacing[1], # Y
            center_voxel[0] * spacing[0]  # Z
        ], dtype=float)

        for struct_name, label_id, color in structures:
            bin_mask = (mask == label_id)
            if np.sum(bin_mask) < 50:
                continue # Skip negligible or unsegmented structures

            # Slight padding to avoid open boundary cuts at edges
            padded_mask = np.pad(bin_mask, 1, mode='constant', constant_values=0)

            # Marching Cubes on binary mask (iso-surface at 0.5)
            # step_size balances resolution vs polygon count
            try:
                verts, faces, normals, values = measure.marching_cubes(
                    padded_mask,
                    level=0.5,
                    step_size=request.step_size,
                    allow_degenerate=False
                )
            except Exception:
                continue

            # Offset back from padding
            verts = verts - 1.0

            # Scale to physical mm coordinates:
            # verts from skimage are in order [z, y, x]
            # Convert to standard 3D cartesian: [x, y, z]
            # Three.js uses Y-up coordinate system:
            # Let X = x_phys, Y = z_phys (vertical), Z = -y_phys (depth)
            x_phys = verts[:, 2] * spacing[2]
            y_phys = verts[:, 1] * spacing[1]
            z_phys = verts[:, 0] * spacing[0]

            # Recenter relative to whole knee center
            x_centered = x_phys - center_mm[0]
            y_centered = z_phys - center_mm[2] # Vertical axis (superior-inferior)
            z_centered = -(y_phys - center_mm[1]) # Anterior-posterior

            mesh_verts = np.column_stack([x_centered, y_centered, z_centered]).astype(np.float32)

            # Optional Laplacian smoothing to alleviate voxel stair-stepping
            if request.smooth_iterations > 0:
                mesh_verts = self._laplacian_smooth(mesh_verts, faces, iterations=request.smooth_iterations)

            # Recompute smooth vertex normals
            mesh_normals = self._compute_vertex_normals(mesh_verts, faces)

            # Calculate physical surface area and enclosed volume
            surface_area_cm2, enclosed_volume_cm3 = self._compute_mesh_metrics(mesh_verts, faces)
            topology = self._compute_mesh_topology(mesh_verts, faces)

            bbox_min = [float(np.min(mesh_verts[:, i])) for i in range(3)]
            bbox_max = [float(np.max(mesh_verts[:, i])) for i in range(3)]

            # Save OBJ and STL files
            obj_path = os.path.join(mesh_dir, f"{struct_name}.obj")
            stl_path = os.path.join(mesh_dir, f"{struct_name}.stl")
            self._write_obj(obj_path, mesh_verts, faces, mesh_normals)
            self._write_binary_stl(stl_path, mesh_verts, faces)

            meshes_info[struct_name] = MeshInfo(
                structure_name=struct_name.capitalize(),
                vertex_count=len(mesh_verts),
                face_count=len(faces),
                surface_area_cm2=round(surface_area_cm2, 2),
                volume_cm3=round(enclosed_volume_cm3, 2),
                bounding_box_min=bbox_min,
                bounding_box_max=bbox_max,
                is_watertight=topology["is_watertight"],
                boundary_edges=topology["boundary_edges"],
                non_manifold_edges=topology["non_manifold_edges"],
                degenerate_faces=topology["degenerate_faces"],
                obj_url=f"/api/reconstruction/{study_id}/mesh/{struct_name}?format=obj",
                stl_url=f"/api/reconstruction/{study_id}/mesh/{struct_name}?format=stl"
            )

            # Build direct payload for React Three Fiber (flat Float32 arrays)
            threejs_data[struct_name] = {
                "name": struct_name.capitalize(),
                "color": color,
                "positions": mesh_verts.flatten().tolist(),
                "normals": mesh_normals.flatten().tolist(),
                "indices": faces.flatten().tolist(),
                "vertex_count": len(mesh_verts),
                "face_count": len(faces)
            }

        duration = time.time() - start_time
        resp = MeshResponse(
            study_id=study_id,
            status="completed",
            processing_time_sec=round(duration, 3),
            meshes=meshes_info,
            threejs_data=threejs_data
        )

        self._mesh_cache[study_id] = resp
        return resp

    def get_mesh_cached(self, study_id: str) -> Optional[MeshResponse]:
        return self._mesh_cache.get(study_id)

    def _laplacian_smooth(self, verts: np.ndarray, faces: np.ndarray, iterations: int = 2, lambda_factor: float = 0.5) -> np.ndarray:
        """Simple, robust Laplacian mesh smoother that preserves feature volume."""
        smoothed = verts.copy()
        num_verts = len(verts)

        # Build adjacency list
        adj = [[] for _ in range(num_verts)]
        for f in faces:
            adj[f[0]].extend([f[1], f[2]])
            adj[f[1]].extend([f[0], f[2]])
            adj[f[2]].extend([f[0], f[1]])

        # De-duplicate adjacency
        adj = [list(set(neighbors)) for neighbors in adj]

        for _ in range(iterations):
            delta = np.zeros_like(smoothed)
            for i in range(num_verts):
                neighbors = adj[i]
                if neighbors:
                    centroid = np.mean(smoothed[neighbors], axis=0)
                    delta[i] = lambda_factor * (centroid - smoothed[i])
            smoothed += delta

        return smoothed

    def _compute_vertex_normals(self, verts: np.ndarray, faces: np.ndarray) -> np.ndarray:
        """Compute area-weighted smooth vertex normals."""
        normals = np.zeros_like(verts, dtype=np.float32)
        v0 = verts[faces[:, 0]]
        v1 = verts[faces[:, 1]]
        v2 = verts[faces[:, 2]]
        face_normals = np.cross(v1 - v0, v2 - v0)

        for i in range(3):
            np.add.at(normals, faces[:, i], face_normals)

        norms = np.linalg.norm(normals, axis=1, keepdims=True)
        norms[norms == 0] = 1.0
        return (normals / norms).astype(np.float32)

    def _compute_mesh_metrics(self, verts: np.ndarray, faces: np.ndarray) -> Tuple[float, float]:
        """Calculates surface area (cm2) and enclosed volume (cm3) via divergence theorem."""
        v0 = verts[faces[:, 0]]
        v1 = verts[faces[:, 1]]
        v2 = verts[faces[:, 2]]

        cross_prod = np.cross(v1 - v0, v2 - v0)
        face_areas = 0.5 * np.linalg.norm(cross_prod, axis=1)
        total_area_mm2 = float(np.sum(face_areas))
        total_area_cm2 = total_area_mm2 / 100.0

        # Signed tetrahedron volume: sum(dot(v0, cross(v1, v2))) / 6
        tetra_vol = np.sum(v0 * np.cross(v1, v2), axis=1) / 6.0
        total_vol_mm3 = abs(float(np.sum(tetra_vol)))
        total_vol_cm3 = total_vol_mm3 / 1000.0

        return total_area_cm2, total_vol_cm3

    def _write_obj(self, file_path: str, verts: np.ndarray, faces: np.ndarray, normals: np.ndarray):
        """Writes Wavefront OBJ format."""
        with open(file_path, "w") as f:
            f.write("# TECHgium Anatomical Reconstruction 3D Model\n")
            for v in verts:
                f.write(f"v {v[0]:.4f} {v[1]:.4f} {v[2]:.4f}\n")
            for n in normals:
                f.write(f"vn {n[0]:.4f} {n[1]:.4f} {n[2]:.4f}\n")
            # OBJ faces are 1-indexed
            for face in faces:
                idx = face + 1
                f.write(f"f {idx[0]}//{idx[0]} {idx[1]}//{idx[1]} {idx[2]}//{idx[2]}\n")

    def _write_binary_stl(self, file_path: str, verts: np.ndarray, faces: np.ndarray):
        """Writes standard binary STL format."""
        header = b"TECHgium 3D Anatomical Reconstruction STL Model".ljust(80, b" ")
        v0 = verts[faces[:, 0]]
        v1 = verts[faces[:, 1]]
        v2 = verts[faces[:, 2]]
        face_normals = np.cross(v1 - v0, v2 - v0)
        norms = np.linalg.norm(face_normals, axis=1, keepdims=True)
        norms[norms == 0] = 1.0
        face_normals = face_normals / norms

        num_faces = len(faces)
        with open(file_path, "wb") as f:
            f.write(header)
            f.write(struct.pack("<I", num_faces))
            for i in range(num_faces):
                n = face_normals[i]
                p0 = v0[i]
                p1 = v1[i]
                p2 = v2[i]
                # Normal (3 floats), Vertices 1-3 (9 floats), Attribute byte count (unsigned short)
                data = struct.pack(
                    "<3f3f3f3fH",
                    n[0], n[1], n[2],
                    p0[0], p0[1], p0[2],
                    p1[0], p1[1], p1[2],
                    p2[0], p2[1], p2[2],
                    0
                )
                f.write(data)

    def _compute_mesh_topology(self, verts: np.ndarray, faces: np.ndarray) -> Dict[str, Any]:
        """Validates manifold topology, boundary holes, non-manifold edges, and degenerate triangles."""
        if len(faces) == 0:
            return {
                "is_watertight": False,
                "boundary_edges": 0,
                "non_manifold_edges": 0,
                "degenerate_faces": 0
            }

        # Check degenerate faces (zero or sub-millimeter area)
        v0 = verts[faces[:, 0]]
        v1 = verts[faces[:, 1]]
        v2 = verts[faces[:, 2]]
        cross = np.cross(v1 - v0, v2 - v0)
        areas = 0.5 * np.linalg.norm(cross, axis=1)
        degenerate_count = int(np.sum(areas < 1e-8))

        # Check edge manifoldness & watertightness
        e0 = np.sort(faces[:, [0, 1]], axis=1)
        e1 = np.sort(faces[:, [1, 2]], axis=1)
        e2 = np.sort(faces[:, [2, 0]], axis=1)
        all_edges = np.vstack([e0, e1, e2])

        _, counts = np.unique(all_edges, axis=0, return_counts=True)
        boundary_edges = int(np.sum(counts == 1))
        non_manifold_edges = int(np.sum(counts > 2))
        is_watertight = (boundary_edges == 0) and (non_manifold_edges == 0)

        return {
            "is_watertight": bool(is_watertight),
            "boundary_edges": boundary_edges,
            "non_manifold_edges": non_manifold_edges,
            "degenerate_faces": degenerate_count
        }
