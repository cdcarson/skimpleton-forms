<script lang="ts">
    import { resolve } from '$app/paths';
    import RouteMain from '$demo/components/RouteMain.svelte';
    import { createAttachmentKey, type Attachment } from 'svelte/attachments';

  

  const testfactory = (): Attachment => {
		return (element) => {
			console.log(element)
		};
	}

  const props = {
    value: 'ashshg',
    type: 'text',
    name: 'firstName',
    id: 'abc-firstName',
    [createAttachmentKey()]: testfactory()
  }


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
   
  ]}
  pageTitle="Test Attach"
>

<form >
  <div class="space-y-1">
    <label class="control-label" for="ab"
      >Test</label
    >
    <input
     
      class="control"
      {...props}
    />
  
  </div>

</form>

</RouteMain>

