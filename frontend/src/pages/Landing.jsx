import { Link } from 'react-router-dom';

export default function Landing() {
  return (
    <div className="mx-auto flex max-w-4xl flex-col items-center gap-6 px-6 py-24 text-center">
      <span className="rounded-full bg-brand-100 px-4 py-1 text-sm font-medium text-brand-700">
        Healthcare, simplified
      </span>
      <h1 className="text-4xl font-semibold text-slate-900 sm:text-5xl">
        Book trusted doctors near you, in minutes.
      </h1>
      <p className="max-w-2xl text-slate-500">
        Zoheaca connects patients and doctors for clinic visits — search by specialty, check availability,
        and book with confidence.
      </p>
      <div className="flex gap-3">
        <Link
          to="/register"
          className="rounded-md bg-brand-600 px-6 py-3 text-sm font-medium text-white hover:bg-brand-700"
        >
          Get started
        </Link>
        <Link
          to="/login"
          className="rounded-md border border-slate-300 px-6 py-3 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          Log in
        </Link>
      </div>
    </div>
  );
}
