<script lang="ts">
  import { highlightCode } from '$demo/utils.js';

  type Props = {
    code: string;
    language: string;
  };
  let { code, language }: Props = $props();
  const highlighted = $derived(highlightCode(code, language));

  /* eslint svelte/no-at-html-tags: "off" */
</script>

<pre class="text-sm"><code class="hljs">{@html highlighted}</code></pre>
