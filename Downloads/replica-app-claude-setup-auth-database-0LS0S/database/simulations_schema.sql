-- Simulations table for tracking A/B test simulations
CREATE TABLE IF NOT EXISTS public.simulations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  
  -- Simulation inputs
  control_url TEXT NOT NULL,
  treatment_url TEXT NOT NULL,
  task TEXT NOT NULL,
  termination TEXT NOT NULL,
  metrics_json TEXT NOT NULL,
  attributes_json TEXT NOT NULL,
  personas_json TEXT NOT NULL,
  url_purpose TEXT NOT NULL,
  num_runs INTEGER DEFAULT 2,
  
  -- Workflow tracking
  github_workflow_run_id BIGINT,
  github_workflow_run_url TEXT,
  workflow_status TEXT DEFAULT 'pending', -- pending, running, completed, failed, cancelled
  workflow_conclusion TEXT, -- success, failure, cancelled, etc.
  
  -- Results
  results_json JSONB, -- Stores the full results.json from the workflow
  control_metrics JSONB, -- Aggregated control metrics
  treatment_metrics JSONB, -- Aggregated treatment metrics
  statistical_significance JSONB, -- P-values, confidence intervals, etc.
  
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Error handling
  error_message TEXT,
  
  CONSTRAINT valid_workflow_status CHECK (workflow_status IN ('pending', 'running', 'completed', 'failed', 'cancelled'))
);

CREATE INDEX idx_simulations_user ON public.simulations(user_id);
CREATE INDEX idx_simulations_created ON public.simulations(created_at DESC);
CREATE INDEX idx_simulations_status ON public.simulations(workflow_status);
CREATE INDEX idx_simulations_workflow_run ON public.simulations(github_workflow_run_id) WHERE github_workflow_run_id IS NOT NULL;

ALTER TABLE public.simulations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own simulations" ON public.simulations
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own simulations" ON public.simulations
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own simulations" ON public.simulations
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own simulations" ON public.simulations
  FOR DELETE USING (auth.uid() = user_id);

-- Trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_simulations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER simulations_updated_at
  BEFORE UPDATE ON public.simulations
  FOR EACH ROW
  EXECUTE FUNCTION update_simulations_updated_at();
