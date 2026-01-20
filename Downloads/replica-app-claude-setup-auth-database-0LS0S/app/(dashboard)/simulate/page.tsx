import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { Header } from '@/components/dashboard/Header';
import { SimulationForm } from '@/components/simulations/SimulationForm';
import { PastSimulations } from '@/components/simulations/PastSimulations';

export default async function SimulatePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  return (
    <>
      <Header title="Run Simulation" />
      <div className="p-8">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8">
            <h1 className="text-2xl font-semibold text-gray-900">Run Simulation</h1>
            <p className="mt-1 text-gray-600">
              Configure and trigger a simulation workflow to compare control and treatment URLs
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Simulation Form */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <SimulationForm />
            </div>

            {/* Past Simulations */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <PastSimulations />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}