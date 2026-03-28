<script lang="ts">
  import { ClientFormHandler, type FormState } from 'skimpleton-forms';
  import { textInputSchema } from './schema.js';
  import type z from 'zod';

  type Props = {
    actionData: FormState<typeof textInputSchema> | null;
    savedData?: z.infer<typeof textInputSchema>;
  };
  let { actionData, savedData }: Props = $props();
  // svelte-ignore state_referenced_locally
  const form = new ClientFormHandler(
    textInputSchema,
    actionData
      ? actionData
      : {
          data: savedData || { name: '' },
          errors: {}
        }
  );
</script>

<div class="grid lg:grid-cols-2">
  <form {...form.attributes} class="w-full space-y-4 sm:w-sm">
    <div class="space-y-1">
      <label class="control-label" for={form.field('name').attributes.id}>
        Name
      </label>
      <input class="control" type="text" {...form.field('name').attributes} />
      {#if form.field('name').error}
        <div class="control-error">
          {form.field('name').error}
        </div>
      {/if}
    </div>

    <div>
      <button type="submit" class="button primary" disabled={form.submitting}>
        {form.submitting ? 'Submitting…' : 'Submit'}
      </button>
    </div>
  </form>
  <div>
    <pre>{JSON.stringify(form.data, null, 2)}</pre>
  </div>
</div>
