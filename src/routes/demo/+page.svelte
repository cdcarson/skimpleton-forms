<script lang="ts">
    import KitchenSinkForm from './KitchenSinkForm.svelte';

  let {form} = $props();
</script>

<main class="container px-4">
  <div class="max-w-sm">
<KitchenSinkForm actionData={form}/>
  </div>
  
</main>