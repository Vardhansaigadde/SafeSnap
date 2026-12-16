"""SafeSnap API skeleton (Member B). Returns MOCK data per docs/API_CONTRACT.md."""
from fastapi import FastAPI, UploadFile, File

app = FastAPI(title="SafeSnap API")

@app.get("/health")
def health():
    return {"ok": True}

@app.post("/api/protect")
async def protect(file: UploadFile = File(...)):
    # TODO: strip EXIF, resize 512-768 px, hash, queue job
    return {"job_id": "mock-1", "status": "queued"}

@app.get("/api/jobs/{job_id}")
def job(job_id: str):
    # TODO: replace with real job lookup
    return {"job_id": job_id, "status": "done", "report": None}
