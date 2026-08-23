import { Link } from 'react-router-dom';
import AuthShowcase from './AuthShowcase';

export default function AuthLayout({ title, switchText, switchLinkText, switchTo, children }) {
  return (
    <div className="grid min-h-screen w-full grid-cols-1 lg:grid-cols-2">
      <div className="hidden lg:block">
        <AuthShowcase />
      </div>

      <div className="flex flex-col justify-center bg-background px-6 py-10 sm:px-12 lg:py-16">
        <div className="mx-auto w-full max-w-sm">
          <h1 className="text-h1-mobile text-on-background lg:text-h1">{title}</h1>
          <p className="mt-3 text-body-sm text-on-surface-variant">
            {switchText}{' '}
            <Link to={switchTo} className="font-medium text-primary hover:underline">
              {switchLinkText}
            </Link>
          </p>

          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
