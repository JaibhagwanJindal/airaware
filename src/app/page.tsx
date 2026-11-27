import { AirAwareDashboard } from '@/components/dashboard/AirAwareDashboard';
import {
  demoChecklistActions,
  demoCommunityInitiatives,
  demoEducationNotes,
  demoLocations,
  demoRecommendations,
} from '@/lib/demo-data';

export default function HomePage() {
  return (
    <AirAwareDashboard
      locations={demoLocations}
      recommendations={demoRecommendations}
      checklistActions={demoChecklistActions}
      initiatives={demoCommunityInitiatives}
      educationNotes={demoEducationNotes}
    />
  );
}
