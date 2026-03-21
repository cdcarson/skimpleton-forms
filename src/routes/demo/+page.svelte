<script lang="ts">
  import HighlightedCode from '$demo/components/HighlightedCode.svelte';
  import RouteMain from '$demo/components/RouteMain.svelte';
  import Tabs from '$demo/components/Tabs.svelte';
  import { resolve } from '$app/paths';
  import KitchenSinkForm from './KitchenSinkForm.svelte';
  let { data, form } = $props();
</script>

<RouteMain
  breadcrumbs={[
    {
      label: 'Home',
      href: resolve('/')
    },
    {
      label: 'Kitchen Sink',
      href: resolve('/demo')
    }
  ]}
  pageTitle="Kitchen Sink"
>
  <Tabs
    tabs={[
      {
        label: 'Demo',
        snippet: tab0
      },
      {
        label: 'KitchenSinkForm.svelte',
        snippet: tab1
      },
      {
        label: '+page.server.ts',
        snippet: tab2
      },
      {
        label: 'schema.ts',
        snippet: tabSchema
      }
    ]}
  />
</RouteMain>

{#snippet tab0()}
  <KitchenSinkForm actionData={form} />
{/snippet}

{#snippet tab1()}
  <HighlightedCode
    code={data.DEMO_FILES.kitchenSinkFormSvelte}
    language="html"
  />
{/snippet}

{#snippet tab2()}
  <HighlightedCode code={data.DEMO_FILES.pageServerTs} language="typescript" />
{/snippet}

{#snippet tabSchema()}
  <HighlightedCode code={data.DEMO_FILES.schemaTs} language="typescript" />
{/snippet}
