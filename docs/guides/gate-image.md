# Build the toolchain image

Build the repository's art toolchain when its recipe changes. Run from the repository root after resource admission.

```sh
node_version=$(sed 's/^v//' .nvmrc)
tests/container/admit build-image
docker build --resource cpu-period=100000 --resource cpu-quota=400000 --resource memory=4g \
  --build-arg NODE_VERSION="${node_version}" \
  --target toolchain --tag "archie-check:node${node_version}-sox-ffmpeg" \
  --file tests/container/Dockerfile tests/container
```

Art builds and previews name the image by tag ([art method](../../art/README.md#method)). Delivery does not use it.

[Toolchain reference](../reference/delivery.md) · [Guides](README.md) · [Documentation](../README.md)
