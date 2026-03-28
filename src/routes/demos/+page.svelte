<script lang="ts">
    import { resolve } from "$app/paths";
    import RouteMain from "$demo/components/RouteMain.svelte";

  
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
    
  ]}
  pageTitle="Demos"
>
  <ul>
    <li>
      <a href={resolve('/demos/text')}>Text Inputs</a>
    </li>
    <li>
      <a href={resolve('/demos/boolean')}>Boolean Inputs</a>
    </li>
    <li>
      <a href={resolve('/demos/files')}>File Uploads</a>
    </li>
  </ul>
</RouteMain>