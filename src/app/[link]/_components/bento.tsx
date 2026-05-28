'use client';

import BentoCard from '@/components/bento/card';
import type { ProfileLink } from '@/lib/convex-types';
import { api } from '@convex/_generated/api';
import { useQuery } from 'convex/react';
import { useParams } from 'next/navigation';
import BentoLayout from './bento-layout';
import { usePreview } from './preview-context';

export default function Bento({
  profileLink: initialData,
}: { profileLink: ProfileLink }) {
  const { link } = useParams<{ link: string }>();
  const { preview } = usePreview();

  const profileLink =
    useQuery(api.links.getBySlug, { slug: link }) ?? initialData;

  if (!profileLink) {
    return null;
  }

  return (
    <BentoLayout>
      {profileLink.bento.map((b, i) => (
        <div key={b.id}>
          <div
            className="h-full w-full animate-fade-up"
            style={{ animationDelay: `${i * 75}ms` }}
          >
            <BentoCard
              bento={b}
              editable={profileLink.isOwner && !preview}
              linkId={profileLink._id}
            />
          </div>
        </div>
      ))}
    </BentoLayout>
  );
}
