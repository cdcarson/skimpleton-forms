<script lang="ts">
  import KitchenSinkForm from './KitchenSinkForm.svelte';

  let { form } = $props();
</script>

<main class="container px-4">
  <KitchenSinkForm actionData={form} />
</main>
