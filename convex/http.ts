import type { WebhookEvent } from '@clerk/nextjs/server';
import { httpRouter } from 'convex/server';
import { Webhook } from 'svix';
import { internal } from './_generated/api';
import { httpAction } from './_generated/server';

const http = httpRouter();

http.route({
  path: '/clerk-users-webhook',
  method: 'POST',
  handler: httpAction(async (ctx, request) => {
    const event = await validateRequest(request);
    if (!event) {
      return new Response('Invalid webhook signature', { status: 400 });
    }

    if (event.type === 'user.created' || event.type === 'user.updated') {
      const data = event.data;
      const primary = data.email_addresses.find(
        (e) => e.id === data.primary_email_address_id
      );
      const email =
        primary?.email_address ?? data.email_addresses[0]?.email_address ?? '';
      const name = [data.first_name, data.last_name]
        .filter((part) => part)
        .join(' ')
        .trim();

      await ctx.runMutation(internal.users.upsertFromClerk, {
        clerkId: data.id,
        email,
        name: name || undefined,
        image: data.image_url || undefined,
      });
    } else if (event.type === 'user.deleted') {
      const clerkId = event.data.id;
      if (clerkId) {
        await ctx.runMutation(internal.users.deleteFromClerk, { clerkId });
      }
    }

    return new Response(null, { status: 200 });
  }),
});

async function validateRequest(req: Request): Promise<WebhookEvent | null> {
  const payload = await req.text();
  const svixId = req.headers.get('svix-id');
  const svixTimestamp = req.headers.get('svix-timestamp');
  const svixSignature = req.headers.get('svix-signature');
  const secret = process.env.CLERK_WEBHOOK_SIGNING_SECRET;

  if (!(svixId && svixTimestamp && svixSignature && secret)) {
    return null;
  }

  const wh = new Webhook(secret);
  try {
    return wh.verify(payload, {
      'svix-id': svixId,
      'svix-timestamp': svixTimestamp,
      'svix-signature': svixSignature,
    }) as WebhookEvent;
  } catch {
    return null;
  }
}

export default http;
