import type {NextConfig} from "next";

// SERVER_NAME: comma separated URLs the site is served from (public site and private app)
const serverUrls = (process.env.SERVER_NAME ?? "")
    .split(",")
    .map((url) => url.trim())
    .filter(Boolean)
    .map((url) => new URL(url.includes("://") ? url : `http://${url}`));

const nextConfig: NextConfig = {
    // Hosts that may reach the dev server through nginx
    allowedDevOrigins: serverUrls.map((url) => url.hostname),
    images: {
        qualities: [75, 90],
        // Uploads are served by nginx on the site domain (the API returns absolute urls)
        remotePatterns: serverUrls.map((url) => ({
            protocol: url.protocol.replace(":", "") as "http" | "https",
            hostname: url.hostname,
            port: url.port,
            pathname: "/medias/**",
        })),
        // In dev the optimizer, inside its container, cannot reach nginx on localhost: the browser loads the files
        unoptimized: process.env.NODE_ENV === "development",
        dangerouslyAllowLocalIP: true,
    },
};

export default nextConfig;
