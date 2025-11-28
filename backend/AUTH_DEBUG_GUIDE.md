# Supabase Authentication Debug Guide

## Changes Made

Updated both signup and login endpoints with enhanced debugging:

### Signup Endpoint
- ✅ Logs signup attempt with email
- ✅ Shows user ID and session status
- ✅ Simplified response (removed database operations)
- ✅ Detailed error messages with exception type

### Login Endpoint  
- ✅ Logs login attempt with email
- ✅ Shows user ID, session, and email confirmation status
- ✅ Full traceback on errors
- ✅ Detailed error messages

## Debug Logs Format

### Signup Success
```
🔵 Signup attempt for: user@example.com
🔵 Signup response - User ID: 123e4567-e89b-12d3-a456-426614174000
🔵 Signup response - Session: Present
✅ JWT token created for user: 123e4567-e89b-12d3-a456-426614174000
```

### Login Success
```
🟢 Login attempt for: user@example.com
🟢 Login response - User ID: 123e4567-e89b-12d3-a456-426614174000
🟢 Login response - Session: Present
🟢 Login response - User email confirmed: 2025-01-01T12:00:00Z
✅ JWT token created for user: 123e4567-e89b-12d3-a456-426614174000
```

### Login Failure
```
🟢 Login attempt for: user@example.com
❌ Login exception: Invalid login credentials
❌ Exception type: AuthApiError
❌ Traceback: [full traceback]
```

## Testing Steps

### 1. Start Backend (if not running)
```bash
cd backend
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

### 2. Test Signup via Frontend
1. Visit http://localhost:3000/auth/signup
2. Enter:
   - Email: test123@example.com
   - Password: password123
   - Full Name: Test User
3. Submit form

**Watch the backend console** for debug output

### 3. Test Login via Frontend
1. Visit http://localhost:3000/auth/login
2. Enter same credentials
3. Submit form

**Watch the backend console** for debug output

### 4. Alternative: Test via curl

**Signup:**
```bash
curl -X POST http://localhost:8000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test456@example.com",
    "password": "password123",
    "full_name": "Test User"
  }'
```

**Login:**
```bash
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test456@example.com",
    "password": "password123"
  }'
```

## Common Issues & Solutions

### Issue 1: Email Not Confirmed
**Symptom:** Login fails immediately after signup
**Cause:** Supabase requires email confirmation
**Solution:** 
- Check Supabase dashboard → Authentication → Email Templates
- Disable email confirmation for development:
  - Go to Supabase Dashboard
  - Settings → Authentication
  - Disable "Enable email confirmations"

### Issue 2: Invalid Credentials
**Symptom:** Login fails with "Invalid login credentials"
**Possible Causes:**
1. Wrong password
2. User doesn't exist in Supabase Auth
3. Email confirmation required
4. Supabase credentials incorrect

**Debug Steps:**
1. Check backend console for exact error
2. Check Supabase Dashboard → Authentication → Users
3. Verify user exists
4. Check email_confirmed_at timestamp

### Issue 3: Session is None
**Symptom:** Signup succeeds but session is None
**Cause:** Email confirmation may be required
**Solution:** Disable email confirmation in Supabase settings

## Supabase Configuration

### Check Your Settings

1. **Email Confirmation** (recommended for dev: OFF)
   - Dashboard → Settings → Authentication
   - Email Confirmations section
   - Turn OFF "Enable email confirmations"

2. **Auth Providers**
   - Ensure "Email" provider is enabled

3. **Test User**
   - Go to Authentication → Users
   - Click "Add user" to manually create test user
   - Set password manually

## Expected Behavior

### Successful Signup
1. User created in Supabase Auth
2. JWT token generated
3. Response includes:
   ```json
   {
     "user": {
       "id": "uuid",
       "email": "user@example.com",
       "full_name": "Test User"
     },
     "access_token": "eyJ...",
     "token_type": "bearer"
   }
   ```

### Successful Login
1. Supabase authenticates user
2. JWT token generated
3. Same response format as signup

## What the Debug Output Tells You

| Log Message | Meaning |
|-------------|---------|
| `🔵 Signup attempt` | Signup request received |
| `🟢 Login attempt` | Login request received |
| `User ID: uuid` | User successfully created/authenticated |
| `Session: Present` | Supabase session exists (good) |
| `Session: None` | No session (may indicate email confirmation required) |
| `email_confirmed_at: timestamp` | Email confirmed (good) |
| `email_confirmed_at: N/A` | Email not confirmed yet |
| `✅ JWT token created` | Authentication successful |
| `❌ exception` | Something failed - check error details |

## Next Steps After Testing

1. **If signup works but login fails:**
   - Check the debug output
   - Look for "email_confirmed_at: N/A"
   - Disable email confirmation in Supabase

2. **If both fail:**
   - Check SUPABASE_URL and SUPABASE_KEY in .env
   - Verify Supabase project is active
   - Check Supabase service status

3. **If authentication works:**
   - Remove debug print statements (or keep for development)
   - Test the full user flow
   - Test prompt analysis features

## Quick Fixes

### Disable Email Confirmation
```
1. Go to: https://app.supabase.com/project/YOUR_PROJECT/settings/auth
2. Scroll to "Email Confirmations"
3. Toggle OFF "Enable email confirmations"
4. Save changes
5. Try signup/login again
```

### Reset Password for Test User
```bash
curl -X POST http://localhost:8000/api/auth/reset-password?email=test@example.com
```

### Check Supabase Logs
- Dashboard → Logs → Auth Logs
- Look for recent authentication attempts
- Check for errors

## Status Indicators

- 🔵 Blue = Signup operation
- 🟢 Green = Login operation  
- ✅ Green check = Success
- ❌ Red X = Error/Failure

---

**After testing, share the console output to diagnose the exact issue!**

