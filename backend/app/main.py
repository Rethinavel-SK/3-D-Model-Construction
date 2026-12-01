import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

from app.api.dicom import router as dicom_router
from app.api.reconstruction import router as recon_router
from app.api.ai_intelligence import router as ai_intel_router

app = FastAPI(
    title="Anatoma3D API",
    description="AI-Assisted, Quality-Aware 3D Anatomical Reconstruction from Knee DICOM CT Scans (TECHgium Academic Research Prototype)",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API routers
app.include_router(dicom_router)
app.include_router(recon_router)
app.include_router(ai_intel_router)

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "service": "Anatoma3D Backend",
        "version": "1.0.0",
        "environment": "academic_research_prototype",
        "disclaimer": "Not for clinical or diagnostic use."
    }

# Mount static frontend production build if available
# This allows running both frontend and backend seamlessly on port 8000
frontend_dist = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../frontend/dist"))
if os.path.exists(frontend_dist):
    assets_dir = os.path.join(frontend_dist, "assets")
    if os.path.exists(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}")
    def serve_frontend(full_path: str):
        if full_path.startswith("api"):
            return None
        target = os.path.join(frontend_dist, full_path)
        if full_path and os.path.exists(target) and os.path.isfile(target):
            return FileResponse(target)
        return FileResponse(os.path.join(frontend_dist, "index.html"))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
