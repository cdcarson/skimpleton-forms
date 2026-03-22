<script lang="ts">
  import { enhance } from '$app/forms';
  import { ClientFormHandler, type FormState } from 'skimpleton-forms';
  import { filesSchema } from './schema.js';

  type Props = {
    actionData: FormState<typeof filesSchema> | null;
  };

  let { actionData }: Props = $props();

  // svelte-ignore state_referenced_locally
  const form = new ClientFormHandler(filesSchema, {}, actionData || undefined);
</script>

<form
  method="POST"
  use:enhance={form.enhance({
    onSuccess: async () => {
      form.untouchAll();
    }
  })}
  novalidate
  class="w-full space-y-4 sm:w-sm"
  enctype="multipart/form-data"
>
  <div class="space-y-1">
    <label class="control-label" for={form.controlId('oneFile')}>
      Single File
    </label>
    <input
      id={form.controlId('oneFile')}
      class="control"
      class:invalid={form.showInvalid('oneFile')}
      type="file"
      name={form.controlName('oneFile')}
      bind:files={form.data.oneFile}
      onchange={() => form.touch('oneFile')}
    />
    {#if form.shownErrors['oneFile']}
      <div class="control-error">
        {form.shownErrors['oneFile']}
      </div>
    {/if}
  </div>

  <div class="space-y-1">
    <label class="control-label" for={form.controlId('manyFiles')}>
      Many Files
    </label>
    <input
      id={form.controlId('manyFiles')}
      class="control"
      class:invalid={form.showInvalid('manyFiles')}
      type="file"
      multiple
      name={form.controlName('manyFiles')}
      bind:files={form.data.manyFiles}
      onchange={() => form.touch('manyFiles')}
    />
    {#if form.shownErrors['manyFiles']}
      <div class="control-error">
        {form.shownErrors['manyFiles']}
      </div>
    {/if}
  </div>

  <div>
    <button type="submit" class="button primary" disabled={form.submitting}>
      {form.submitting ? 'Submitting…' : 'Submit'}
    </button>
  </div>
</form>
