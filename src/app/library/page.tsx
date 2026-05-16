import { Library } from '@/components/library/Library';
import { JobsProvider } from '@/lib/jobsContext';

export default function LibraryPage() {
  return (
    <JobsProvider>
      <Library />
    </JobsProvider>
  );
}
