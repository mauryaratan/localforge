# LocalForge

Privacy-first developer utilities. Interactive tools process data entirely in your browser; the opt-in API processes uploaded files in memory without retaining them.

## Features

- **Private by Default** — Interactive tools run locally with no server upload
- **Works Offline** — Install as a PWA and use anywhere, even without internet
- **Lightning Fast** — No network latency, instant results with WebAssembly-powered processing
- **32 Tools** — Focused utilities for text, data, documents, images, and web assets

## Available Tools

| Category | Tools |
|----------|-------|
| **Encoding** | Base64, URL Encoder, HTML Entities |
| **Data Formats** | JSON Formatter, JSON/YAML, JSON/CSV |
| **Text** | String Case Converter, Word Counter, Markdown Preview |
| **Web** | URL Parser, HTML Preview, HTML Symbols |
| **Generators** | UUID/ULID, QR Code, Favicon Maker, Logo Maker |
| **Images** | Image Compressor, SVG to CSS, SVG to JSX |
| **Dev Tools** | Regex Tester, Cron Parser, Unix Time, Keycode, Color Converter |

## Getting Started

### Prerequisites

- Node.js 18+
- pnpm 10+

### Installation

```bash
# Clone the repository
git clone https://github.com/your-username/localforge.git
cd localforge

# Install dependencies
pnpm install

# Start development server
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) to view the app.

## API and MCP

LocalForge exposes four server-side operations for workflows where an agent or application needs a deterministic file artifact:

| REST endpoint | MCP tool | Result |
|---|---|---|
| `POST /v1/pdfs/inspect` | `inspect_pdf` | PDF classification and 1-based pages requiring OCR |
| `POST /v1/pdfs/to-markdown` | `extract_pdf_markdown` | Markdown plus extraction and layout metadata |
| `POST /v1/images/optimize` | `optimize_image` | Resized and optimized AVIF, JPEG, PNG, or WebP |
| `POST /v1/web-assets/favicon-bundle` | `generate_web_asset_bundle` | ZIP containing favicons, PWA icons, manifest, and HTML tags |

The REST API accepts `multipart/form-data` uploads:

```bash
curl -F file=@document.pdf http://localhost:3000/v1/pdfs/inspect
curl -F file=@document.pdf -F pages=1,3,5-8 http://localhost:3000/v1/pdfs/to-markdown
curl -F file=@photo.png -F format=webp -F width=1200 \
  http://localhost:3000/v1/images/optimize --output photo.webp
curl -F file=@logo.png -F name=LocalForge \
  http://localhost:3000/v1/web-assets/favicon-bundle --output favicons.zip
```

OpenAPI 3.1 discovery is available at `GET /openapi.json`. The remote MCP endpoint uses Streamable HTTP at `/mcp`:

```json
{
  "mcpServers": {
    "localforge": {
      "url": "http://localhost:3000/mcp"
    }
  }
}
```

PDF extraction handles native text and reports scanned pages for downstream OCR; it does not run OCR itself. API and MCP file inputs are size-limited, processed in memory, and not persisted.

### Build for Production

```bash
pnpm build
pnpm start
```

## Tech Stack

- **Framework**: [Next.js 16](https://nextjs.org/) with App Router
- **Styling**: [Tailwind CSS 4](https://tailwindcss.com/)
- **UI Components**: [shadcn/ui](https://ui.shadcn.com/) with Radix primitives
- **Icons**: [Hugeicons](https://hugeicons.com/)
- **Linting**: [Biome](https://biomejs.dev/)
- **Testing**: [Vitest](https://vitest.dev/)

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start development server |
| `pnpm build` | Build for production |
| `pnpm start` | Start production server |
| `pnpm lint` | Run Biome linter |
| `pnpm format` | Format code with Biome |
| `pnpm test` | Run tests with Vitest |

## Environment Variables

Create a `.env.local` file for local development:

```bash
# Optional: Your production URL (defaults to localhost in development)
NEXT_PUBLIC_SITE_URL=https://your-domain.com

# Optional: Enable Vercel Analytics (only works on Vercel)
NEXT_PUBLIC_ENABLE_ANALYTICS=true
```

See `.env.example` for all available options.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
