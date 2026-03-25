<script lang="ts">
  import { ExtendedFormHandler, type FormState } from 'skimpleton-forms';
  import { filesSchema } from './schema.js';

  type Props = {
    actionData: FormState<typeof filesSchema> | null;
  };

  let { actionData }: Props = $props();

  // svelte-ignore state_referenced_locally
  const form = new ExtendedFormHandler(filesSchema, actionData);
</script>

<form
  method="POST"
  novalidate
  class="w-full space-y-4 sm:w-sm"
  enctype="multipart/form-data"
  {...form.attributes}
>
  <div class="space-y-1">
    <label class="control-label" for={form.field('oneFile').attributes.id}>
      Single File
    </label>
    <input
      class="control"
      type="file"
      {...form.field('oneFile').attributes}
    />
    {#if form.field('oneFile').error}
      <div class="control-error">
        {form.field('oneFile').error}
      </div>
    {/if}
  </div>

  <div class="space-y-1">
    <label class="control-label" for={form.field('manyFiles').attributes.id}>
      Many Files
    </label>
    <input
      class="control"
      type="file"
      {...form.field('manyFiles').attributes}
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
