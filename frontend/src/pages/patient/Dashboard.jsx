import PatientLayout from './PatientLayout';
import ComingSoon from '../../components/ComingSoon';

export default function Dashboard() {
  return (
    <PatientLayout>
      <ComingSoon
        title="Dashboard"
        description="This is empty for now — we'll build it out soon."
        icon="space_dashboard"
      />
    </PatientLayout>
  );
}
