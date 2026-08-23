import PatientLayout from './PatientLayout';
import ComingSoon from '../../components/ComingSoon';

export default function PatientComingSoon({ title, description, icon }) {
  return (
    <PatientLayout>
      <ComingSoon title={title} description={description} icon={icon} />
    </PatientLayout>
  );
}
