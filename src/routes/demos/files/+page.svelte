<script lang="ts">
  import RouteMain from '$demo/components/RouteMain.svelte';
  import Tabs from '$demo/components/Tabs.svelte';
  import { resolve } from '$app/paths';
  import FilesForm from './FilesForm.svelte';
  let {  form } = $props();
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
      label: 'File Uploads',
      href: resolve('/demos/files')
    }
  ]}
  pageTitle="File Uploads"
>
  <Tabs
    tabs={[
      {
        label: 'Demo',
        snippet: tab0
      },
      
    ]}
  />
</RouteMain>

{#snippet tab0()}
  <FilesForm actionData={form} />
{/snippet}

