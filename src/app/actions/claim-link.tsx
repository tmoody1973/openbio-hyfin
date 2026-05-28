'use server';

import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';

export const claimLink = async (link: string) => {
  const { userId } = await auth();
  if (!userId) {
    return redirect(
      `/app/sign-up?redirectUrl=/create-link?link=${link.toLowerCase()}`
    );
  }
  redirect(`/create-link?link=${link.toLowerCase()}`);
};
