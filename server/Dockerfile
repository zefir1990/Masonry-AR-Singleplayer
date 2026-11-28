FROM rust:1.98-bookworm AS builder

WORKDIR /build

COPY Cargo.toml Cargo.lock* ./
COPY src ./src

RUN cargo build --release

FROM debian:bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates libgcc-s1 && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY --from=builder /build/target/release/masonry-ar-server /app/masonry-ar-server
COPY certs ./certs

EXPOSE 3000

CMD ["/app/masonry-ar-server"]
