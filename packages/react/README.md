# @roprgm/pan-zoom

Natural pan and zoom interactions for any bounded React content.

```sh
bun add @roprgm/pan-zoom
```

Use `PanZoomSurface` for a small render-prop wrapper or `usePanZoom` when your app owns the target
element. Both expose the same `{ camera, zoom, panBy, zoomBy, reset }` controller.
