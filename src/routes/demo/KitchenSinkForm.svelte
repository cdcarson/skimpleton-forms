<script lang="ts">
  import { enhance } from '$app/forms';
  import { ClientFormHandler, type FormState } from 'skimpleton-forms';
  import { kitchenSinkSchema, ROYGBIV } from './schema.js';
  import { US_STATE_NAMES } from '$demo/data/states.js';

  type Props = {
    actionData: FormState<typeof kitchenSinkSchema> | null;
  };

  let { actionData }: Props = $props();

  // svelte-ignore state_referenced_locally
  const form = new ClientFormHandler(
    kitchenSinkSchema,
    {
      name: {
        first: '',
        last: ''
      },
      email: '',
      state: 'TX',
      favoriteColor: 'blue'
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
    <label class="control-label" for={form.controlId('name.first')}
      >First name</label
    >
    <input
      id={form.controlId('name.first')}
      class="control"
      class:invalid={form.showInvalid('name.first')}
      type="text"
      name={form.controlName('name.first')}
      bind:value={form.data.name.first}
      onblur={() => form.touch('name.first')}
      disabled={form.submitting}
    />
    {#if form.shownErrors['name.first']}
      <div class="control-error">
        {form.shownErrors['name.first']}
      </div>
    {/if}
  </div>

  <div class="space-y-1">
    <label class="control-label" for={form.controlId('name.last')}
      >Last name</label
    >
    <input
      id={form.controlId('name.last')}
      class="control"
      class:invalid={form.showInvalid('name.last')}
      type="text"
      name={form.controlName('name.last')}
      bind:value={form.data.name.last}
      onblur={() => form.touch('name.last')}
      disabled={form.submitting}
    />
    {#if form.shownErrors['name.last']}
      <div class="control-error">
        {form.shownErrors['name.last']}
      </div>
    {/if}
  </div>

  <div class="space-y-1">
    <label class="control-label" for={form.controlId('state')}>State</label>
    <select
      id={form.controlId('state')}
      class="control"
      class:invalid={form.showInvalid('state')}
      name={form.controlName('state')}
      bind:value={form.data.state}
      onblur={() => form.touch('state')}
    >
      <option value="">Please select...</option>
      {#each US_STATE_NAMES as o (o.value)}
        <option value={o.value}>{o.label}</option>
      {/each}
    </select>
    {#if form.shownErrors['name.last']}
      <div class="control-error">
        {form.shownErrors['name.last']}
      </div>
    {/if}
  </div>

  <div class="space-y-1">
    <label class="control-label" for={form.controlId('email')}>Email</label>
    <input
      id={form.controlId('email')}
      class="control"
      class:invalid={form.showInvalid('email')}
      type="email"
      name={form.controlName('email')}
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

  <fieldset class="space-y-1" class:invalid={form.showInvalid('favoriteColor')}>
    <legend class="control-label">Favorite color</legend>
    <div class="flex flex-wrap gap-x-4 gap-y-1">
      {#each ROYGBIV as color (color)}
        <label class="radio">
          <input
            type="radio"
            name={form.controlName('favoriteColor')}
            value={color}
            bind:group={form.data.favoriteColor}
            onchange={() => form.touch('favoriteColor')}
            disabled={form.submitting}
          />
          {color}
        </label>
      {/each}
    </div>

    {#if form.shownErrors['favoriteColor']}
      <div class="control-error">
        {form.shownErrors['favoriteColor']}
      </div>
    {/if}
  </fieldset>

  <div>
    <button type="submit" class="button primary" disabled={form.submitting}>
      {form.submitting ? 'Submitting…' : 'Submit'}
    </button>
  </div>
</form>


  <pre>{JSON.stringify(form.data, null, 2)}</pre>


{#if form.success}
  <pre>{JSON.stringify(form.success, null, 2)}</pre>
{/if}
