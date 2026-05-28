'use client';

import { useBentoHistory } from '@/app/[link]/_components/bento-history';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import type { BentoSchema } from '@/types';
import { api } from '@convex/_generated/api';
import { useMutation } from 'convex/react';
import { Trash2 } from 'lucide-react';
import { useParams } from 'next/navigation';
import type * as z from 'zod';

export default function DeleteButton({
  bento,
}: {
  bento: z.infer<typeof BentoSchema>;
}) {
  const { link } = useParams<{ link: string }>();
  const { pushSnapshot } = useBentoHistory();

  const deleteBento = useMutation(api.links.deleteBento);

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          className="flex items-center justify-center rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/15 hover:text-destructive active:scale-95"
          onClick={() => {
            pushSnapshot();
            deleteBento({
              slug: link,
              bentoId: bento.id,
            });
          }}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="text-xs">
        Delete
      </TooltipContent>
    </Tooltip>
  );
}
