import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

// Static export: `NEXT_EXPORT=1 next build` produces a purely static directory in
// web/out that can be dropped straight into the nginx web root and served. The
// development server (next dev) does not set the variable, so it keeps the /api
// reverse proxy and the hot module replacement.
const isExport = process.env.NEXT_EXPORT === "1";
// The Vercel demo: the whole site runs on the mock, there is no backend and no /api reverse proxy is needed.
const isMock = process.env.NEXT_PUBLIC_MOCK === "1";

function gitCommitBuildId() {
  try {
    return execSync("git rev-parse --short HEAD", {
      cwd: fileURLToPath(new URL("..", import.meta.url)),
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "artex-insbhrs";
  }
}

// BUILD_ID becomes the directory name of .next/static/<id>/ and is written into the
// URLs of the artifacts: only letters, digits, dots, underscores and hyphens are
// accepted and it has to start with a letter or a digit, so that nothing like "/",
// "..", a space or another illegal directory name can be produced.
const buildIdPattern = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

function resolveBuildId() {
  const override = process.env.ARTEX_INSBHRS_BUILD_ID;
  if (!override) return gitCommitBuildId();
  if (!buildIdPattern.test(override)) {
    throw new Error(
      `ARTEX_INSBHRS_BUILD_ID may only contain letters, digits, dots, underscores and hyphens and it has to start with a letter or a digit: ${JSON.stringify(override)}`,
    );
  }
  return override;
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Avoid the lockfile of a parent directory affecting the root inference and the asset path generation.
  turbopack: { root: fileURLToPath(new URL(".", import.meta.url)) },
  reactCompiler: true,
  // Reproducible builds: Next generates a random BUILD_ID on every build and writes
  // it into index.html, the RSC payload and 300+ other artifacts, so two builds of
  // the same source end up with different binaries. By default the short hash of the
  // current commit is used: rebuilding the same commit is still byte for byte
  // identical and two different commits never share the same artifact directory.
  // ARTEX_INSBHRS_BUILD_ID can override it explicitly (letters, digits, dots, underscores and
  // hyphens only); a source archive without a .git falls back to "artex-insbhrs".
  generateBuildId: async () => resolveBuildId(),
  // Allow the dev resources (HMR) to be reached from the LAN addresses, add or remove them as needed.
  // During development any IPv4 source may access /_next/* and the HMR (it also keeps working when the LAN addresses change).
  // Note: Next forbids a bare "*" for security reasons, so a segmented wildcard is needed; "*.*.*.*" matches any IPv4.
  allowedDevOrigins: ["*.*.*.*"],
  compiler: {
    removeConsole: process.env.NODE_ENV === "production",
  },
  ...(isExport
    ? {
        // Pure static export: no Node runtime; the images are not optimized; every route produces <route>/index.html.
        output: "export",
        images: { unoptimized: true },
        trailingSlash: true,
      }
    : isMock
      ? {
          // The Vercel mock demo: there is no backend and no /api reverse proxy is needed.
          images: { unoptimized: true },
        }
      : {
          // Development: reverse proxy /api/* to the Go backend (:8787 by default, it can be overridden with ARTEX_INSBHRS_API).
          async rewrites() {
            const backend = process.env.ARTEX_INSBHRS_API ?? "http://localhost:8787";
            return [{ source: "/api/:path*", destination: `${backend}/api/:path*` }];
          },
        }),
};

export default nextConfig;
