<script lang="ts">
  import { page } from '$app/state';
  import Document from '#lib/Document.svelte';
</script>

<Document title={page.status === 404 ? 'Page not found' : 'Something went wrong'}>
  <p><a href="/">Back to PullTab</a></p>
</Document>
