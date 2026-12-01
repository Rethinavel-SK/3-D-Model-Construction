import os
import pickle
from typing import Dict, Any, List, Optional, Tuple
import numpy as np


FEATURE_ORDER = [
    "slice_count",
    "dz_mm",
    "dy_mm",
    "dx_mm",
    "slice_spacing_std_ratio",
    "missing_slice_count",
    "orientation_consistency",
    "bg_noise_hu_std",
    "bone_mean_hu",
    "bone_std_hu",
    "contrast_hu",
    "metal_artifact_ratio",
    "segmentation_confidence",
    "uncertainty_mean",
    "uncertainty_high_pct",
    "connected_components",
    "femur_tibia_separated",
    "boundary_irregularity",
    "total_vertices",
    "total_faces",
    "mesh_defect_count",
    "non_manifold_edges",
    "hole_count",
    "surface_irregularity",
    "physical_volume_cm3",
    "bbox_max_dim_mm",
]

RISK_CLASSES = [
    "Low technical risk",
    "Moderate technical risk",
    "High technical risk",
]


class QualityPredictionModel:
    """
    Modular tabular quality prediction model interface (RandomForest / GradientBoosting).
    Evaluates technical reconstruction reliability from DICOM, CT, segmentation, and mesh features.

    Strictly refuses to fabricate AI predictions or train on invented labels when no
    verified labeled dataset/checkpoint is supplied. Falls back transparently to
    deterministic engineering audit rules.
    """

    def __init__(self, models_dir: str = "data/models"):
        self.models_dir = models_dir
        self.checkpoint_path = self._find_checkpoint()
        self.model = None
        self.is_trained = False
        self.model_name = "RandomForest-QualityPredictor-v1"
        self._try_load()

    def _find_checkpoint(self) -> Optional[str]:
        if not os.path.exists(self.models_dir):
            return None
        for root, _, files in os.walk(self.models_dir):
            for f in files:
                if "quality" in f.lower() and f.endswith((".joblib", ".pkl")):
                    return os.path.join(root, f)
        return None

    def _try_load(self):
        if not self.checkpoint_path or not os.path.exists(self.checkpoint_path):
            self.is_trained = False
            self.model = None
            return
        try:
            try:
                import joblib
                loaded = joblib.load(self.checkpoint_path)
            except ImportError:
                with open(self.checkpoint_path, "rb") as f:
                    loaded = pickle.load(f)
            if hasattr(loaded, "predict_proba") and hasattr(loaded, "predict"):
                self.model = loaded
                self.is_trained = True
                self.model_name = type(loaded).__name__
        except Exception:
            self.is_trained = False
            self.model = None

    @staticmethod
    def vectorize_features(flat_features: Dict[str, float]) -> np.ndarray:
        """Convert feature dict to fixed-order float64 row vector."""
        row = [float(flat_features.get(k, 0.0) or 0.0) for k in FEATURE_ORDER]
        return np.array([row], dtype=np.float64)

    def predict(self, flat_features: Dict[str, Any]) -> Dict[str, Any]:
        """
        Run AI tabular quality risk prediction if a trained model checkpoint exists.
        Otherwise returns unavailable status so the service applies transparent deterministic rules.
        """
        if not self.is_trained or self.model is None:
            return {
                "available": False,
                "is_ai": False,
                "model_trained": False,
                "status_message": "AI quality prediction unavailable — deterministic technical audit is active.",
            }

        X = self.vectorize_features(flat_features)
        probs = self.model.predict_proba(X)[0]
        pred_idx = int(np.argmax(probs))
        risk_category = RISK_CLASSES[min(pred_idx, len(RISK_CLASSES) - 1)]
        confidence = float(probs[pred_idx])
        # Risk index weighted across Moderate (0.5) and High (1.0)
        risk_score = float(
            (probs[1] * 0.5 + probs[2] * 1.0) if len(probs) >= 3 else (1.0 - probs[0])
        )

        # Extract feature importances if supported
        importances = {}
        estimator = self.model
        if hasattr(estimator, "named_steps"):
            estimator = list(estimator.named_steps.values())[-1]
        if hasattr(estimator, "feature_importances_"):
            fi = estimator.feature_importances_
            for name, imp in zip(FEATURE_ORDER, fi):
                importances[name] = float(imp)

        return {
            "available": True,
            "is_ai": True,
            "model_trained": True,
            "model_name": self.model_name,
            "risk_category": risk_category,
            "calibrated_confidence": round(confidence, 4),
            "risk_score_normalized": round(risk_score, 4),
            "feature_importances": importances,
            "status_message": f"AI technical risk evaluation completed using {self.model_name}.",
        }

    @staticmethod
    def train_from_labeled_dataset(
        X: np.ndarray,
        y: np.ndarray,
        save_path: str,
        model_type: str = "random_forest",
    ) -> Dict[str, Any]:
        """
        Documented training pipeline for genuine labeled reconstruction quality datasets.
        y values: 0 = Low technical risk, 1 = Moderate technical risk, 2 = High technical risk.
        """
        from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
        from sklearn.model_selection import cross_val_score
        from sklearn.pipeline import Pipeline
        from sklearn.preprocessing import StandardScaler

        if len(X) < 10:
            raise ValueError("At least 10 genuinely labeled reconstructions are required to train and validate.")

        if model_type == "gradient_boosting":
            clf = GradientBoostingClassifier(n_estimators=100, max_depth=4, random_state=42)
        else:
            clf = RandomForestClassifier(
                n_estimators=150, max_depth=8, class_weight="balanced", random_state=42
            )

        pipeline = Pipeline([
            ("scaler", StandardScaler()),
            ("classifier", clf),
        ])

        cv_folds = min(5, len(X))
        cv_scores = cross_val_score(pipeline, X, y, cv=cv_folds, scoring="f1_weighted")
        pipeline.fit(X, y)

        os.makedirs(os.path.dirname(os.path.abspath(save_path)), exist_ok=True)
        with open(save_path, "wb") as f:
            pickle.dump(pipeline, f)

        return {
            "status": "trained",
            "model_type": model_type,
            "samples": int(len(X)),
            "cv_f1_weighted_mean": round(float(np.mean(cv_scores)), 4),
            "saved_to": save_path,
        }
