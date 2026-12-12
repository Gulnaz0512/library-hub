'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

export function useLibraryMutation<T, R>(mutationFn: (value: T) => Promise<R>, onSuccess: (result: R) => void) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async result => {
      await client.invalidateQueries();
      onSuccess(result);
    },
    onError: async () => { await client.invalidateQueries(); },
  });
}
