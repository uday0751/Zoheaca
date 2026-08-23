import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Apple } from 'lucide-react';
import { login } from '../../features/auth/authSlice';
import PasswordInput from '../../components/PasswordInput';
import AuthLayout from '../../components/AuthLayout';
import GoogleIcon from '../../components/GoogleIcon';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

const TEST_CREDENTIALS = [
  { role: 'Patient', email: 'patient@zoheaca.com', password: 'Patient@123' },
  { role: 'Hospital', email: 'hospital@zoheaca.com', password: 'Hospital@123' },
  { role: 'Staff', email: 'staff@zoheaca.com', password: 'Staff@123' },
  { role: 'Doctor', email: 'doctor@zoheaca.com', password: 'Doctor@123' },
  { role: 'Admin', email: 'admin@zoheaca.com', password: 'Admin@123' },
];

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { status, error } = useSelector((state) => state.auth);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = await dispatch(login(form));
    if (login.fulfilled.match(result)) {
      navigate(`/${result.payload.user.role}`);
    }
  };

  return (
    <AuthLayout title="Welcome back" switchText="New here?" switchLinkText="Create an account" switchTo="/register">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            required
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <a href="#" className="text-body-sm text-primary hover:underline">
              Forgot password?
            </a>
          </div>
          <PasswordInput
            id="password"
            required
            placeholder="Enter your password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </div>

        {error && <p className="text-body-sm text-destructive">{error}</p>}

        <Button type="submit" variant="gradient" size="lg" disabled={status === 'loading'} className="mt-2">
          {status === 'loading' ? 'Logging in…' : 'Log in'}
        </Button>
      </form>

      <div className="mt-6 flex items-center gap-3 text-caption-label uppercase text-on-surface-variant">
        <span className="h-px flex-1 bg-border" />
        Or continue with
        <span className="h-px flex-1 bg-border" />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <Button type="button" variant="outline" size="lg" disabled title="Coming soon">
          <GoogleIcon /> Google
        </Button>
        <Button type="button" variant="outline" size="lg" disabled title="Coming soon">
          <Apple className="h-4 w-4" /> Apple
        </Button>
      </div>

      <details className="mt-6 rounded-lg border border-border bg-surface-container-high p-3 text-body-sm text-on-surface-variant">
        <summary className="cursor-pointer text-caption-label uppercase text-on-surface-variant">
          Test login credentials
        </summary>
        <ul className="mt-2 space-y-1">
          {TEST_CREDENTIALS.map((cred) => (
            <li key={cred.email}>
              <span className="font-medium text-on-surface">{cred.role}:</span> {cred.email} / {cred.password}
            </li>
          ))}
        </ul>
      </details>
    </AuthLayout>
  );
}
