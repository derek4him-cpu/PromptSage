import os
import json
from datetime import datetime, timedelta
from supabase import create_client
import uuid

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_KEY")

supabase = create_client(SUPABASE_URL, SUPABASE_KEY)

def seed_data():
    print("[SEED] Starting...")
    
    # Admin user
    admin_id = str(uuid.uuid4())
    admin_email = "admin@test.com"
    
    # Member user
    member_id = str(uuid.uuid4())
    member_email = "member@test.com"
    
    print(f"[SEED] Creating admin user: {admin_email}")
    supabase.table("users").insert({
        "id": admin_id,
        "email": admin_email,
        "full_name": "Admin User",
    }).execute()
    
    print(f"[SEED] Creating member user: {member_email}")
    supabase.table("users").insert({
        "id": member_id,
        "email": member_email,
        "full_name": "Member User",
    }).execute()
    
    # Organization
    org_id = str(uuid.uuid4())
    print(f"[SEED] Creating organization: {org_id}")
    supabase.table("organizations").insert({
        "id": org_id,
        "name": "Test Organization",
        "owner_id": admin_id,
        "plan": "pro",
    }).execute()
    
    # Add member to org
    supabase.table("org_members").insert({
        "org_id": org_id,
        "user_id": member_id,
        "role": "member",
    }).execute()
    
    # Sample prompts with scores
    sample_prompts = [
        {
            "content": "Write a blog post about AI",
            "scores": {
                "clarity": 6.0,
                "objective": 7.0,
                "specificity": 4.0,
                "structure": 5.0,
                "context": 3.0,
                "constraints": 2.0,
                "task_breakdown": 3.0,
                "completeness": 5.0,
                "tone": 8.0,
            },
            "total_score": 5.1,
            "suggestions": [
                "Specify the target audience (e.g., beginners, experts)",
                "Define the blog post length (e.g., 1000-1500 words)",
                "Mention specific AI topics to cover",
            ],
        },
    ]
    
    for i, prompt_data in enumerate(sample_prompts):
        print(f"[SEED] Creating sample prompt {i+1}")
        supabase.table("prompts").insert({
            "org_id": org_id,
            "user_id": admin_id,
            "content": prompt_data["content"],
            "scores": prompt_data["scores"],
            "total_score": prompt_data["total_score"],
            "suggestions": prompt_data["suggestions"],
        }).execute()
    
    # Usage tracking
    month = datetime.now().strftime("%Y-%m")
    supabase.table("usage").insert({
        "org_id": org_id,
        "month": month,
        "prompt_count": len(sample_prompts),
    }).execute()
    
    # Subscription
    supabase.table("subscriptions").insert({
        "org_id": org_id,
        "plan": "pro",
        "status": "active",
        "stripe_customer_id": "cus_test123",
        "current_period_end": (datetime.now() + timedelta(days=30)).isoformat(),
    }).execute()
    
    print("[SEED] Complete! Test users created:")
    print(f"  Admin: {admin_email} / password: test1234")
    print(f"  Member: {member_email} / password: test1234")

if __name__ == "__main__":
    seed_data()











