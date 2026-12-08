'use client';

import { startTransition, useActionState } from 'react';

export default function usePreservedAction(serverAction, permalink) {
  const [state, action, pending] = useActionState(serverAction, null, permalink);

  // Dispatch directly so a server validation error does not reset the form controls.
  function onSubmit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => action(data));
  }

  return { state, pending, form: { action, onSubmit } };
}
