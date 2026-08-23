import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Apple } from 'lucide-react';
import { register } from '../../features/auth/authSlice';
import PasswordInput from '../../components/PasswordInput';
import AuthLayout from '../../components/AuthLayout';
import GoogleIcon from '../../components/GoogleIcon';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';

export default function Register() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: 'patient',
    profileType: 'hospital',
    facilityName: '',
    address: '',
  });
  const [agreed, setAgreed] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { status, error } = useSelector((state) => state.auth);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = await dispatch(register(form));
    if (register.fulfilled.match(result)) {
      navigate(`/${result.payload.user.role}`);
    }
  };

  const isHospital = form.role === 'hospital';

  return (
    <AuthLayout
      title="Create an account"
      switchText="Already have an account?"
      switchLinkText="Log in"
      switchTo="/login"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex gap-3">
          {[
            { value: 'patient', label: 'Patient' },
            { value: 'hospital', label: 'Hospital / Clinic' },
          ].map((r) => (
            <button
              type="button"
              key={r.value}
              onClick={() => setForm({ ...form, role: r.value })}
              className={`flex-1 rounded-md border px-3 py-2 text-body-sm font-medium ${
                form.role === r.value
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border text-on-surface-variant'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        {isHospital && (
          <div className="flex gap-3">
            {['hospital', 'clinic'].map((t) => (
              <button
                type="button"
                key={t}
                onClick={() => setForm({ ...form, profileType: t })}
                className={`flex-1 rounded-md border px-3 py-2 text-body-sm font-medium capitalize ${
                  form.profileType === t
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border text-on-surface-variant'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="name">{isHospital ? 'Your name' : 'Full name'}</Label>
          <Input
            id="name"
            required
            placeholder={isHospital ? 'Your name' : 'Full name'}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </div>

        {isHospital && (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="facilityName">{form.profileType === 'clinic' ? 'Clinic name' : 'Hospital name'}</Label>
              <Input
                id="facilityName"
                required
                placeholder={form.profileType === 'clinic' ? 'Clinic name' : 'Hospital name'}
                value={form.facilityName}
                onChange={(e) => setForm({ ...form, facilityName: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="address">Address</Label>
              <Input
                id="address"
                required
                placeholder="Address"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>
          </>
        )}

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
          <Label htmlFor="phone">Phone</Label>
          <Input
            id="phone"
            placeholder="Phone"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <PasswordInput
            id="password"
            required
            minLength={8}
            placeholder="Enter your password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </div>

        <div className="flex items-center gap-2">
          <Checkbox id="terms" checked={agreed} onCheckedChange={(v) => setAgreed(v === true)} required />
          <Label htmlFor="terms" className="cursor-pointer font-normal text-on-surface">
            I agree to the{' '}
            <a href="#" className="text-primary hover:underline">
              Terms &amp; Conditions
            </a>
          </Label>
        </div>

        {error && <p className="text-body-sm text-destructive">{error}</p>}

        <Button type="submit" variant="gradient" size="lg" disabled={status === 'loading' || !agreed} className="mt-1">
          {status === 'loading' ? 'Creating account…' : 'Create account'}
        </Button>
      </form>

      <div className="mt-6 flex items-center gap-3 text-caption-label uppercase text-on-surface-variant">
        <span className="h-px flex-1 bg-border" />
        Or register with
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
    </AuthLayout>
  );
}
