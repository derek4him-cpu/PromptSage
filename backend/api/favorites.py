from fastapi import APIRouter, HTTPException, Depends, Header
from typing import Optional
from pydantic import BaseModel
from supabase import create_client
from config import settings
from lib.auth_utils import decode_access_token
from api.subscriptions import PLAN_DETAILS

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
        raise HTTPException(status_code=401)
    return authorization.replace("Bearer ", "")

class AddFavoriteRequest(BaseModel):
    prompt_id: str
    name: Optional[str] = None

@router.post("/add")
async def add_favorite(request: AddFavoriteRequest, token: str = Depends(verify_token)):
    try:
        payload = decode_access_token(token)
        if not payload:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user_id = payload.get("sub")
        supabase = get_supabase()
        
        # Get org and plan
        org_result = supabase.table("organizations").select("id, plan").eq("owner_id", user_id).execute()
        org = org_result.data[0]
        org_id = org["id"]
        plan = org["plan"]
        
        # Check current favorites count
        favorites_result = supabase.table("favorites").select("id", count="exact").eq("org_id", org_id).execute()
        current_count = favorites_result.count or 0
        
        # Check limit
        limit = PLAN_DETAILS[plan]["favorites_limit"]
        if limit is not None and current_count >= limit:
            raise HTTPException(
                status_code=429, 
                detail=f"Favorites limit reached ({limit}). Upgrade to save more."
            )
        
        # Add favorite
        supabase.table("favorites").insert({
            "org_id": org_id,
            "prompt_id": request.prompt_id,
            "name": request.name
        }).execute()
        
        return {"message": "Favorite added", "count": current_count + 1, "limit": limit}
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"ERROR Add favorite: {str(e)}")
        raise HTTPException(status_code=400, detail=str(e))

@router.delete("/{prompt_id}")
async def remove_favorite(prompt_id: str, token: str = Depends(verify_token)):
    try:
        payload = decode_access_token(token)
        if not payload:
            raise HTTPException(status_code=401)
        
        user_id = payload.get("sub")
        supabase = get_supabase()
        
        org_result = supabase.table("organizations").select("id").eq("owner_id", user_id).execute()
        org_id = org_result.data[0]["id"]
        
        supabase.table("favorites").delete().eq("org_id", org_id).eq("prompt_id", prompt_id).execute()
        
        return {"message": "Favorite removed"}
    
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/list")
async def list_favorites(token: str = Depends(verify_token)):
    try:
        payload = decode_access_token(token)
        if not payload:
            raise HTTPException(status_code=401)
        
        user_id = payload.get("sub")
        supabase = get_supabase()
        
        org_result = supabase.table("organizations").select("id, plan").eq("owner_id", user_id).execute()
        org = org_result.data[0]
        org_id = org["id"]
        plan = org["plan"]
        
        # Get favorites
        favorites_result = supabase.table("favorites").select("*").eq("org_id", org_id).order("created_at", desc=True).execute()
        
        # Get prompt details for each favorite
        favorites_with_prompts = []
        for favorite in favorites_result.data:
            prompt_result = supabase.table("prompts").select("*").eq("id", favorite["prompt_id"]).execute()
            if prompt_result.data:
                favorites_with_prompts.append({
                    "id": favorite["id"],
                    "name": favorite.get("name"),
                    "created_at": favorite["created_at"],
                    "prompts": prompt_result.data[0]
                })
        
        limit = PLAN_DETAILS[plan]["favorites_limit"]
        
        return {
            "favorites": favorites_with_prompts,
            "count": len(favorites_with_prompts),
            "limit": limit
        }
    
    except Exception as e:
        print(f"ERROR List favorites: {str(e)}")
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/check/{prompt_id}")
async def check_favorite(prompt_id: str, token: str = Depends(verify_token)):
    try:
        payload = decode_access_token(token)
        if not payload:
            raise HTTPException(status_code=401)
        
        user_id = payload.get("sub")
        supabase = get_supabase()
        
        org_result = supabase.table("organizations").select("id").eq("owner_id", user_id).execute()
        org_id = org_result.data[0]["id"]
        
        # Check if prompt is favorited
        favorite_result = supabase.table("favorites").select("id").eq("org_id", org_id).eq("prompt_id", prompt_id).execute()
        
        return {"is_favorite": len(favorite_result.data) > 0}
    
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

