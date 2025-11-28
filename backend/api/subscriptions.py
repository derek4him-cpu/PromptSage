from fastapi import APIRouter, HTTPException, Depends, Header
from typing import Optional
from models import UpgradePlanRequest
from supabase import create_client
from config import settings
from lib.auth_utils import decode_access_token
import stripe
import json

router = APIRouter()

# Lazy-load Supabase client
_supabase_client = None

def get_supabase():
    global _supabase_client
    if _supabase_client is None:
        _supabase_client = create_client(settings.SUPABASE_URL, settings.SUPABASE_KEY)
    return _supabase_client

# Configure Stripe if key is available
print(f"DEBUG: STRIPE_SECRET_KEY loaded: {settings.STRIPE_SECRET_KEY[:20] if settings.STRIPE_SECRET_KEY else 'EMPTY'}...")
if settings.STRIPE_SECRET_KEY:
    stripe.api_key = settings.STRIPE_SECRET_KEY
    print("DEBUG: Stripe API key configured successfully")
else:
    print("WARNING: No Stripe API key found - payment processing will not work")

PLAN_DETAILS = {
    "free": {"price": 0, "monthly_limit": 25, "favorites_limit": 5, "stripe_price_id": None},
    "pro": {"price": 19.99, "monthly_limit": 150, "favorites_limit": 25, "stripe_price_id": "price_1SXVdhGes1msMzeOkb7ehtkA"},
    "enterprise": {"price": 99.99, "monthly_limit": None, "favorites_limit": None, "stripe_price_id": "price_1SXVgCGes1msMzeOwxRlYMad"},
}

async def verify_token(authorization: Optional[str] = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401)
    return authorization.replace("Bearer ", "")

@router.get("/current")
async def get_current_subscription(token: str = Depends(verify_token)):
    try:
        # Decode our custom JWT token
        payload = decode_access_token(token)
        if not payload:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token payload")
        
        supabase = get_supabase()
        org_result = supabase.table("organizations").select("id, plan").eq("owner_id", user_id).execute()
        org = org_result.data[0]
        org_id = org["id"]
        
        sub_result = supabase.table("subscriptions").select("*").eq("org_id", org_id).execute()
        subscription = sub_result.data[0] if sub_result.data else None
        
        from datetime import datetime
        month = datetime.now().strftime("%Y-%m")
        usage_result = supabase.table("usage").select("prompt_count").eq("org_id", org_id).eq("month", month).execute()
        usage = usage_result.data[0]["prompt_count"] if usage_result.data else 0
        
        plan = org["plan"]
        
        return {
            "plan": plan,
            "monthly_limit": PLAN_DETAILS[plan]["monthly_limit"],
            "current_usage": usage,
            "price": PLAN_DETAILS[plan]["price"],
            "status": subscription["status"] if subscription else "active",
        }
    except HTTPException:
        raise
    except Exception as e:
        print(f"ERROR Get subscription: {str(e)}")
        raise HTTPException(status_code=401)

@router.post("/upgrade")
async def upgrade_plan(
    request: UpgradePlanRequest,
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
        
        # Create Stripe checkout session
        session = stripe.checkout.Session.create(
            payment_method_types=["card"],
            line_items=[
                {
                    "price": PLAN_DETAILS[request.plan]["stripe_price_id"],
                    "quantity": 1,
                }
            ],
            mode="subscription",
            success_url="http://localhost:3000/success",
            cancel_url="http://localhost:3000/pricing?canceled=true",
            metadata={"org_id": org_id},
        )
        
        return {"session_id": session.id, "url": session.url}
    except HTTPException:
        raise
    except Exception as e:
        print(f"ERROR Upgrade plan: {str(e)}")
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/webhook")
async def stripe_webhook(request: dict):
    try:
        supabase = get_supabase()
        
        # Verify webhook signature
        sig = request.get("stripe_signature")
        event = stripe.Webhook.construct_event(
            request.get("body"),
            sig,
            settings.STRIPE_WEBHOOK_SECRET
        )
        
        if event["type"] == "checkout.session.completed":
            session = event["data"]["object"]
            org_id = session["metadata"]["org_id"]
            
            # Update subscription in DB
            supabase.table("subscriptions").update({
                "stripe_customer_id": session["customer"],
                "stripe_subscription_id": session["subscription"],
                "status": "active",
            }).eq("org_id", org_id).execute()
            
            # Update org plan
            supabase.table("organizations").update({
                "plan": "pro"
            }).eq("id", org_id).execute()
        
        return {"status": "success"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/plans")
async def get_plans():
    return {
        "plans": [
            {
                "id": "free",
                "name": "Free",
                "price": 0,
                "monthly_limit": 25,
                "features": [
                    "25 prompt analyses per month",
                    "Save up to 5 favorite prompts",
                    "8-parameter scoring system",
                    "Interactive score breakdowns",
                    "Basic prompt suggestions",
                    "Score history tracking"
                ],
            },
            {
                "id": "pro",
                "name": "Pro",
                "price": 19.99,
                "monthly_limit": 150,
                "features": [
                    "150 prompt analyses per month",
                    "Save up to 25 favorite prompts",
                    "Everything in Free",
                    "Export history (CSV/JSON)",
                    "Advanced analytics",
                    "Email support"
                ],
            },
            {
                "id": "enterprise",
                "name": "Enterprise",
                "price": 99.99,
                "monthly_limit": None,
                "features": [
                    "Unlimited prompt analyses",
                    "Unlimited saved favorites",
                    "Everything in Pro",
                    "Team collaboration",
                    "Custom scoring criteria",
                    "API access",
                    "Dedicated account manager"
                ],
            },
        ]
    }

@router.post("/portal")
async def create_portal_session(token: str = Depends(verify_token)):
    try:
        # Decode our custom JWT token
        payload = decode_access_token(token)
        if not payload:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user_id = payload.get("sub")
        email = payload.get("email")
        
        if not user_id or not email:
            raise HTTPException(status_code=401, detail="Invalid token payload")
        
        # Get or create Stripe customer
        supabase = get_supabase()
        org_result = supabase.table("organizations").select("stripe_customer_id").eq("owner_id", user_id).execute()
        
        stripe_customer_id = None
        if org_result.data and org_result.data[0].get("stripe_customer_id"):
            stripe_customer_id = org_result.data[0]["stripe_customer_id"]
        else:
            # Create Stripe customer if doesn't exist
            customer = stripe.Customer.create(email=email)
            stripe_customer_id = customer.id
            
            # Save to database
            supabase.table("organizations").update({
                "stripe_customer_id": stripe_customer_id
            }).eq("owner_id", user_id).execute()
        
        # Create portal session
        session = stripe.billing_portal.Session.create(
            customer=stripe_customer_id,
            return_url="http://localhost:3000/account",
        )
        
        return {"url": session.url}
    except HTTPException:
        raise
    except Exception as e:
        print(f"ERROR Create portal session: {str(e)}")
        raise HTTPException(status_code=400, detail=str(e))

