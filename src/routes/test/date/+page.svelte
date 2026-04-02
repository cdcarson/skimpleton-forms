<script lang="ts">
  import { resolve } from '$app/paths';
  import RouteMain from '$demo/components/RouteMain.svelte';

  let value = $state(new Date().toISOString().replace(/\.\d\d\dz$/i, ''));
</script>

<RouteMain
  breadcrumbs={[
    {
      label: 'Home',
      href: resolve('/')
    },
    {
      label: 'Test',
      href: resolve('/test')
    },
    {
      label: 'Date',
      href: resolve('/test/date')
    }
  ]}
  pageTitle="Test Date"
>
  <form>
    <div class="space-y-1">
      <label for="date">Date</label>
      <input id="date" step="0" type="datetime-local" class="control" bind:value />
    </div>
  </form>
  <pre>{JSON.stringify(value)}</pre>

  <pre>
    type="date" "2026-03-19"

    type="datetime-local" 2026-03-29T13:50


    parsed as dtlocal: {new Date().toISOString()}
  </pre>
</RouteMain>
