<script lang="ts">
  import { enhance } from '$app/forms';
  import { ClientFormHandler, type FormState } from 'skimpleton-forms';
  import { kitchenSinkSchema } from './schema.js';

  type Props = {
    actionData: FormState<typeof kitchenSinkSchema> | null;
  };

  let { actionData }: Props = $props();

  // svelte-ignore state_referenced_locally
  const form = new ClientFormHandler(
    kitchenSinkSchema,
    {
      firstName: '',
      lastName: '',
      email: ''
    },
    actionData || undefined
  );
</script>

<form
  id={form.formId}
  method="POST"
  use:enhance={form.enhance({})}
  novalidate
  class="w-full space-y-4 sm:w-sm"
>
  <div class="space-y-1">
    <label class="control-label" for="{form.formId}-firstName">First name</label
    >
    <input
      id="{form.formId}-firstName"
      class="control"
      class:invalid={!!form.shownErrors.firstName}
      type="text"
      name="firstName"
      bind:value={form.data.firstName}
      onblur={() => form.touch('firstName')}
      disabled={form.submitting}
    />
    {#if form.shownErrors.firstName}
      <div class="control-error">
        {form.shownErrors.firstName}
      </div>
    {/if}
  </div>

  <div class="space-y-1">
    <label class="control-label" for="{form.formId}-lastName">Last name</label>
    <input
      id="{form.formId}-lastName"
      class="control"
      class:invalid={!!form.shownErrors.lastName}
      type="text"
      name="lastName"
      bind:value={form.data.lastName}
      onblur={() => form.touch('lastName')}
      disabled={form.submitting}
    />
    {#if form.shownErrors.lastName}
      <div class="control-error">
        {form.shownErrors.lastName}
      </div>
    {/if}
  </div>

  <div class="space-y-1">
    <label class="control-label" for="{form.formId}-email">Email</label>
    <input
      id="{form.formId}-email"
      class="control"
      class:invalid={!!form.shownErrors.email}
      type="email"
      name="email"
      bind:value={form.data.email}
      onblur={() => form.touch('email')}
      disabled={form.submitting}
    />
    {#if form.shownErrors.email}
      <div class="control-error">
        {form.shownErrors.email}
      </div>
    {/if}
  </div>

  <div>
    <button type="submit" class="button primary" disabled={form.submitting}>
      {form.submitting ? 'Submitting…' : 'Submit'}
    </button>
  </div>
</form>

{#if form.success}
  <pre>{JSON.stringify(form.success, null, 2)}</pre>
{/if}
