<script lang="ts">
  import { ClientFormHandler, type FormState } from 'skimpleton-forms';
  import type z from 'zod';
  import { filesSchema } from './schema.js';

  type Props = {
    actionData: FormState<typeof filesSchema> | null;
  };

  let { actionData }: Props = $props();

  // svelte-ignore state_referenced_locally
  const form = new ClientFormHandler(
    filesSchema,
    actionData ?? { data: {} as z.infer<typeof filesSchema>, errors: {} }
  );
</script>

<form
  method="POST"
  novalidate
  class="w-full space-y-4 sm:w-sm"
  enctype="multipart/form-data"
  {...form.attributes}
>
  <div class="space-y-1">
    <label class="control-label" for={form.field('oneFile').file().id}>
      Single File
    </label>
    <input
      class="control"
      type="file"
      {...form.field('oneFile').file()}
    />
    {#if form.field('oneFile').error}
      <div class="control-error">
        {form.field('oneFile').error}
      </div>
    {/if}
  </div>

  <div class="space-y-1">
    <label class="control-label" for={form.field('manyFiles').file().id}>
      Many Files
    </label>
    <input
      class="control"
      type="file"
      multiple
      {...form.field('manyFiles').file()}
    />
    {#if form.field('manyFiles').error}
      <div class="control-error">
        {form.field('manyFiles').error}
      </div>
    {/if}
  </div>

  <div>
    <button type="submit" class="button primary" disabled={form.submitting}>
      {form.submitting ? 'Submitting…' : 'Submit'}
    </button>
  </div>
</form>
