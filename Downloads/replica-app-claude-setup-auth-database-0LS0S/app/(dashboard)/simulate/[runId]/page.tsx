import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { Header } from '@/components/dashboard/Header';
import { SimulationDetailView } from '@/components/simulations/SimulationDetailView';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

interface PageProps {
  params: Promise<{ runId: string }> | { runId: string };
}

export default async function SimulationDetailPage({ params }: PageProps) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const resolvedParams = await Promise.resolve(params);
  const runId = resolvedParams.runId;

  return (
    <>
      <Header title="Simulation Details" />
      <div className="p-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-6">
            <Link
              href="/simulate"
              className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Simulations
            </Link>

            <h1 className="text-2xl font-semibold text-gray-900">Simulation #{runId}</h1>
            <p className="mt-1 text-gray-600">
              View detailed results and summary for this simulation run
            </p>
          </div>

          <SimulationDetailView runId={parseInt(runId)} />
        </div>
      </div>
    </>
  );
}
