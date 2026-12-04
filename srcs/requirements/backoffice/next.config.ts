import type { NextConfig } from "next";

// The API returns media urls on the app domain (app.<domain>/medias/...)
const appUrl = process.env.APP_URL ? new URL(process.env.APP_URL) : null;

const nextConfig: NextConfig = {
    images: {
        remotePatterns: [
            {
                protocol: "http",
                hostname: "localhost",
                port: "8459",
                pathname: "/medias/**",
            },
            ...(appUrl ? [{
                protocol: appUrl.protocol.replace(":", "") as "http" | "https",
                hostname: appUrl.hostname,
                port: appUrl.port,
                pathname: "/medias/**",
            }] : []),
        ],
        dangerouslyAllowLocalIP: true,
    },
};

export default nextConfig;
