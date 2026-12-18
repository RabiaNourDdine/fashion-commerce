'use server';

import { revalidatePath } from 'next/cache';
import { done } from '../../../lib/feedback';
import { staffSession } from '../../../lib/session';

/** Status change through the database (permission, transition rules and stock effects live there). */
export async function changeStatus(form: FormData) {
  const id = String(form.get('order_id'));
  const to = String(form.get('to_status'));
  const reason = String(form.get('reason') ?? '').trim() || null;
  const { supabase } = await staffSession();
  const { error } = await supabase.rpc('order_transition', {
    p_order_id: id,
    p_to_status: to,
    p_reason: reason ?? undefined,
  });
  revalidatePath(`/orders/${id}`);
  done(`/orders/${id}`, error);
}

export async function addNote(form: FormData) {
  const id = String(form.get('order_id'));
  const kind = form.get('kind') === 'confirmation_call' ? 'confirmation_call' : 'internal';
  const outcome = String(form.get('call_outcome') ?? '') || undefined;
  const body = String(form.get('body') ?? '').trim();
  const { supabase } = await staffSession();
  const { error } = body
    ? await supabase.rpc('order_add_note', {
        p_order_id: id,
        p_kind: kind,
        p_body: body,
        p_call_outcome: kind === 'confirmation_call' ? outcome : undefined,
      })
    : { error: { message: 'empty_note' } };
  revalidatePath(`/orders/${id}`);
  done(`/orders/${id}`, error);
}
