from fastapi import APIRouter, HTTPException, Depends, Header
from typing import Optional
from models import AddMemberRequest, OrgMemberResponse
from supabase import create_client
from config import settings
from lib.auth_utils import decode_access_token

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

@router.get("/current")
async def get_current_org(token: str = Depends(verify_token)):
    try:
        # Decode our custom JWT token
        payload = decode_access_token(token)
        if not payload:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token payload")
        
        supabase = get_supabase()
        org_result = supabase.table("organizations").select("*").eq("owner_id", user_id).execute()
        org = org_result.data[0] if org_result.data else None
        
        if not org:
            raise HTTPException(status_code=404)
        
        return org
    except HTTPException:
        raise
    except Exception as e:
        print(f"ERROR Get org error: {str(e)}")
        raise HTTPException(status_code=401)

@router.get("/members")
async def get_members(token: str = Depends(verify_token)):
    try:
        # Decode our custom JWT token
        payload = decode_access_token(token)
        if not payload:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token payload")
        
        supabase = get_supabase()
        org_result = supabase.table("organizations").select("id").eq("owner_id", user_id).execute()
        org_id = org_result.data[0]["id"]
        
        members_result = supabase.table("org_members").select("user_id, role").eq("org_id", org_id).execute()
        
        members = []
        for member in members_result.data:
            user_info = supabase.table("users").select("email").eq("id", member["user_id"]).execute()
            if user_info.data:
                members.append({
                    "user_id": member["user_id"],
                    "email": user_info.data[0]["email"],
                    "role": member["role"],
                })
        
        return {"members": members}
    except HTTPException:
        raise
    except Exception as e:
        print(f"ERROR Get members error: {str(e)}")
        raise HTTPException(status_code=401)

@router.post("/members")
async def add_member(
    request: AddMemberRequest,
    token: str = Depends(verify_token)
):
    try:
        # Decode our custom JWT token
        payload = decode_access_token(token)
        if not payload:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token payload")
        
        supabase = get_supabase()
        
        # Verify user is admin
        org_result = supabase.table("organizations").select("id, plan").eq("owner_id", user_id).execute()
        org = org_result.data[0]
        org_id = org["id"]
        plan = org["plan"]
        
        # Check plan limit
        members_result = supabase.table("org_members").select("id").eq("org_id", org_id).execute()
        member_count = len(members_result.data)
        
        limits = {"free": 1, "pro": 3, "enterprise": 999}
        if member_count >= limits.get(plan, 1):
            raise HTTPException(status_code=400, detail="Member limit reached for your plan")
        
        # Find user by email
        user_result = supabase.table("users").select("id").eq("email", request.email).execute()
        if not user_result.data:
            raise HTTPException(status_code=404, detail="User not found")
        
        new_member_id = user_result.data[0]["id"]
        
        # Add member
        supabase.table("org_members").insert({
            "org_id": org_id,
            "user_id": new_member_id,
            "role": request.role,
        }).execute()
        
        return {"message": "Member added successfully"}
    except HTTPException:
        raise
    except Exception as e:
        print(f"ERROR Add member error: {str(e)}")
        raise HTTPException(status_code=400, detail=str(e))

@router.delete("/members/{member_id}")
async def remove_member(
    member_id: str,
    token: str = Depends(verify_token)
):
    try:
        # Decode our custom JWT token
        payload = decode_access_token(token)
        if not payload:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token payload")
        
        supabase = get_supabase()
        org_result = supabase.table("organizations").select("id").eq("owner_id", user_id).execute()
        org_id = org_result.data[0]["id"]
        
        supabase.table("org_members").delete().eq("org_id", org_id).eq("user_id", member_id).execute()
        
        return {"message": "Member removed"}
    except HTTPException:
        raise
    except Exception as e:
        print(f"ERROR Remove member error: {str(e)}")
        raise HTTPException(status_code=401)


