import hashlib
import random
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(
    title="ToxiScan AI Backend",
    description="Microservice for molecular toxicity & mutagenicity prediction.",
    version="1.0.0"
)

# Enable CORS for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows all origins, crucial for file:// and localhost access
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Valid characters in a SMILES string
# Covers organic elements, ring numbers, bonds (=, #), branch brackets, charges, stereochemistry, etc.
SMILES_CHARSET = set("cConNpsOSFClBrIbcH0123456789=#[]()+-/\\.%*")

class PredictRequest(BaseModel):
    smiles: str = Field(..., description="SMILES representation of the molecule to analyze")

class PredictResponse(BaseModel):
    toxicity_score: float = Field(..., description="Probability of toxicity (0.0 to 1.0)")
    toxicity_label: str = Field(..., description="Binary classification (Toxic or Non-Toxic)")
    mutagenicity_score: float = Field(..., description="Probability of mutagenicity (0.0 to 1.0)")
    mutagenicity_label: str = Field(..., description="Binary classification (Mutagenic or Non-Mutagenic)")

@app.get("/")
def read_root():
    return {
        "status": "online",
        "service": "ToxiScan AI prediction API",
        "version": "1.0.0"
    }

@app.post("/predict", response_model=PredictResponse)
def predict(request: PredictRequest):
    # Basic validation: remove whitespace
    smiles_str = request.smiles.strip()
    
    if not smiles_str:
        raise HTTPException(
            status_code=400,
            detail="SMILES string cannot be empty."
        )
    
    # Check for invalid characters
    invalid_characters = [char for char in smiles_str if char not in SMILES_CHARSET]
    if invalid_characters:
        unique_invalid = sorted(list(set(invalid_characters)))
        raise HTTPException(
            status_code=400,
            detail=(
                f"SMILES string contains invalid characters: {', '.join(unique_invalid)}. "
                "Please enter a valid SMILES string using standard atoms and structural characters."
            )
        )
    
    # TODO: plug in real GNN model here
    # Currently using a deterministic mock/stub seeded by the SMILES string
    # Generate SHA-256 hash of the SMILES string to create a stable seed
    hash_object = hashlib.sha256(smiles_str.encode("utf-8"))
    hash_hex = hash_object.hexdigest()
    # Convert first 8 characters of hex hash to integer seed
    seed_value = int(hash_hex[:8], 16)
    
    # Thread-safe deterministic random number generator
    rng = random.Random(seed_value)
    
    # Generate scores between 0.3 and 0.9 as specified
    toxicity_score = round(rng.uniform(0.3, 0.9), 4)
    mutagenicity_score = round(rng.uniform(0.3, 0.9), 4)
    
    # Determine labels based on score thresholds (0.5 classification threshold)
    toxicity_label = "Toxic" if toxicity_score >= 0.5 else "Non-Toxic"
    mutagenicity_label = "Mutagenic" if mutagenicity_score >= 0.5 else "Non-Mutagenic"
    
    return PredictResponse(
        toxicity_score=toxicity_score,
        toxicity_label=toxicity_label,
        mutagenicity_score=mutagenicity_score,
        mutagenicity_label=mutagenicity_label
    )
