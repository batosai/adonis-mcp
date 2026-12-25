# Responses

The server passes a `response` object to each handler. Use this table to choose a method for a [tool](/tools#tool-responses), [resource](/resources#resource-responses), [prompt](/prompts#prompt-responses), or argument completion.

| Method | Tool | Resource | Prompt | Completion |
| --- | :---: | :---: | :---: | :---: |
| [text](#text) | ✓ | ✓ | ✓ | |
| [image](#image) | ✓ | | ✓ | |
| [audio](#audio) | ✓ | | ✓ | |
| [structured](#structured) | ✓ | | | |
| [resourceLink](#resourcelink) | ✓ | | | |
| [embeddedResource](#embeddedresource) | ✓ | | ✓ | |
| [blob](#blob) | | ✓ | | |
| [error](#error) | ✓ | ✓ | | |
| [complete](#complete) | | | | ✓ |

## text

`response.text(text: string)` returns text. In a prompt, wrap the message in an array.

```ts
// Tool or resource
return response.text('The store opens at 9 AM.')
```

```ts
// Prompt
return [response.text('Summarize the opening hours.').asUser()]
```

## image

`response.image(data: string, mimeType: string)` takes base64-encoded image data and its MIME type.

```ts
return response.image(pngBuffer.toString('base64'), 'image/png')
```

## audio

`response.audio(data: string, mimeType: string)` takes base64-encoded audio data and its MIME type.

```ts
return response.audio(recording.toString('base64'), 'audio/mpeg')
```

## structured

`response.structured(object: Record<string, unknown>)` returns machine-readable tool output. Match the tool's output schema if you define one.

```ts
return response.structured({ sku: 'A42', available: true })
```

## resourceLink

`response.resourceLink(uri: string)` returns the URI and metadata of a registered resource. The client can read the resource later.

```ts
return response.resourceLink('docs://getting-started')
```

## embeddedResource

`response.embeddedResource(uri: string)` runs the matching resource handler and includes its contents in the result. Use it when the client needs the data in the same response.

```ts
return response.embeddedResource('docs://getting-started')
```

Both methods resolve the URI against resources and URI templates registered on the selected server. The URI identifies a resource. Its handler decides how to load the data, for example by reading a Markdown file.

## blob

`response.blob(data: string | Buffer)` encodes the supplied data as base64. Pass raw bytes or a plain string to avoid encoding twice.

```ts
return response.blob(pdfBuffer)
```

## error

`response.error(message?: string)` signals a failure in a tool or resource handler.

```ts
return response.error('Product unavailable')
```

## complete

`response.complete(completion: { values: string[], total?: number, hasMore?: boolean })` returns argument suggestions from a completion handler. Use an empty array when there are no matches.

```ts
return response.complete({ values: ['Paris', 'Parma'], total: 2, hasMore: false })
```

## Metadata

### Listing metadata

Set the `meta` property on a tool, resource or prompt class to publish information in the entry's `_meta` field. Clients can see this information when listing the server catalog, before they invoke the handler.

```ts
// Inside a Tool, Resource or Prompt class
meta = { 'example.com/category': 'catalog' }
```

### Content metadata

Use `.withMeta()` on text, image, audio, blob, resource links and embedded resources to attach additional information.

```ts
return response.text('In stock').withMeta({ warehouse: 'Paris' })
```

For images and audio, the current implementation ignores the optional third argument declared in the TypeScript interface. Chain `.withMeta()` to include metadata in the result.

```ts
return response.image(pngBuffer.toString('base64'), 'image/png').withMeta({
  'example.com/productId': 'A42',
})
```
