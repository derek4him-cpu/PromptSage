from fastapi import APIRouter, HTTPException, status, Depends, Header
from typing import List, Optional
from models import PromptAnalysisRequest, PromptAnalysisResponse
from services.scoring_engine import PromptScoringEngine
from supabase import create_client
from config import settings
from lib.auth_utils import decode_access_token
from datetime import datetime
import json
import csv
import io

router = APIRouter()

# Lazy-load Supabase client
_supabase_client = None

def get_supabase():
    global _supabase_client
    if _supabase_client is None:
        _supabase_client = create_client(settings.SUPABASE_URL, settings.SUPABASE_KEY)
    return _supabase_client

async def verify_token(authorization: Optional[str] = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Unauthorized")
    return authorization.replace("Bearer ", "")

async def get_user_org(token: str):
    try:
        # Decode our custom JWT token
        payload = decode_access_token(token)
        if not payload:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token payload")
        
        # Get organization from database
        supabase = get_supabase()
        org_result = supabase.table("organizations").select("id, plan").eq("owner_id", user_id).execute()
        if not org_result.data:
            raise HTTPException(status_code=404, detail="Organization not found")
        
        return user_id, org_result.data[0]
    except HTTPException:
        raise
    except Exception as e:
        print(f"ERROR Token validation error: {str(e)}")
        raise HTTPException(status_code=401, detail="Invalid token")

@router.post("/analyze", response_model=PromptAnalysisResponse)
async def analyze_prompt(
    request: PromptAnalysisRequest,
    token: str = Depends(verify_token)
):
    supabase = get_supabase()
    user_id, org = await get_user_org(token)
    org_id = org["id"]
    plan = org["plan"]
    
    # Check usage limits
    from datetime import datetime
    month = datetime.now().strftime("%Y-%m")
    
    usage_result = supabase.table("usage").select("prompt_count").eq("org_id", org_id).eq("month", month).execute()
    usage = usage_result.data[0]["prompt_count"] if usage_result.data else 0
    
    limits = {"free": 25, "pro": 1000, "enterprise": 999999}
    if usage >= limits.get(plan, 25):
        raise HTTPException(status_code=429, detail="Usage limit reached for this month")
    
    # Score the prompt
    scores, total_score, suggestions = PromptScoringEngine.analyze(request.content)
    
    # Store in database
    prompt_result = supabase.table("prompts").insert({
        "org_id": org_id,
        "user_id": user_id,
        "content": request.content,
        "scores": scores,
        "total_score": total_score,
        "suggestions": suggestions,
    }).execute()
    
    prompt_id = prompt_result.data[0]["id"]
    
    # Update usage
    if usage_result.data:
        supabase.table("usage").update({"prompt_count": usage + 1}).eq("org_id", org_id).eq("month", month).execute()
    else:
        supabase.table("usage").insert({
            "org_id": org_id,
            "month": month,
            "prompt_count": 1,
        }).execute()
    
    return PromptAnalysisResponse(
        id=prompt_id,
        content=request.content,
        scores=scores,
        total_score=total_score,
        suggestions=suggestions,
        created_at=datetime.now(),
    )

@router.get("/history")
async def get_history(
    skip: int = 0,
    limit: int = 20,
    token: str = Depends(verify_token)
):
    supabase = get_supabase()
    user_id, org = await get_user_org(token)
    org_id = org["id"]
    
    result = supabase.table("prompts").select("*").eq("org_id", org_id).order("created_at", desc=True).range(skip, skip + limit).execute()
    
    return {
        "items": result.data,
        "total": len(result.data),
    }

@router.get("/{prompt_id}")
async def get_prompt(prompt_id: str, token: str = Depends(verify_token)):
    supabase = get_supabase()
    user_id, org = await get_user_org(token)
    org_id = org["id"]
    
    result = supabase.table("prompts").select("*").eq("id", prompt_id).eq("org_id", org_id).execute()
    
    if not result.data:
        raise HTTPException(status_code=404, detail="Prompt not found")
    
    return result.data[0]

@router.delete("/{prompt_id}")
async def delete_prompt(prompt_id: str, token: str = Depends(verify_token)):
    supabase = get_supabase()
    user_id, org = await get_user_org(token)
    org_id = org["id"]
    
    # Verify ownership
    result = supabase.table("prompts").select("id").eq("id", prompt_id).eq("org_id", org_id).execute()
    if not result.data:
        raise HTTPException(status_code=404, detail="Prompt not found")
    
    supabase.table("prompts").delete().eq("id", prompt_id).execute()
    
    return {"message": "Prompt deleted"}

@router.get("/export/csv")
async def export_csv(token: str = Depends(verify_token)):
    supabase = get_supabase()
    user_id, org = await get_user_org(token)
    org_id = org["id"]
    
    result = supabase.table("prompts").select("*").eq("org_id", org_id).order("created_at", desc=True).execute()
    
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["ID", "Content", "Total Score", "Created At"])
    
    for prompt in result.data:
        writer.writerow([
            prompt["id"],
            prompt["content"][:100],
            prompt["total_score"],
            prompt["created_at"],
        ])
    
    return {"csv": output.getvalue()}

@router.get("/export/json")
async def export_json(token: str = Depends(verify_token)):
    supabase = get_supabase()
    user_id, org = await get_user_org(token)
    org_id = org["id"]
    
    result = supabase.table("prompts").select("*").eq("org_id", org_id).order("created_at", desc=True).execute()
    
    return {"data": result.data}


