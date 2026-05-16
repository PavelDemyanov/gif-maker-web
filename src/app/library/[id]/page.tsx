import { Viewer } from '@/components/library/Viewer';
import { JobsProvider } from '@/lib/jobsContext';

export default function ViewerPage({ params }: { params: { id: string } }) {
  return (
    <JobsProvider>
      <Viewer id={params.id} />
    </JobsProvider>
  );
}
