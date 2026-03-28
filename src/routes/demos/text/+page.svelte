<script lang="ts">
  import RouteMain from '$demo/components/RouteMain.svelte';
  import Tabs from '$demo/components/Tabs.svelte';
  import { resolve } from '$app/paths';
  import TextInputForm from './TextInputForm.svelte';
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
      label: 'Text Inputs',
      href: resolve('/demos/files')
    }
  ]}
  pageTitle="Text Inputs"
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
  <TextInputForm actionData={form} savedData={data.savedData} />
{/snippet}
