import { Converter } from '@/components/converter/Converter';
import { JobsProvider } from '@/lib/jobsContext';

export default function Page() {
  return (
    <JobsProvider>
      <Converter />
    </JobsProvider>
  );
}
