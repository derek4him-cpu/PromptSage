from fastapi import APIRouter, HTTPException, status, Depends, Header
from models import SignUpRequest, LoginRequest, AuthResponse, UserResponse
from supabase import create_client
from config import settings
from lib.auth_utils import create_access_token
import os

router = APIRouter()

# Lazy-load Supabase client
_supabase_client = None

def get_supabase():
    global _supabase_client
    if _supabase_client is None:
        _supabase_client = create_client(settings.SUPABASE_URL, settings.SUPABASE_KEY)
    return _supabase_client

async def verify_token(authorization: str = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401)
    return authorization.replace("Bearer ", "")

@router.post("/signup", response_model=AuthResponse)
async def signup(request: SignUpRequest):
    try:
        print(f"SIGNUP: Attempt for: {request.email}")
        supabase = get_supabase()
        
        # Create user in Supabase Auth
        response = supabase.auth.sign_up({
            "email": request.email,
            "password": request.password,
            "options": {"data": {"full_name": request.full_name}}
        })
        
        print(f"SIGNUP: Response - User ID: {response.user.id if response.user else 'None'}")
        print(f"SIGNUP: Response - Session: {'Present' if response.session else 'None'}")
        
        if response.user is None:
            print(f"ERROR Signup failed: No user returned from Supabase")
            raise HTTPException(status_code=400, detail="Signup failed - no user created")
        
        user_id = str(response.user.id)
        
        # Create our own JWT token
        token = create_access_token(data={"sub": user_id, "email": response.user.email})
        print(f"SUCCESS: JWT token created for user: {user_id}")
        
        return AuthResponse(
            user=UserResponse(
                id=user_id,
                email=response.user.email,
                full_name=request.full_name
            ),
            access_token=token,
            token_type="bearer"
        )
    except HTTPException:
        raise
    except Exception as e:
        print(f"ERROR Signup exception: {str(e)}")
        print(f"ERROR Exception type: {type(e).__name__}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Signup failed: {str(e)}"
        )

@router.post("/login", response_model=AuthResponse)
async def login(request: LoginRequest):
    try:
        print(f"LOGIN: Attempt for: {request.email}")
        supabase = get_supabase()
        
        # Try to login with Supabase
        response = supabase.auth.sign_in_with_password({
            "email": request.email,
            "password": request.password,
        })
        
        print(f"LOGIN: Response - User ID: {response.user.id if response.user else 'None'}")
        print(f"LOGIN: Response - Session: {'Present' if response.session else 'None'}")
        print(f"LOGIN: Response - User email confirmed: {response.user.email_confirmed_at if response.user else 'N/A'}")
        
        if response.user is None:
            print(f"ERROR Login failed: No user returned from Supabase")
            raise HTTPException(status_code=401, detail="Invalid login credentials")
        
        user_id = str(response.user.id)
        
        # Create our own JWT token
        token = create_access_token(data={"sub": user_id, "email": response.user.email})
        print(f"SUCCESS: JWT token created for user: {user_id}")
        
        # Get full name from user metadata
        full_name = response.user.user_metadata.get("full_name", "") if response.user.user_metadata else ""
        
        return AuthResponse(
            user=UserResponse(
                id=user_id,
                email=response.user.email,
                full_name=full_name
            ),
            access_token=token,
            token_type="bearer"
        )
    except HTTPException:
        raise
    except Exception as e:
        print(f"ERROR Login exception: {str(e)}")
        print(f"ERROR Exception type: {type(e).__name__}")
        import traceback
        print(f"ERROR Traceback: {traceback.format_exc()}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Login failed: {str(e)}"
        )

@router.post("/logout")
async def logout():
    return {"message": "Logged out successfully"}

@router.post("/reset-password")
async def reset_password(email: str):
    try:
        supabase = get_supabase()
        supabase.auth.reset_password_for_email(email)
        return {"message": "Password reset email sent"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/change-password")
async def change_password(
    current_password: str,
    new_password: str,
    token: str = Depends(verify_token)
):
    try:
        from lib.auth_utils import decode_access_token
        payload = decode_access_token(token)
        if not payload:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user_id = payload.get("sub")
        email = payload.get("email")
        
        supabase = get_supabase()
        
        # Verify current password by attempting to login
        try:
            supabase.auth.sign_in_with_password({
                "email": email,
                "password": current_password,
            })
        except Exception:
            raise HTTPException(status_code=400, detail="Current password is incorrect")
        
        # Update to new password (user must be authenticated)
        response = supabase.auth.update_user({"password": new_password})
        
        return {"message": "Password changed successfully"}
    except HTTPException:
        raise
    except Exception as e:
        print(f"ERROR Change password: {str(e)}")
        raise HTTPException(status_code=400, detail="Failed to change password")

@router.delete("/delete-account")
async def delete_account(token: str = Depends(verify_token)):
    try:
        from lib.auth_utils import decode_access_token
        payload = decode_access_token(token)
        if not payload:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user_id = payload.get("sub")
        
        supabase = get_supabase()
        
        # Delete user's data
        supabase.table("prompts").delete().eq("user_id", user_id).execute()
        supabase.table("favorites").delete().eq("user_id", user_id).execute()
        
        # Delete user's organization and usage
        org_result = supabase.table("organizations").select("id").eq("owner_id", user_id).execute()
        if org_result.data:
            org_id = org_result.data[0]["id"]
            supabase.table("usage").delete().eq("org_id", org_id).execute()
            supabase.table("organizations").delete().eq("id", org_id).execute()
        
        # Delete auth user
        supabase.auth.admin.delete_user(user_id)
        
        return {"message": "Account deleted successfully"}
    except Exception as e:
        print(f"ERROR Delete account: {str(e)}")
        raise HTTPException(status_code=400, detail="Failed to delete account")


