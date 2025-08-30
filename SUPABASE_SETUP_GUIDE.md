# Supabase Integration Setup Guide

This document provides step-by-step instructions to integrate this Mortgage vs SIP application with Supabase for data persistence and user management.

## Prerequisites

- A Supabase account (free tier available)
- Node.js and npm installed
- The mortgage-vs-sip-app project set up locally

## Step 1: Create a Supabase Project

1. **Sign up/Login to Supabase**
   - Visit [https://supabase.com](https://supabase.com)
   - Click "Sign up" or "Sign in" if you already have an account
   - Use GitHub, Google, or email authentication

2. **Create a New Project**
   - Click "New Project" in your dashboard
   - Choose your organization
   - Enter project details:
     - **Name**: `mortgage-sip-analyzer`
     - **Database Password**: Choose a strong password (save this!)
     - **Region**: Select the region closest to your users
   - Click "Create new project"
   - Wait for the project to be set up (2-3 minutes)

## Step 2: Get Project Credentials

1. **Navigate to Project Settings**
   - Go to your project dashboard
   - Click on "Settings" in the left sidebar
   - Click on "API" tab

2. **Copy Required Credentials**
   - **Project URL**: Copy the "Project URL" (looks like `https://xxxxx.supabase.co`)
   - **API Key**: Copy the "anon public" key (this is safe to use in frontend)
   - **Service Role Key**: Copy the "service_role" key (keep this secret!)

## Step 3: Set Up Database Tables

1. **Open SQL Editor**
   - In your Supabase dashboard, click "SQL Editor" in the left sidebar
   - Click "New query"

2. **Create Tables**
   - Copy and paste the following SQL to create required tables:

```sql
-- Create table for encrypted mortgage scenarios
CREATE TABLE IF NOT EXISTS mortgage_scenarios (
    id TEXT PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id),
    encrypted_data TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create table for mutual fund analyses
CREATE TABLE IF NOT EXISTS mf_analyses (
    id TEXT PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id),
    fund_id TEXT,
    analysis_json JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_mortgage_scenarios_user_id ON mortgage_scenarios(user_id);
CREATE INDEX IF NOT EXISTS idx_mortgage_scenarios_created_at ON mortgage_scenarios(created_at);
CREATE INDEX IF NOT EXISTS idx_mf_analyses_user_id ON mf_analyses(user_id);
CREATE INDEX IF NOT EXISTS idx_mf_analyses_fund_id ON mf_analyses(fund_id);
CREATE INDEX IF NOT EXISTS idx_mf_analyses_created_at ON mf_analyses(created_at);

-- Set up Row Level Security (RLS)
ALTER TABLE mortgage_scenarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE mf_analyses ENABLE ROW LEVEL SECURITY;

-- Create policies for mortgage_scenarios
CREATE POLICY "Users can insert their own scenarios" ON mortgage_scenarios
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own scenarios" ON mortgage_scenarios
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own scenarios" ON mortgage_scenarios
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own scenarios" ON mortgage_scenarios
    FOR DELETE USING (auth.uid() = user_id);

-- Create policies for mf_analyses
CREATE POLICY "Users can insert their own analyses" ON mf_analyses
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own analyses" ON mf_analyses
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own analyses" ON mf_analyses
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own analyses" ON mf_analyses
    FOR DELETE USING (auth.uid() = user_id);

-- Create a function to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_mortgage_scenarios_updated_at 
    BEFORE UPDATE ON mortgage_scenarios 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_mf_analyses_updated_at 
    BEFORE UPDATE ON mf_analyses 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

3. **Run the Query**
   - Click "Run" to execute the SQL
   - Verify that tables are created successfully

## Step 4: Configure Environment Variables

1. **Create Environment File**
   - In your project root, create/update `.env.local`:

```bash
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
```

2. **Replace Placeholder Values**
   - Replace `your-project-id` with your actual Supabase project URL
   - Replace `your-anon-key-here` with your actual anon key
   - Replace `your-service-role-key-here` with your actual service role key

3. **Update .gitignore**
   - Ensure `.env.local` is in your `.gitignore` file:

```
# Environment variables
.env
.env.local
.env.production
.env.*.local
```

## Step 5: Test the Integration

1. **Restart Development Server**
   ```bash
   npm run dev
   ```

2. **Test Mortgage Planner**
   - Go to `/mortgage-planner`
   - Enter some data
   - Try saving a scenario
   - Verify it saves successfully

3. **Test MF Analyzer**
   - Go to `/mf-analyzer`
   - Upload or paste CSV data
   - Try saving an analysis
   - Verify it saves successfully

## Step 6: Optional - Enable Authentication

If you want user authentication (recommended for production):

1. **Enable Auth Providers**
   - In Supabase dashboard, go to "Authentication" > "Providers"
   - Enable providers you want (Email, Google, GitHub, etc.)

2. **Configure Auth Settings**
   - Set site URL to your domain
   - Configure redirect URLs for production

3. **Update Application Code**
   - The application already includes auth support
   - Users will be able to save and retrieve their own data

## Step 7: Production Deployment

1. **Environment Variables**
   - Add the same environment variables to your production hosting service
   - Ensure HTTPS is enabled for your domain

2. **Domain Configuration**
   - In Supabase dashboard, go to "Authentication" > "URL Configuration"
   - Add your production domain to allowed origins

3. **Database Backup**
   - Set up automated backups in Supabase dashboard
   - Consider upgrading to a paid plan for better backup retention

## Troubleshooting

### Common Issues

1. **"Invalid API key" Error**
   - Double-check your environment variables
   - Ensure you're using the correct project URL and anon key
   - Restart your development server after changing env vars

2. **Database Connection Issues**
   - Verify your project is fully deployed (check Supabase dashboard)
   - Ensure your SQL queries ran successfully
   - Check the database tab for table creation

3. **Permission Errors**
   - Verify Row Level Security policies are set up correctly
   - Check that user authentication is working if enabled

4. **Data Not Saving**
   - Check browser console for errors
   - Verify network tab shows successful API calls
   - Ensure your database tables have correct structure

### Getting Help

- **Supabase Documentation**: [https://supabase.com/docs](https://supabase.com/docs)
- **Supabase Discord**: Join their community for real-time help
- **GitHub Issues**: Check the Supabase GitHub repository for known issues

## Security Best Practices

1. **API Keys**
   - Never commit API keys to version control
   - Use different keys for development and production
   - Rotate keys periodically

2. **Row Level Security**
   - Always enable RLS on tables with user data
   - Test your policies thoroughly
   - Use the principle of least privilege

3. **Environment Variables**
   - Use `.env.local` for local development
   - Configure environment variables in your hosting platform
   - Never expose service role keys to the frontend

## Maintenance

1. **Regular Backups**
   - Set up automated backups
   - Test restore procedures periodically
   - Keep backups for sufficient retention period

2. **Monitoring**
   - Monitor database usage and performance
   - Set up alerts for errors or high usage
   - Review query performance regularly

3. **Updates**
   - Keep Supabase client libraries updated
   - Review Supabase changelog for breaking changes
   - Test updates in staging environment first

---

**Congratulations!** Your Mortgage vs SIP application is now integrated with Supabase. Users can save their scenarios and analyses, and the data persists across sessions.
