import PatientLayout from './PatientLayout';

const STATS = [
  {
    label: 'Total Documents',
    value: '42',
    icon: 'folder',
    accent: 'text-primary bg-primary/10',
    footer: { icon: 'trending_up', text: '2 added this month', className: 'text-primary' },
  },
  {
    label: 'Recent Lab Results',
    value: '12',
    icon: 'biotech',
    accent: 'text-secondary bg-secondary/10',
    footer: { text: 'Last updated: 3 days ago', className: 'text-on-surface-variant' },
  },
  {
    label: 'Active Prescriptions',
    value: '3',
    icon: 'prescriptions',
    accent: 'text-warning bg-warning/10',
    footer: { text: 'View pharmacy details', icon: 'arrow_forward', trailing: true, className: 'text-on-surface-variant' },
  },
];

const DOCUMENTS = [
  {
    name: 'Comprehensive Metabolic Panel',
    meta: 'PDF • 1.2 MB',
    icon: 'description',
    accent: 'text-primary bg-primary/10',
    category: 'Diagnostics',
    date: 'Oct 24, 2023',
    provider: 'Dr. Sarah Jenkins',
  },
  {
    name: 'Lisinopril 10mg Prescription',
    meta: 'PDF • 450 KB',
    icon: 'prescriptions',
    accent: 'text-warning bg-warning/10',
    category: 'Prescription',
    date: 'Sep 15, 2023',
    provider: 'Dr. Michael Chen',
  },
  {
    name: 'Chest X-Ray Report',
    meta: 'DICOM/PDF • 15.4 MB',
    icon: 'radiology',
    accent: 'text-secondary bg-secondary/10',
    category: 'Imaging',
    date: 'Aug 02, 2023',
    provider: 'City Imaging Center',
  },
  {
    name: 'Annual Physical Summary',
    meta: 'PDF • 2.1 MB',
    icon: 'clinical_notes',
    accent: 'text-primary bg-primary/10',
    category: 'Clinical Notes',
    date: 'Jul 11, 2023',
    provider: 'Dr. Sarah Jenkins',
  },
];

export default function MedicalRecords() {
  return (
    <PatientLayout>
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 p-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-h1 tracking-tight text-on-background">Medical Records</h1>
            <p className="mt-2 text-body-default text-on-surface-variant">
              Securely view, download, and manage your health documents.
            </p>
          </div>
          <div className="flex gap-4">
            <button className="flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-on-surface-variant transition-all hover:border-primary/50 hover:text-on-surface">
              <span className="material-symbols-outlined text-xl">filter_list</span>
              <span className="text-body-sm font-medium">Filter</span>
            </button>
            <button className="flex items-center gap-2 rounded-xl bg-primary px-6 py-2 text-on-primary shadow-sm transition-all hover:bg-primary/90">
              <span className="material-symbols-outlined text-xl">upload</span>
              <span className="text-body-sm font-semibold">Upload Document</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {STATS.map((stat) => (
            <div
              key={stat.label}
              className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-surface-container p-6 shadow-sm transition-shadow hover:shadow-md"
            >
              <div>
                <div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-full ${stat.accent}`}>
                  <span className="material-symbols-outlined">{stat.icon}</span>
                </div>
                <p className="text-caption-label uppercase text-on-surface-variant">{stat.label}</p>
                <p className="mt-1 text-stat-number text-on-background">{stat.value}</p>
              </div>
              <div className={`mt-4 flex items-center gap-2 text-body-sm ${stat.footer.className}`}>
                {stat.footer.icon && !stat.footer.trailing && (
                  <span className="material-symbols-outlined text-sm">{stat.footer.icon}</span>
                )}
                <span>{stat.footer.text}</span>
                {stat.footer.icon && stat.footer.trailing && (
                  <span className="material-symbols-outlined ml-auto text-sm">{stat.footer.icon}</span>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="overflow-hidden rounded-2xl border border-border bg-surface-container shadow-sm">
          <div className="border-b border-border px-6 py-4">
            <h2 className="text-h3 text-on-background">Recent Documents</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-border">
                  <th className="w-5/12 px-6 py-4 text-caption-label uppercase tracking-wider text-on-surface-variant">
                    Document Name
                  </th>
                  <th className="w-2/12 px-6 py-4 text-caption-label uppercase tracking-wider text-on-surface-variant">
                    Category
                  </th>
                  <th className="w-2/12 px-6 py-4 text-caption-label uppercase tracking-wider text-on-surface-variant">
                    Date
                  </th>
                  <th className="w-2/12 px-6 py-4 text-caption-label uppercase tracking-wider text-on-surface-variant">
                    Provider
                  </th>
                  <th className="w-1/12 px-6 py-4 text-right text-caption-label uppercase tracking-wider text-on-surface-variant">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {DOCUMENTS.map((doc) => (
                  <tr key={doc.name} className="group transition-colors hover:bg-background/50">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${doc.accent}`}>
                          <span className="material-symbols-outlined">{doc.icon}</span>
                        </div>
                        <div>
                          <p className="truncate font-medium text-on-surface">{doc.name}</p>
                          <p className="truncate text-caption-label text-on-surface-variant">{doc.meta}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center rounded-full bg-surface-container-high px-2.5 py-1 text-xs font-medium text-on-surface">
                        {doc.category}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-body-sm text-on-surface-variant">{doc.date}</td>
                    <td className="px-6 py-4 text-body-sm text-on-surface-variant">{doc.provider}</td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2 opacity-0 transition-opacity group-hover:opacity-100">
                        <button
                          title="View"
                          className="rounded-lg p-2 text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-primary"
                        >
                          <span className="material-symbols-outlined text-[20px]">visibility</span>
                        </button>
                        <button
                          title="Download"
                          className="rounded-lg p-2 text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-primary"
                        >
                          <span className="material-symbols-outlined text-[20px]">download</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between border-t border-border px-6 py-4">
            <span className="text-caption-label text-on-surface-variant">Showing 1 to 4 of 42 entries</span>
            <div className="flex gap-2">
              <button
                disabled
                className="rounded-lg border border-border px-3 py-1.5 text-body-sm text-on-surface-variant opacity-50"
              >
                Previous
              </button>
              <button className="rounded-lg border border-border px-3 py-1.5 text-body-sm text-on-surface-variant transition-colors hover:border-primary/50 hover:text-on-surface">
                Next
              </button>
            </div>
          </div>
        </div>
      </div>
    </PatientLayout>
  );
}
