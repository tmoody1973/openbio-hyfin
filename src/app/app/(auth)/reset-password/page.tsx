'use client';

import { GradientButton } from '@/components/ui/gradient-button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import OpenBioLogo from '@/public/openbio.png';
import { useSignIn } from '@clerk/nextjs';
import { Loader2 } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type SyntheticEvent, useState } from 'react';

export default function ResetPasswordPage() {
  const router = useRouter();
  const { signIn, fetchStatus } = useSignIn();
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');

  const handleRequestReset = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

    const { error: createError } = await signIn.create({ identifier: email });
    if (createError) {
      setError(createError.message);
      return;
    }

    const { error: sendError } = await signIn.resetPasswordEmailCode.sendCode();
    if (sendError) {
      setError(sendError.message);
      return;
    }
    setStep('reset');
  };

  const handleResetPassword = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setError('');

    const { error: verifyError } =
      await signIn.resetPasswordEmailCode.verifyCode({ code });
    if (verifyError) {
      setError(verifyError.message);
      return;
    }

    const { error: submitError } =
      await signIn.resetPasswordEmailCode.submitPassword({
        password: newPassword,
      });
    if (submitError) {
      setError(submitError.message);
      return;
    }

    if (signIn.status === 'complete') {
      await signIn.finalize({
        navigate: ({ decorateUrl }) => {
          const url = decorateUrl('/app');
          if (url.startsWith('http')) {
            window.location.href = url;
          } else {
            router.push(url);
          }
        },
      });
    }
  };

  const loading = fetchStatus === 'fetching';

  return (
    <div className="w-full max-w-md animate-fade-up rounded-2xl border border-border/50 bg-card p-8 shadow-lg">
      <div className="mb-8 flex flex-col items-center">
        <Link href="/">
          <Image src={OpenBioLogo} alt="OpenBio" width={48} height={48} />
        </Link>
        <h1 className="mt-4 font-cal text-2xl">
          {step === 'reset' ? 'Choose a new password' : 'Reset your password'}
        </h1>
        <p className="mt-1 text-center text-muted-foreground text-sm">
          {step === 'reset'
            ? `Enter the code we sent to ${email} and your new password`
            : "We'll send a reset code to your email"}
        </p>
      </div>

      {step === 'reset' ? (
        <form onSubmit={handleResetPassword} className="flex flex-col gap-y-5">
          <div className="space-y-2">
            <Label htmlFor="code">Reset code</Label>
            <Input
              id="code"
              type="text"
              inputMode="numeric"
              placeholder="123456"
              className="h-11 rounded-xl"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="newPassword">New password</Label>
            <Input
              id="newPassword"
              type="password"
              placeholder="••••••••"
              className="h-11 rounded-xl"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={8}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Confirm new password</Label>
            <Input
              id="confirmPassword"
              type="password"
              placeholder="••••••••"
              className="h-11 rounded-xl"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={8}
            />
          </div>
          {error && (
            <p className="rounded-xl bg-destructive/10 px-3 py-2 text-destructive text-sm">
              {error}
            </p>
          )}
          <GradientButton
            type="submit"
            disabled={loading}
            className="mt-1 w-full"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              'Reset password'
            )}
          </GradientButton>
        </form>
      ) : (
        <form onSubmit={handleRequestReset} className="flex flex-col gap-y-5">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              className="h-11 rounded-xl"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          {error && (
            <p className="rounded-xl bg-destructive/10 px-3 py-2 text-destructive text-sm">
              {error}
            </p>
          )}
          <GradientButton
            type="submit"
            disabled={loading}
            className="mt-1 w-full"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              'Send reset code'
            )}
          </GradientButton>
        </form>
      )}

      <p className="mt-6 text-center text-muted-foreground text-sm">
        Remember your password?{' '}
        <Link
          href="/app/sign-in"
          className="font-medium text-foreground underline underline-offset-4 hover:text-violet-600"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
