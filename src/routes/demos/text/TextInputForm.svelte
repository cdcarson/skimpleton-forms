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
      <label class="control-label" for={form.field('name').attributes({ touchOn: 'blur' }).id}>
        Name
      </label>
      <input class="control" type="text" {...form.field('name').attributes({ touchOn: 'blur' })} />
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
  <div class="space-y-4">
    <div>
      <h3 class="text-sm font-semibold">Data</h3>
      <pre class="w-full max-w-full overflow-x-scroll text-xs">{JSON.stringify(
          form.data,
          null,
          2
        )}</pre>
    </div>
    <div>
      <h3 class="text-sm font-semibold">Errors</h3>
      <pre class="w-full max-w-full overflow-x-scroll text-xs">{JSON.stringify(
          form.errors,
          null,
          2
        )}</pre>
    </div>
    <div>
      <h3 class="text-sm font-semibold">Shown Errors</h3>
      <pre class="w-full max-w-full overflow-x-scroll text-xs">{JSON.stringify(
          form.shownErrors,
          null,
          2
        )}</pre>
    </div>
  </div>
</div>
