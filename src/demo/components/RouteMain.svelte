<script lang="ts">
  import { getPageTitleTag } from '$demo/utils.js';
  import type { Snippet } from 'svelte';

  type Props = {
    pageTitle: string;
    breadcrumbs: { label: string; href: string }[];
    children: Snippet;
  };
  let { pageTitle, breadcrumbs, children }: Props = $props();
  /* eslint svelte/no-navigation-without-resolve: "off" */
</script>

<svelte:head>
  <title>{getPageTitleTag(pageTitle)}</title>
</svelte:head>

<nav class=" bg-gray-100">
  <div class="mx-auto px-4 py-2 lg:container">
    <ul class="flex max-w-full gap-2 overflow-x-auto text-xs">
      {#each breadcrumbs as crumb, i (i)}
        <li class="flex gap-2 after:content-['/'] last:after:content-['']">
          <a class="text-blue-700 hover:underline" href={crumb.href}
            >{crumb.label}</a
          >
        </li>
      {/each}
    </ul>
  </div>
</nav>
<main id="main">
  <header class="bg-gray-100 pb-4">
    <div class="mx-auto px-4 lg:container">
      <h1 class="text-4xl leading-tight font-medium">{pageTitle}</h1>
    </div>
  </header>
  <div class="mx-auto px-4 py-8 lg:container">
    {@render children()}
  </div>
</main>
