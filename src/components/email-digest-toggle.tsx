'use client';

import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/use-toast';
import { api } from '@convex/_generated/api';
import { useMutation } from 'convex/react';
import { useState } from 'react';

export default function EmailDigestToggle({
  defaultEnabled,
}: {
  defaultEnabled: boolean;
}) {
  const [enabled, setEnabled] = useState(defaultEnabled);
  const updateEmailDigest = useMutation(api.users.updateEmailDigest);

  const handleToggle = async (checked: boolean) => {
    const { emailDigest } = await updateEmailDigest({ enabled: checked });
    setEnabled(emailDigest);
    toast({
      title: emailDigest ? 'Digest enabled' : 'Digest disabled',
      description: emailDigest
        ? 'You will receive weekly analytics emails.'
        : 'You will no longer receive digest emails.',
    });
  };

  return (
    <div className="flex items-center justify-between">
      <div className="space-y-0.5">
        <Label htmlFor="email-digest">Weekly analytics digest</Label>
        <p className="text-muted-foreground text-xs">
          Receive a weekly summary of your profile views, clicks, and
          subscribers.
        </p>
      </div>
      <Switch
        id="email-digest"
        checked={enabled}
        onCheckedChange={handleToggle}
      />
    </div>
  );
}
