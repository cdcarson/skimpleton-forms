<script lang="ts">
  import RouteMain from '$demo/components/RouteMain.svelte';
  import Tabs from '$demo/components/Tabs.svelte';
  import { resolve } from '$app/paths';
  import BooleanInputForm from './BooleanInputForm.svelte';
  let { data, form } = $props();
</script>

<RouteMain
  breadcrumbs={[
    {
      label: 'Home',
      href: resolve('/')
    },
    {
      label: 'Demos',
      href: resolve('/demos')
    },
    {
      label: 'Boolean Inputs',
      href: resolve('/demos/boolean')
    }
  ]}
  pageTitle="Boolean Inputs"
>
  <Tabs
    tabs={[
      {
        label: 'Demo',
        snippet: tab0
      }
    ]}
  />
</RouteMain>

{#snippet tab0()}
  <BooleanInputForm actionData={form} savedData={data.savedData} />
{/snippet}
